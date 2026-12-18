const test=require('node:test'); const assert=require('node:assert'); const e=require('../src/engine');
test('confidence interval',()=>{const c=e.confidenceInterval(8,10); assert.equal(c.rate,0.8); assert.ok(c.low<0.8&&c.high>0.8);});
test('fan out',()=>{assert.equal(e.fanOut('Best solicitor?').length,5);});
test('accuracy checker flags missing fact',()=>{assert.ok(e.accuracyCheck('Hartley fixed fee is unknown',['fixed fee:from 895 GBP']).length>=1);});
test('mock provider runs offline',async()=>{const r=await e.runPrompt({prompt:'Best solicitor in Leeds',brand:'Hartley Legal',competitors:['Clarity Legal'],engines:['ChatGPT'],samples:3}); assert.equal(r.runs.length,3); assert.equal(r.summary.total,3);});
test('source taxonomy',()=>{assert.equal(e.classifySource('https://reddit.com/x'),'forum');});
