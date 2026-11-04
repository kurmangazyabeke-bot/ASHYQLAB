import dotenv from 'dotenv';
dotenv.config({path:'.env.local',quiet:true});dotenv.config({path:'.env.vercel.local',quiet:true});
const {ready}=await import('../server/db.js');await ready();console.log('PostgreSQL account schema is ready.');
