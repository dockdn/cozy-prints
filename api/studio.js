const crypto = require('node:crypto');
module.exports = function(req,res){
res.setHeader('Cache-Control','no-store');
if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
const key=process.env.STUDIO_ACCESS_KEY;
if(!key || key.length<24) return res.status(503).json({error:'Studio access is not configured.'});
const supplied=req.body?.key;
if(typeof supplied!=='string'||supplied.length>512) return res.status(401).json({error:'Invalid access key.'});
const hash=s=>crypto.createHash('sha256').update(s).digest();
if(!crypto.timingSafeEqual(hash(key),hash(supplied))) return res.status(401).json({error:'Invalid access key.'});
return res.status(200).json({message:'Access key verified. Shared shop management is not configured yet.'});
};