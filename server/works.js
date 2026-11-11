import { randomUUID } from 'node:crypto';
import sanitize from './vendor/sanitize-html.js';
import { query } from './db.js';
import { failure,hash,randomToken } from './security.js';
export function safeHTML(html){return sanitize(String(html||''),{allowedTags:sanitize.defaults.allowedTags.concat(['img','h1','h2']),allowedAttributes:{'*':['class','style','id','data-*','aria-*'],a:['href','target','rel'],img:['src','alt','width','height'],td:['colspan','rowspan'],th:['colspan','rowspan']},allowedSchemes:['http','https','mailto','data'],allowedSchemesByTag:{a:['http','https','mailto']},allowProtocolRelative:false});}
export function documentKind(input) {
 return input?.docType === 'presentation' || Array.isArray(input?.data?.slides) || Array.isArray(input?.presentationData?.slides) ? 'presentation' : 'document';
}
export async function saveWork(user,input,game=false){
 if(!input||typeof input!=='object'||Array.isArray(input))throw failure(400,'Работа не передана.');
 if(game&&(!Array.isArray(input.items)||!input.items.length||input.items.length>500))throw failure(400,'Добавьте в игру от 1 до 500 элементов.');
 const id=String(input.id||randomUUID());if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id))throw failure(400,'Некорректный ID работы.');
 const kind=game?'game':documentKind(input);
 const title=String(input.title||input.topic||'Без названия').trim().slice(0,200),now=Date.now();
 const payload={...input,id,title,userId:user.id,docType:kind==='presentation'?'presentation':input.docType||'document',updatedAt:new Date(now).toISOString()};
 if(payload.html)payload.html=safeHTML(payload.html);delete payload.share_hash;delete payload.owner_id;
 const json=JSON.stringify(payload);if(Buffer.byteLength(json)>3200000)throw failure(413,'Работа слишком большая для сохранения. Уменьшите размер изображений.');
 const rows=await query(`INSERT INTO ashyq_works(id,owner_id,kind,title,payload,created_at,updated_at) VALUES($1,$2,$3,$4,$5::jsonb,$6,$6) ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,payload=EXCLUDED.payload,updated_at=EXCLUDED.updated_at WHERE ashyq_works.owner_id=EXCLUDED.owner_id AND ashyq_works.kind=EXCLUDED.kind RETURNING payload,created_at`,[id,user.id,kind,title,json,now]);
 if(!rows.length)throw failure(404,'Работа недоступна.');return {...rows[0].payload,createdAt:new Date(Number(rows[0].created_at)).toISOString()};
}
export async function listWorks(user, game = false, after = null) {
 const cursor = Number(after?.time);
 const validCursor = Number.isSafeInteger(cursor) && typeof after?.id === 'string';
 const rows = await query(
  `SELECT id,title,kind,payload->>'subject' AS subject,payload->>'grade' AS grade,
          payload->>'topic' AS topic,payload->>'template' AS template,created_at,updated_at
   FROM ashyq_works WHERE owner_id=$1 AND ${game ? "kind='game'" : "kind<>'game'"}
   AND ($2::bigint IS NULL OR (updated_at,id) < ($2::bigint,$3::text))
   ORDER BY updated_at DESC,id DESC LIMIT 201`,
  [user.id, validCursor ? cursor : null, validCursor ? after.id : null]
 );
 const last = rows[199];
 return {
  items: rows.slice(0, 200).map(row => ({
   ...row, docType: row.kind,
   createdAt: new Date(Number(row.created_at)).toISOString(),
   updatedAt: new Date(Number(row.updated_at)).toISOString()
  })),
  next: rows.length > 200 ? {time: Number(last.updated_at), id: last.id} : null
 };
}
export async function getWork(user,id,game=false,shareToken=''){const rows=await query(`SELECT payload,owner_id,share_hash FROM ashyq_works WHERE id=$1 AND ${game?"kind='game'":"kind<>'game'"}`,[String(id||'')]);const row=rows[0];if(!row||(row.owner_id!==user?.id&&(!game||!shareToken||row.share_hash!==hash(shareToken))))throw failure(404,'Работа недоступна.');return row.payload;}
export async function deleteWork(user,id,game=false){const rows=await query(`DELETE FROM ashyq_works WHERE id=$1 AND owner_id=$2 AND ${game?"kind='game'":"kind<>'game'"} RETURNING id`,[String(id||''),user.id]);if(!rows.length)throw failure(404,'Работа недоступна.');}
export async function shareGame(user,id){const token=randomToken(),rows=await query("UPDATE ashyq_works SET share_hash=$1 WHERE id=$2 AND owner_id=$3 AND kind='game' RETURNING id",[hash(token),String(id),user.id]);if(!rows.length)throw failure(404,'Игра недоступна.');return token;}
