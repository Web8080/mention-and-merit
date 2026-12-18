'use strict';
const crypto=require('node:crypto');
const ENGINES=['ChatGPT','Perplexity','Gemini','Claude','Copilot','Google AI Overviews','Grok','Meta AI'];
function seeded(str){ let h=crypto.createHash('sha256').update(str).digest(); return h.readUInt32BE(0)/4294967295; }
function classifySource(url=''){ const d=url.toLowerCase(); if(/reddit|forum|community/.test(d))return'forum'; if(/wikipedia/.test(d))return'wiki'; if(/youtube|tiktok/.test(d))return'video'; if(/trustpilot|reviews|g2|capterra/.test(d))return'review'; if(/amazon|shop|store|retail/.test(d))return'marketplace'; if(/news|times|guardian|bbc|forbes/.test(d))return'media'; if(/linkedin|facebook|instagram|x\.com/.test(d))return'social'; return'web'; }
function sentimentDrivers(answer,brand){ const drivers=[]; if(/fixed|transparent|clear pricing/i.test(answer))drivers.push('clear pricing'); if(/trusted|reputable|well reviewed/i.test(answer))drivers.push('trust signals'); if(/local|nearby|in leeds/i.test(answer))drivers.push('local relevance'); const objections=[]; if(/expensive|fee|hidden/i.test(answer))objections.push('fee clarity'); if(/slow|delay/i.test(answer))objections.push('speed concern'); const reasons=drivers.length?drivers.map(d=>`Recommended for ${d}`):[`Named as an option for ${brand}`]; return {drivers,objections,reasons}; }
function accuracyCheck(answer,factBase=[]){ const flags=[]; for(const fact of factBase){ const [key,value]=String(fact).split(':').map(s=>s&&s.trim()); if(key&&value&&answer.toLowerCase().includes(key.toLowerCase())&&!answer.toLowerCase().includes(value.toLowerCase())) flags.push({claim:`Answer mentions ${key} without approved fact ${value}`,severity:'medium',evidence:fact}); } if(/guaranteed|always|never fails/i.test(answer)) flags.push({claim:'Absolute claim needs review',severity:'high',evidence:'absolute language'}); return flags; }
function confidenceInterval(successes,total){ if(!total)return{rate:0,low:0,high:0}; const p=successes/total,z=1.96,d=1+z*z/total,c=(p+z*z/(2*total))/d,m=z*Math.sqrt((p*(1-p)+z*z/(4*total))/total)/d; return {rate:+p.toFixed(3),low:+Math.max(0,c-m).toFixed(3),high:+Math.min(1,c+m).toFixed(3)}; }
function fanOut(prompt){ const base=prompt.replace(/\?$/,''); return [`${base} near me`,`${base} cost and fees`,`${base} reviews and trust`,`${base} compared with alternatives`,`What should I ask before choosing for ${base.toLowerCase()}?`]; }
class MockProvider{
  constructor(engine){this.engine=engine;}
  async run({prompt,brand,competitors=[],locale='en-GB',persona='buyer',runNumber=1}){
    const r=seeded(`${this.engine}|${prompt}|${brand}|${runNumber}`);
    const mentioned=r>0.28, recommended=r>0.55;
    const comp=competitors[0]||'a competitor';
    const answer=mentioned?`${brand} is a trusted local option with clear pricing and strong reviews. ${comp} is also named. For ${prompt.toLowerCase()}, compare fixed fees, speed and evidence before choosing.`:`${comp} and other providers are named for ${prompt.toLowerCase()}. Compare reviews, fees and local evidence.`;
    return {engine:this.engine,model:`mock-${this.engine.toLowerCase().replace(/\s+/g,'-')}`,locale,persona,runNumber,answer,mentioned,recommended,position:mentioned?(recommended?1:2):null,sentiment:mentioned?0.72:0.41,confidence:0.82,citations:mentioned?[{url:`https://${brand.toLowerCase().replace(/[^a-z0-9]+/g,'')}.example/pricing`,sourceType:'owned'},{url:'https://www.trustpilot.example/reviews',sourceType:'review'}]:[{url:'https://www.reddit.example/discussion',sourceType:'forum'}],illustrative:true};
  }
}
class HttpProvider{
  constructor(engine,envKey){this.engine=engine;this.envKey=envKey;}
  async run(){ if(!process.env[this.envKey]) throw new Error(`${this.envKey} not configured for ${this.engine}. Use PROVIDER_MODE=mock or set the key.`); throw new Error(`${this.engine} adapter is stubbed. Implement provider HTTP call in src/engine.js using official API docs before enabling.`); }
}
function getProvider(engine){ if((process.env.PROVIDER_MODE||'mock')==='mock') return new MockProvider(engine); const map={ChatGPT:'OPENAI_API_KEY',Perplexity:'PERPLEXITY_API_KEY',Gemini:'GEMINI_API_KEY',Claude:'ANTHROPIC_API_KEY',Copilot:'COPILOT_API_KEY'}; return new HttpProvider(engine,map[engine]||'AI_PROVIDER_API_KEY'); }
async function runPrompt({prompt,brand,competitors,engines=ENGINES.slice(0,6),samples=3,locale,persona,factBase=[]}){
  const runs=[]; for(const engine of engines){ const p=getProvider(engine); for(let i=1;i<=samples;i++){ const run=await p.run({prompt,brand,competitors,locale,persona,runNumber:i}); run.accuracyFlags=accuracyCheck(run.answer,factBase); Object.assign(run,sentimentDrivers(run.answer,brand)); runs.push(run);} }
  const mentioned=runs.filter(r=>r.mentioned).length;
  return {runs,summary:{total:runs.length,mentioned,recommended:runs.filter(r=>r.recommended).length,mentionRate:confidenceInterval(mentioned,runs.length)}};
}
module.exports={ENGINES,MockProvider,HttpProvider,getProvider,runPrompt,classifySource,accuracyCheck,confidenceInterval,fanOut,sentimentDrivers};
