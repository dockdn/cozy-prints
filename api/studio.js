const crypto = require('node:crypto');
module.exports = function(req,res){
res.setHeader('Cache-Control','no-store');
if(req.method!=='POST') return res.status(405).json({error:'Method not allowed'});
const key=process.env.STUDIO_ACCESS_KEY;
if(!key) return res.status(503).json({error:'Server access key is missing from this deployment.'});
if(key.length<12) return res.status(503).json({error:'Saved access key must contain at least 12 characters.'});
const supplied=req.body?.key;
if(typeof supplied!=='string'||supplied.length>512) return res.status(401).json({error:'Invalid access key.'});
const hash=s=>crypto.createHash('sha256').update(s).digest();
if(!crypto.timingSafeEqual(hash(key),hash(supplied))) return res.status(401).json({error:'Invalid access key.'});
return res.status(200).json({message:'Success! Your access key is correct. The Studio dashboard is coming soon.'});
};