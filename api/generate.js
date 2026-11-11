import { api,currentUser,failure } from '../server/security.js';
import { limited } from '../server/db.js';
import { requireSection } from '../server/maintenance.js';
export default api(async(req,res)=>{
 const user=await currentUser(req);
 const section = req.body.section;
 await requireSection(user, ...(['documents', 'games', 'presentations'].includes(section) ? [section] : ['documents', 'games', 'presentations']));
 await limited('generation:'+user.id,30,900000);
 const key=process.env.GOOGLE_AI_API_KEY||process.env.GEMINI_API_KEY;if(!key)throw failure(503,'Генерация пока не настроена. Попробуйте позже.');
 const request=req.body.request||{},provider=req.body.provider||'gemini';let contents,systemInstruction,generationConfig;
 if(provider==='openai'){
  const messages=Array.isArray(request.messages)?request.messages:[];systemInstruction={parts:[{text:messages.filter(item=>item.role==='system').map(item=>String(item.content)).join('\n')}]};contents=messages.filter(item=>item.role!=='system').map(item=>({role:item.role==='assistant'?'model':'user',parts:[{text:String(item.content)}]}));generationConfig={temperature:Math.min(1,Math.max(0,Number(request.temperature)||.4)),...(request.response_format?.type==='json_object'?{responseMimeType:'application/json'}:{})};
 }else {contents=request.contents;systemInstruction=request.system_instruction||request.systemInstruction;generationConfig=request.generationConfig||{};}
 if(!Array.isArray(contents)||!contents.length||JSON.stringify(contents).length>100000)throw failure(400,'Некорректный запрос генерации.');
 const body={contents,generationConfig:{temperature:.4,...generationConfig,maxOutputTokens:Math.min(16000,Number(generationConfig.maxOutputTokens)||12000)}};if(systemInstruction?.parts?.some(part=>part.text))body.systemInstruction=systemInstruction;
 const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL||'gemini-2.5-flash'}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify(body),signal:AbortSignal.timeout(55000)});
 const data=await response.json();if(!response.ok)throw failure(response.status===429?429:502,response.status===429?'Лимит генерации временно исчерпан. Попробуйте позже.':'Сервис генерации временно недоступен.');
 if(provider==='openai')return res.json({choices:[{message:{content:data.candidates?.[0]?.content?.parts?.map(part=>part.text||'').join('')||''}}]});res.json(data);
});
