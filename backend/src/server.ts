import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import {z} from 'zod';
const app=express();
const port=Number(process.env.PORT??3001);
app.use(helmet());
app.use(cors({origin:process.env.FRONTEND_ORIGIN??'http://localhost:5173'}));
app.use(express.json({limit:'100kb'}));
app.get('/api/health',(_req,res)=>res.json({status:'ok',app:'RECOLECTA POPAYÁN',stage:1}));
app.get('/api/sectors',(req,res)=>{
 const parsed=z.object({q:z.string().trim().max(120).optional()}).safeParse(req.query);
 if(!parsed.success)return res.status(400).json({error:'Parámetros de búsqueda inválidos.'});
 return res.json({items:[],query:parsed.data.q??'',status:'no_verified_data',message:'No hay información verificada disponible para este sector.'});
});
app.get('/api/sectors/:id/schedule',(_req,res)=>res.status(404).json({schedule:null,status:'no_verified_data',message:'No hay información verificada disponible para este sector.'}));
app.listen(port,()=>console.log(`API disponible en http://localhost:${port}`));