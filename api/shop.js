const {put,list}=require('@vercel/blob');
async function get(path){const result=await list({prefix:path,limit:100});const b=result.blobs.find(x=>x.pathname===path);if(!b)return null;const response=await fetch(b.url,{headers:{Authorization:'Bearer '+process.env.BLOB_READ_WRITE_TOKEN},cache:'no-store'});if(!response.ok)throw Error('Blob read HTTP '+response.status);return {stream:response.body}}const crypto=require('node:crypto');
const defaults={orders:[],requests:[],expenses:[],settings:{paused:true,announcement:'',periods:[],locations:[]}};
async function read(){const b=await get('shop.json',{access:'private'});return b?JSON.parse(await new Response(b.stream).text()):structuredClone(defaults)}
async function save(d){await put('shop.json',JSON.stringify(d),{access:'private',allowOverwrite:true,addRandomSuffix:false,contentType:'application/json'})}
const str=(v,n=200)=>String(v??'').trim().slice(0,n);
module.exports=async(req,res)=>{res.setHeader('Cache-Control','no-store');try{const d=await read();if(req.method==='GET')return res.json({settings:d.settings});if(req.method!=='POST')return res.status(405).end();const b=req.body||{};const key=process.env.STUDIO_ACCESS_KEY||'';const hash=s=>crypto.createHash('sha256').update(s).digest();const admin=key.length>=12&&typeof b.key==='string'&&crypto.timingSafeEqual(hash(key),hash(b.key));
if(admin){if(b.action==='settings'){d.settings={paused:!!b.settings.paused,announcement:str(b.settings.announcement,500),periods:b.settings.periods.map(x=>str(x,60)).slice(0,30),locations:b.settings.locations.map(x=>str(x,60)).slice(0,30)}}
else if(b.action==='update'){const list=b.kind==='requests'?d.requests:d.orders;const item=list.find(x=>x.id===b.id);if(!item)return res.status(404).json({error:'Not found'});item.status=str(b.status,30);item.paid=!!b.paid;item.quote=str(b.quote,100);item.eta=str(b.eta,100)}
else if(b.action==='expense'){const amount=Number(b.amount);if(!Number.isFinite(amount)||amount<=0)return res.status(400).json({error:'Invalid amount'});d.expenses.push({amount,note:str(b.note),date:new Date().toISOString()})}
else return res.json(d);await save(d);return res.json(d)}
if(b.action==='request'){if(d.settings.paused)return res.status(409).json({error:'Shop is paused'});const name=str(b.name,60),idea=str(b.idea,1000);if(!name||!idea)return res.status(400).json({error:'Name and idea required'});const item={id:crypto.randomBytes(8).toString('hex'),name,idea,color:str(b.color),budget:str(b.budget),reference:str(b.reference,500),status:'New',date:new Date().toISOString()};d.requests.push(item);await save(d);return res.json({id:item.id})}
if(b.action==='order'){
if(d.settings.paused)return res.status(409).json({error:'Shop is paused'});
const name=str(b.name,60),contact=str(b.contact,100),period=str(b.period,60),location=str(b.location,60);
if(!name||!d.settings.periods.includes(period)||!d.settings.locations.includes(location))return res.status(400).json({error:'Choose a name and valid pickup options'});
const blob=await get('inventory.json',{access:'private'});const products=blob?JSON.parse(await new Response(blob.stream).text()):[];
if(!Array.isArray(b.items)||!b.items.length||b.items.length>30)return res.status(400).json({error:'Empty or invalid cart'});
const items=[];const seen=new Set();for(const line of b.items){const p=products.find(x=>!x.hidden&&x.name===line.name);if(!p||seen.has(p.name)||!Number.isInteger(line.qty)||line.qty<1||line.qty>p.stock)return res.status(409).json({error:'Stock changed; refresh your cart'});seen.add(p.name);items.push({name:p.name,qty:line.qty,price:p.price})}
const item={id:crypto.randomBytes(8).toString('hex'),name,contact,period,location,notes:str(b.notes,500),items,total:Math.round(items.reduce((n,x)=>n+x.price*x.qty,0)*100)/100,status:'New',paid:false,date:new Date().toISOString()};
d.orders.push(item);await save(d);return res.json({id:item.id,total:item.total});
}
return res.status(403).json({error:'Invalid action'});
}catch(e){console.error('Shop storage failure',e.name,String(e.message).slice(0,200));return res.status(503).json({error:'Storage unavailable'})}};