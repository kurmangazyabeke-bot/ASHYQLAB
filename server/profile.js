import { query } from './db.js';
import { failure, publicUser } from './security.js';

function profileAvatar(value) {
 if (value === '') return '';
 if (typeof value !== 'string' || value.length > 350000) {
  throw failure(400, 'Выберите изображение размером до 256 КБ.');
 }
 const encoded = /^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
 if (encoded) {
  const bytes = Buffer.from(encoded[2], 'base64');
  const isWebP = bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  const isJpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (bytes.length <= 262144 && (encoded[1] === 'webp' ? isWebP : isJpeg)) return value;
 }
 throw failure(400, 'Загрузите фотографию в формате JPEG или WebP.');
}

export async function updateProfile(user, fields, actorId = null) {
 const name = String(fields.name ?? user.name).trim().slice(0, 100);
 if (name.length < 2) throw failure(400, 'Укажите имя.');
 const profile = {};
 for (const [field, maxLength] of [['school', 160], ['subject', 80], ['role', 40]]) {
  if (typeof fields[field] === 'string') profile[field] = fields[field].trim().slice(0, maxLength);
 }
 if ('avatar' in fields) profile.avatar = profileAvatar(fields.avatar);
 if (['indigo', 'rose', 'teal', 'amber'].includes(fields.avatarColor)) profile.avatarColor = fields.avatarColor;
 const [updated] = await query(
  `WITH changed AS (
    UPDATE ashyq_users SET name=$1,profile=profile || $2::jsonb WHERE id=$3 RETURNING *
   ), audit AS (
    INSERT INTO ashyq_admin_audit(actor_id,target_id,action,created_at)
    SELECT $4,id,'profile',$5 FROM changed WHERE $4::text IS NOT NULL
   )
   SELECT * FROM changed`,
  [name, JSON.stringify(profile), user.id, actorId, Date.now()]
 );
 if (!updated) throw failure(404, 'Пользователь не найден.');
 return publicUser(updated);
}
