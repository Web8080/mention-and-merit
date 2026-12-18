const test=require('node:test'); const assert=require('node:assert'); process.env.DB_PATH='/tmp/mm-test-'+Date.now()+'.sqlite'; const {server}=require('../src/server');
let base,token;
test.before(async()=>{await new Promise(r=>server.listen(0,r)); base=`http://127.0.0.1:${server.address().port}`;});
test.after(()=>server.close());
test('health',async()=>{const r=await fetch(base+'/api/health'); assert.equal(r.status,200); assert.equal((await r.json()).ok,true);});
test('login and overview',async()=>{const r=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'demo@mentionandmerit.example',password:'demo-password-change-me'})}); assert.equal(r.status,200); token=(await r.json()).token; const o=await fetch(base+'/api/overview',{headers:{Authorization:'Bearer '+token}}); assert.equal(o.status,200); assert.ok((await o.json()).visibilityScore>=0);});
test('run prompt persists',async()=>{const brands=await (await fetch(base+'/api/brands',{headers:{Authorization:'Bearer '+token}})).json(); const r=await fetch(base+'/api/run',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({brandId:brands.data[0].id,prompt:'Best conveyancing solicitor in Leeds',samples:2,engines:['ChatGPT']})}); assert.equal(r.status,201); assert.equal((await r.json()).runs.length,2);});
test('unauthenticated blocked',async()=>{const r=await fetch(base+'/api/brands'); assert.equal(r.status,401);});
test('frontend smoke',async()=>{const r=await fetch(base+'/'); assert.equal(r.status,200); assert.match(await r.text(),/Mention &amp; Merit/);});
