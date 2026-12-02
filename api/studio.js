const crypto=require('node:crypto');
const {put,list}=require('@vercel/blob');
async function get(path){const result=await list({prefix:path,limit:100});const b=result.blobs.find(x=>x.pathname===path);if(!b)return null;const response=await fetch(b.url,{headers:{Authorization:'Bearer '+process.env.BLOB_READ_WRITE_TOKEN},cache:'no-store'});if(!response.ok)throw Error('Blob read HTTP '+response.status);return {stream:response.body}}
const path='inventory.json';
async function read(){const b=await get(path,{access:'private'});return b?JSON.parse(await new Response(b.stream).text()):[]}
module.exports=async(req,res)=>{
res.setHeader('Cache-Control','no-store');
try{
if(req.method==='GET')return res.json({products:(await read()).filter(p=>!p.hidden)});
if(req.method!=='POST')return res.status(405).end();
const key=process.env.STUDIO_ACCESS_KEY,supplied=req.body?.key;
if(!key||key.length<12)return res.status(503).json({error:'Studio key not configured'});
const hash=s=>crypto.createHash('sha256').update(s).digest();
if(typeof supplied!=='string'||supplied.length>512||!crypto.timingSafeEqual(hash(key),hash(supplied)))return res.status(401).json({error:'Invalid access key'});
if(req.body.action==='save'){
const p=req.body.products;
if(!Array.isArray(p)||p.length>300||p.some(x=>typeof x.name!=='string'||!x.name.trim()||x.name.length>100||!Number.isFinite(x.price)||x.price<0||x.price>1000||!Number.isInteger(x.stock)||x.stock<0||x.stock>10000||typeof x.art!=='string'||x.art.length>30))return res.status(400).json({error:'Invalid product data'});
await put(path,JSON.stringify(p.map(({name,price,stock,art,hidden})=>({name,price,stock,art,hidden:!!hidden}))),{access:'private',allowOverwrite:true,addRandomSuffix:false,contentType:'application/json'});
}
return res.json({products:await read()});
}catch(e){console.error('Studio storage failure',e.name,String(e.message).slice(0,200));return res.status(503).json({error:'Shared storage unavailable. No changes confirmed.'})}
};