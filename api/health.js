import { api } from '../server/security.js';
import { ready } from '../server/db.js';
export default api(async(req,res)=>{await ready();res.json({ok:true,database:'postgres',generationConfigured:Boolean(process.env.GOOGLE_AI_API_KEY||process.env.GEMINI_API_KEY)});});
