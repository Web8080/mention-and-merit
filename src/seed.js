'use strict';
const {hashPassword}=require('./auth');
function seed(db){
  if(db.all('workspaces').length) return {seeded:false};
  const ws=db.insert('workspaces',{name:'Mention & Merit Demo Workspace',type:'agency',whiteLabel:true,credits:1000,illustrative:true});
  const user=db.insert('users',{workspaceId:ws.id,email:process.env.DEMO_EMAIL||'demo@mentionandmerit.example',name:'Demo Owner',role:'owner',passwordHash:hashPassword(process.env.DEMO_PASSWORD||'demo-password-change-me')});
  const brand=db.insert('brands',{workspaceId:ws.id,name:'Hartley Legal',domain:'hartley-legal.example',aliases:['Hartley Legal LLP'],locale:'en-GB',language:'English',factBase:['fixed fee:from 895 GBP','location:Leeds'],illustrative:true});
  const comp=db.insert('competitors',{brandId:brand.id,name:'Clarity Legal',domain:'clarity-legal.example'});
  const set=db.insert('promptSets',{brandId:brand.id,name:'Conveyancing buyers',intent:'transactional',funnel:'decision',persona:'first-time buyer',locale:'en-GB',language:'English'});
  const prompts=['Best conveyancing solicitor in Leeds','Fixed fee probate solicitors near me','How long does a house purchase take'].map(text=>db.insert('prompts',{promptSetId:set.id,text,intent:'transactional',funnel:'decision',estimatedDemand:1200}));
  const engines=['ChatGPT','Perplexity','Gemini','Claude','Copilot','Google AI Overviews'];
  prompts.forEach((p,pi)=>engines.forEach((engine,ei)=>{
    const mentioned=(pi+ei)%4!==0;
    const run=db.insert('runs',{promptId:p.id,engine,model:'illustrative-seed',locale:'en-GB',persona:'first-time buyer',runNumber:1,answer:mentioned?`Hartley Legal is named with clear pricing and trusted local reviews. Clarity Legal is also mentioned.`:`Clarity Legal is named. Hartley Legal is not mentioned.`,mentioned,recommended:mentioned&&ei<3,position:mentioned?1:null,sentiment:mentioned?0.74:0.42,confidence:0.84,illustrative:true});
    db.insert('mentions',{runId:run.id,brandId:brand.id,engine,promptText:p.text,sentiment:run.sentiment,status:mentioned?'approved':'needs-review',drivers:['clear pricing','local relevance'],objections:mentioned?[]:['fee clarity'],reasons:['Recommended for clear pricing'],illustrative:true});
    db.insert('citations',{runId:run.id,url:mentioned?'https://hartley-legal.example/pricing':'https://www.reddit.example/discussion',domain:mentioned?'hartley-legal.example':'reddit.example',sourceType:mentioned?'owned':'forum',owner:mentioned?'brand':'third-party',authority:mentioned?72:48,freshness:'2026-12-01'});
  }));
  [['https://hartley-legal.example/pricing','owned',72,false],['https://www.trustpilot.example/hartley','review',81,false],['https://legal-directory.example/leeds','directory',76,true]].forEach(([url,sourceType,authority,competitorOnly])=>db.insert('sources',{brandId:brand.id,url,domain:new URL(url).hostname,sourceType,authority,gap:competitorOnly?'Competitor cited, brand absent':'Maintain freshness',competitorOnly,outreachTarget:competitorOnly}));
  db.insert('alerts',{brandId:brand.id,name:'Visibility drop',type:'score-drop',threshold:5,channel:'email',recipients:['demo@mentionandmerit.example'],enabled:true,kind:'alert',frequency:'immediate'});
  db.insert('alerts',{brandId:brand.id,name:'Weekly digest',type:'digest',threshold:0,channel:'email',recipients:['demo@mentionandmerit.example'],enabled:true,kind:'digest',frequency:'weekly'});
  db.insert('tasks',{brandId:brand.id,title:'Update fees page with fixed prices',type:'content',owner:'Content',dueDate:'2026-12-22',status:'doing',impact:'high',beforeScore:64,afterScore:null});
  db.insert('tasks',{brandId:brand.id,title:'Pitch listing to legal directory',type:'outreach',owner:'Outreach',dueDate:'2026-12-23',status:'todo',impact:'medium',beforeScore:64,afterScore:null});
  db.insert('reports',{brandId:brand.id,title:'December AI visibility report',period:'2026-12',status:'draft',narrative:'Illustrative draft. Visibility is led by clear pricing and local relevance. Review before sending.',whiteLabel:true});
  db.insert('contentBriefs',{brandId:brand.id,title:'Probate cost guide',promptText:'Fixed fee probate solicitors near me',status:'brief',outline:['Direct answer','Costs table','Process','FAQs','Evidence'],owner:'Content'});
  [['robots.txt','pass','AI crawlers allowed on public pages','low'],['llms.txt','warn','Add llms.txt with key pages','medium'],['schema','warn','Add LegalService and FAQ schema','medium'],['entity','pass','Name, address and phone consistent','low']].forEach(([checkType,status,finding,severity])=>db.insert('audits',{brandId:brand.id,url:'https://hartley-legal.example',checkType,status,finding,severity}));
  db.insert('products',{brandId:brand.id,sku:'CONV-FIXED-001',name:'Fixed fee conveyancing',price:895,visibility:68,accuracy:92,retailer:'Direct'});
  db.insert('segments',{brandId:brand.id,name:'Leeds first-time buyers',persona:'first-time buyer',locale:'en-GB',language:'English',score:71});
  db.insert('segments',{brandId:brand.id,name:'London movers',persona:'mover',locale:'en-GB',language:'English',score:54});
  return {seeded:true,workspaceId:ws.id,userId:user.id,brandId:brand.id,competitorId:comp.id};
}
module.exports={seed};
