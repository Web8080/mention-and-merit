'use strict';
const http=require('node:http'); const fs=require('node:fs'); const path=require('node:path'); const crypto=require('node:crypto');
const {createDb,TABLES}=require('./db'); const {seed}=require('./seed'); const auth=require('./auth'); const engine=require('./engine');
const db=createDb(); seed(db);
const PORT=process.env.PORT||3000; const PUBLIC=path.join(__dirname,'..','public');
function send(res,code,obj){ const body=JSON.stringify(obj); res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(body); }
function readBody(req){ return new Promise((resolve,reject)=>{ let d=''; req.on('data',c=>{d+=c; if(d.length>1e6) req.destroy();}); req.on('end',()=>{ try{resolve(d?JSON.parse(d):{});}catch(e){reject(e);} }); }); }
function currentUser(req){ const h=req.headers.authorization||''; const token=h.startsWith('Bearer ')?h.slice(7):null; const p=auth.verify(token); if(!p) return null; return db.get('users',p.sub); }
function publicUser(u){ if(!u)return null; const {passwordHash,...rest}=u; return rest; }
function overview(brandId){
  const runs=db.all('runs'); const mentions=db.all('mentions').filter(m=>!brandId||m.brandId===brandId); const citations=db.all('citations');
  const mentioned=runs.filter(r=>r.mentioned).length;
  const byEngine=engine.ENGINES.map(name=>{ const rs=runs.filter(r=>r.engine===name); return {engine:name,score:rs.length?Math.round(100*rs.filter(r=>r.mentioned).length/rs.length):0,runs:rs.length}; }).filter(x=>x.runs);
  const trend=Array.from({length:12},(_,i)=>({date:new Date(Date.UTC(2026,9,5+i*7)).toISOString().slice(0,10),brand:52+i+((i*7)%3),competitor:48+Math.round(i*0.6)}));
  return {illustrative:true,visibilityScore:runs.length?Math.round(100*mentioned/runs.length):0,mentions:mentions.length,citations:citations.length,sentiment:mentions.length?Math.round(100*mentions.reduce((a,m)=>a+m.sentiment,0)/mentions.length):0,byEngine,trend,tasks:db.all('tasks'),sources:db.all('sources'),alerts:db.all('alerts')};
}
async function api(req,res,url){
  const parts=url.pathname.split('/').filter(Boolean); // api,...
  if(url.pathname==='/api/health') return send(res,200,{ok:true,service:'mention-and-merit',version:'1.0.0',time:new Date().toISOString(),providerMode:process.env.PROVIDER_MODE||'mock'});
  if(url.pathname==='/api/auth/login'&&req.method==='POST'){ const b=await readBody(req); const user=db.all('users').find(u=>u.email===b.email); if(!user||!auth.verifyPassword(b.password||'',user.passwordHash)) return send(res,401,{error:'Invalid email or password'}); return send(res,200,{token:auth.sign({sub:user.id,role:user.role}),user:publicUser(user)}); }
  if(url.pathname==='/api/auth/register'&&req.method==='POST'){ const b=await readBody(req); if(!b.email||!b.password||b.password.length<8) return send(res,400,{error:'Email and password of 8+ characters required'}); if(db.all('users').some(u=>u.email===b.email)) return send(res,409,{error:'Email already registered'}); const ws=db.insert('workspaces',{name:b.workspaceName||'My Workspace',type:'brand',whiteLabel:false,credits:100}); const user=db.insert('users',{workspaceId:ws.id,email:b.email,name:b.name||b.email,role:'owner',passwordHash:auth.hashPassword(b.password)}); return send(res,201,{token:auth.sign({sub:user.id,role:user.role}),user:publicUser(user)}); }
  const user=currentUser(req);
  // API key auth for developers
  let apiKeyUser=null;
  if(!user&&req.headers['x-api-key']){ const hash=crypto.createHash('sha256').update(req.headers['x-api-key']).digest('hex'); const key=db.all('apiKeys').find(k=>k.keyHash===hash); if(key) apiKeyUser={id:'api-key',role:'analyst',workspaceId:key.workspaceId}; }
  const actor=user||apiKeyUser;
  if(!actor) return send(res,401,{error:'Authentication required'});
  if(url.pathname==='/api/me') return send(res,200,{user:publicUser(user)||actor});
  if(url.pathname==='/api/overview') return send(res,200,overview(url.searchParams.get('brandId')));
  if(url.pathname==='/api/engines') return send(res,200,{engines:engine.ENGINES,providerMode:process.env.PROVIDER_MODE||'mock'});
  if(url.pathname==='/api/prompt-research'&&req.method==='POST'){ const b=await readBody(req); return send(res,200,{prompt:b.prompt,fanOut:engine.fanOut(b.prompt||''),intent:b.intent||'informational',funnel:b.funnel||'consideration'}); }
  if(url.pathname==='/api/run'&&req.method==='POST'){
    if(!auth.canWrite(actor)) return send(res,403,{error:'Write role required'});
    const b=await readBody(req); const brand=db.get('brands',b.brandId)||db.all('brands')[0]; if(!brand) return send(res,400,{error:'Create a brand first'});
    const competitors=db.all('competitors').filter(c=>c.brandId===brand.id).map(c=>c.name);
    const result=await engine.runPrompt({prompt:b.prompt,brand:brand.name,competitors,engines:b.engines,samples:Math.min(10,Math.max(1,b.samples||3)),locale:b.locale||brand.locale,persona:b.persona||'buyer',factBase:brand.factBase||[]});
    const set=db.all('promptSets').find(s=>s.brandId===brand.id)||db.insert('promptSets',{brandId:brand.id,name:'Ad hoc',intent:'informational',funnel:'consideration',persona:b.persona||'buyer',locale:brand.locale,language:brand.language});
    const prompt=db.insert('prompts',{promptSetId:set.id,text:b.prompt,intent:b.intent||'informational',funnel:b.funnel||'consideration',estimatedDemand:b.estimatedDemand||0});
    const saved=result.runs.map(r=>{ const run=db.insert('runs',{promptId:prompt.id,...r}); db.insert('mentions',{runId:run.id,brandId:brand.id,engine:r.engine,promptText:b.prompt,sentiment:r.sentiment,status:r.mentioned?'approved':'needs-review',drivers:r.drivers,objections:r.objections,reasons:r.reasons}); (r.citations||[]).forEach(c=>db.insert('citations',{runId:run.id,url:c.url,domain:new URL(c.url).hostname,sourceType:c.sourceType||engine.classifySource(c.url),owner:c.sourceType==='owned'?'brand':'third-party',authority:70,freshness:new Date().toISOString().slice(0,10)})); return run; });
    return send(res,201,{prompt,runs:saved,summary:result.summary,illustrative:(process.env.PROVIDER_MODE||'mock')==='mock'});
  }
  if(url.pathname==='/api/assistant'&&req.method==='POST'){ const b=await readBody(req); const o=overview(b.brandId); return send(res,200,{answer:`Illustrative assistant: visibility is ${o.visibilityScore}/100 with ${o.citations} citations. Top action is to close competitor-only source gaps and remeasure. Question received: ${b.question||''}`,citations:db.all('sources').slice(0,3).map(s=>s.url)}); }
  if(url.pathname==='/api/export.csv'){ const rows=db.all('mentions'); const csv='engine,prompt,sentiment,status\n'+rows.map(r=>[r.engine,JSON.stringify(r.promptText),r.sentiment,r.status].join(',')).join('\n'); res.writeHead(200,{'Content-Type':'text/csv'}); return res.end(csv); }
  // Generic CRUD
  const resource=parts[1];
  if(parts[0]==='api'&&TABLES[resource]){
    if(req.method==='GET'&&parts.length===2) return send(res,200,{data:db.all(resource).map(r=>resource==='users'?publicUser(r):r)});
    if(req.method==='GET'&&parts.length===3){ const row=db.get(resource,parts[2]); return row?send(res,200,{data:resource==='users'?publicUser(row):row}):send(res,404,{error:'Not found'}); }
    if(!auth.canWrite(actor)) return send(res,403,{error:'Write role required'});
    if((resource==='users'||resource==='apiKeys'||resource==='webhooks')&&!auth.isAdmin(actor)&&actor.id!=='api-key') return send(res,403,{error:'Admin role required'});
    if(req.method==='POST'){ const b=await readBody(req); if(resource==='users'&&b.password){b.passwordHash=auth.hashPassword(b.password); delete b.password;} if(resource==='apiKeys'){ const raw='mm_'+crypto.randomBytes(24).toString('base64url'); b.keyHash=crypto.createHash('sha256').update(raw).digest('hex'); b.prefix=raw.slice(0,8); const row=db.insert(resource,b); return send(res,201,{data:row,apiKey:raw,warning:'Store this key now. It will not be shown again.'}); } if(resource==='webhooks'&&b.secret){b.secretHash=crypto.createHash('sha256').update(b.secret).digest('hex'); delete b.secret;} return send(res,201,{data:db.insert(resource,b)}); }
    if(req.method==='PATCH'&&parts.length===3){ const b=await readBody(req); delete b.id; const row=db.update(resource,parts[2],b); return row?send(res,200,{data:row}):send(res,404,{error:'Not found'}); }
    if(req.method==='DELETE'&&parts.length===3){ return db.remove(resource,parts[2])?send(res,200,{ok:true}):send(res,404,{error:'Not found'}); }
  }
  return send(res,404,{error:'Not found'});
}
const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,`http://${req.headers.host}`);
    res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('Referrer-Policy','strict-origin-when-cross-origin'); res.setHeader('X-Frame-Options','DENY');
    if(url.pathname.startsWith('/api/')) return await api(req,res,url);
    let file=path.join(PUBLIC,url.pathname==='/'?'index.html':url.pathname);
    if(!file.startsWith(PUBLIC)||!fs.existsSync(file)||fs.statSync(file).isDirectory()) file=path.join(PUBLIC,'index.html');
    res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'text/plain'}); fs.createReadStream(file).pipe(res);
  }catch(e){ send(res,500,{error:e.message}); }
});
if(require.main===module) server.listen(PORT,()=>console.log(`Mention & Merit listening on http://localhost:${PORT}`));
module.exports={server,db,overview};
