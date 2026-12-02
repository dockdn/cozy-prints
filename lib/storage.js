const base='https://tmggolsyrfcrsjluuvgd.supabase.co/rest/v1/cozy_prints_data';
function headers(){const k=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!k)throw Error('Supabase server key missing');return {apikey:k,Authorization:'Bearer '+k,'Content-Type':'application/json'}}
async function get(id){const r=await fetch(base+'?id=eq.'+encodeURIComponent(id)+'&select=payload',{headers:headers()});if(!r.ok)throw Error('Database read '+r.status);const rows=await r.json();return rows.length?{stream:JSON.stringify(rows[0].payload)}:null}
async function put(id,value){const r=await fetch(base,{method:'POST',headers:{...headers(),Prefer:'resolution=merge-duplicates'},body:JSON.stringify({id,payload:JSON.parse(value)})});if(!r.ok)throw Error('Database write '+r.status)}
module.exports={get,put};