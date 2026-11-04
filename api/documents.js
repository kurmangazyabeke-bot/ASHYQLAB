import { api,currentUser,failure } from '../server/security.js';
import { saveWork,listWorks,getWork,deleteWork } from '../server/works.js';
export default api(async(req,res)=>{const user=await currentUser(req),{action,doc,docId}=req.body;if(action==='save')return res.json({doc:await saveWork(user,doc)});if(action==='list')return res.json({docs:await listWorks(user)});if(action==='get')return res.json({doc:await getWork(user,docId)});if(action==='delete'){await deleteWork(user,docId);return res.json({ok:true});}throw failure(400,'Неизвестное действие.');});
