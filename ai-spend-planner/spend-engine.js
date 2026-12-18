/* SymVaya AI spend planner: the pricing engine.
   Used by the planner page (plan.html) and by the server function that stores each plan
   (netlify/functions/spend-submit.mjs), so the on-screen report, the email and the record always agree.
   List prices as of 16 December 2026, in US dollars; rupees at Rs 93 per dollar. */
const VEND={
 OpenAI:{loc:'Global API; data-residency endpoints cost about 10% more',vis:1},
 Anthropic:{loc:'Global API; data-residency endpoints cost about 10% more',vis:1},
 Google:{loc:'Global API; data-residency endpoints cost about 10% more',vis:1},
 Microsoft:{loc:'Inside your Microsoft 365 tenant (seats only)',seats:1},
 Sarvam:{loc:'India: runs on GPUs in India',india:1},
 DeepSeek:{loc:'China: DeepSeek\'s own API'},
 Mistral:{loc:'Mistral API (French company)'},
 Amazon:{loc:'Your AWS region, through Bedrock',vis:1},
 xAI:{loc:'xAI API'},
 Alibaba:{loc:'Alibaba Cloud international endpoint (Singapore)'},
 'Open models':{loc:'Your AWS region, through Bedrock (Gemma priced in Mumbai)'}
};
const VALL=Object.keys(VEND);
const BIG=['OpenAI','Anthropic','Google'];
const R93=x=>+(x/93).toFixed(4);
const RATES0={
 'gpt-luna':{n:'GPT-6 Luna',v:'OpenAI',i:.10,c:.01,o:.50},
 'gpt-terra':{n:'GPT-6.1 Terra',v:'OpenAI',i:1,c:.05,o:5},
 'gpt-sol':{n:'GPT-6.2 Sol',v:'OpenAI',i:2,c:.10,o:10},
 'gpt-astra':{n:'GPT-6.2 Astra',v:'OpenAI',i:8,c:.40,o:40},
 'cl-haiku':{n:'Claude Haiku 5.5',v:'Anthropic',i:.10,c:.01,o:.50,note:'5x above 100K-token prompts'},
 'cl-sonnet':{n:'Claude Sonnet 5.5',v:'Anthropic',i:2,c:.10,o:10},
 'cl-opus':{n:'Claude Opus 5.5',v:'Anthropic',i:4,c:.20,o:20},
 'cl-fable':{n:'Claude Fable 5.2',v:'Anthropic',i:8,c:.20,o:40},
 'gm-lite':{n:'Gemini 3.1 Flash-Lite',v:'Google',i:.25,c:.025,o:1.5},
 'gm-flash':{n:'Gemini 3.8 Flash',v:'Google',i:1.5,c:.15,o:7.5,note:'2027 rate; $0.75 / $3.75 until 31 Dec 2026'},
 'gm-pro':{n:'Gemini 3.1 Pro',v:'Google',i:2,c:.20,o:12,note:'$4 / $18 above 200K tokens'},
 'gm-argon':{n:'Gemini 4 Argon',v:'Google',i:4,c:.20,o:20},
 'sv-ds':{n:'DeepSeek V4.1 Flash, hosted in India by Sarvam',v:'Sarvam',i:R93(14),c:R93(14),o:R93(55),note:'Rs 14 / Rs 55; no cache discount assumed; Sarvam says prompts are not passed to DeepSeek'},
 'sv-105':{n:'Sarvam 105B',v:'Sarvam',i:R93(15),c:R93(15),o:R93(60),note:'Rs 15 / Rs 60; introductory Rs 10 / Rs 0.25 cached / Rs 25'},
 'ds-flash':{n:'DeepSeek V4.1 Flash',v:'DeepSeek',i:.30,c:.006,o:1.20,note:'Peak rate; off-peak is half'},
 'ds-pro':{n:'DeepSeek V4 Pro',v:'DeepSeek',i:1.32,c:.044,o:3.96,note:'Peak rate; off-peak is half'},
 'ms-small':{n:'Mistral Small 4',v:'Mistral',i:.15,c:.015,o:.60},
 'ms-large3':{n:'Mistral Large 3',v:'Mistral',i:.50,c:.05,o:1.50},
 'ms-large4':{n:'Mistral Large 4 (preview)',v:'Mistral',i:1.36,c:.14,o:4.18},
 'nova-lite':{n:'Amazon Nova 2 Lite',v:'Amazon',i:.30,c:.075,o:2.50},
 'nova-pro':{n:'Amazon Nova 2 Pro (preview)',v:'Amazon',i:1.25,c:.313,o:10},
 'nova-prem':{n:'Amazon Nova Premier',v:'Amazon',i:2.50,c:2.50,o:12.50,note:'No cache discount assumed'},
 'grok-fast':{n:'Grok 4.1 Fast',v:'xAI',i:.20,c:.20,o:.50,note:'Cache rate not captured; set to the input rate'},
 'grok-43':{n:'Grok 4.3',v:'xAI',i:1.25,c:.20,o:2.50},
 'grok-47':{n:'Grok 4.7',v:'xAI',i:2,c:.50,o:6,note:'Doubles above 200K-token prompts'},
 'qw-plus':{n:'Qwen3.7-Plus',v:'Alibaba',i:.40,c:.40,o:1.60,note:'Shortest-prompt bracket; no cache discount assumed'},
 'qw-max':{n:'Qwen3.8 Max',v:'Alibaba',i:2,c:2,o:6,note:'No cache discount assumed'},
 'gemma':{n:'Gemma 4 31B on Bedrock (Mumbai)',v:'Open models',i:.17,c:.17,o:.48},
 'llama-mav':{n:'Llama 4 Maverick on Bedrock',v:'Open models',i:.24,c:.24,o:.97},
 'ds-bed':{n:'DeepSeek V3.2 on Bedrock',v:'Open models',i:.62,c:.62,o:1.85}
};
const TIERS={
 OpenAI:{efficient:'gpt-luna',balanced:'gpt-sol',advanced:'gpt-astra'},
 Anthropic:{efficient:'cl-haiku',balanced:'cl-sonnet',advanced:'cl-opus'},
 Google:{efficient:'gm-lite',balanced:'gm-flash',advanced:'gm-argon'},
 Sarvam:{efficient:'sv-ds',balanced:'sv-105',advanced:'sv-105'},
 DeepSeek:{efficient:'ds-flash',balanced:'ds-pro',advanced:'ds-pro'},
 Mistral:{efficient:'ms-small',balanced:'ms-large3',advanced:'ms-large4'},
 Amazon:{efficient:'nova-lite',balanced:'nova-pro',advanced:'nova-prem'},
 xAI:{efficient:'grok-fast',balanced:'grok-43',advanced:'grok-47'},
 Alibaba:{efficient:'qw-plus',balanced:'qw-plus',advanced:'qw-max'},
 'Open models':{efficient:'gemma',balanced:'llama-mav',advanced:'ds-bed'}
};
const V=Object.keys(TIERS);
const NEXT={efficient:'balanced',balanced:'advanced',advanced:'advanced'};
const kRow=(big,rest)=>Object.fromEntries(V.map(v=>[v,v in big?big[v]:rest]));
const K0={
 text:kRow({OpenAI:1,Anthropic:1.55,Google:1.15},1),
 code:kRow({OpenAI:1,Anthropic:1.72,Google:1.16},1),
 agent:kRow({OpenAI:1,Anthropic:1.77,Google:1.284},1),
 indic:kRow({OpenAI:1.84,Anthropic:2.82,Google:1.84,Sarvam:1.39},1.84),
 img:kRow({OpenAI:1024,Anthropic:1296,Google:1032,Amazon:1024},0)
};
const VID=[{id:'veo-std',n:'Veo 3.1 Standard with audio',p:.40},{id:'veo-vo',n:'Veo 3.1 Standard, video only (Vertex)',p:.20},{id:'veo-fast',n:'Veo 3.1 Fast, 720p',p:.10},{id:'veo-lite8',n:'Veo 3.1 Lite, 1080p',p:.08},{id:'veo-lite5',n:'Veo 3.1 Lite, 720p',p:.05}];
const IMG=[{id:'gi-low',n:'GPT Image 2, low',p:.006,up:'gi-med'},{id:'gi-med',n:'GPT Image 2, medium',p:.053,up:'gi-high'},{id:'gi-high',n:'GPT Image 2, high',p:.211,up:'gi-high'},{id:'nb-b',n:'Nano Banana 2.1, 1K batch',p:.0168,up:'nb-1k'},{id:'nb-1k',n:'Nano Banana 2.1, 1K',p:.0336,up:'nb-2k'},{id:'nb-2k',n:'Nano Banana 2.1, 2K',p:.0504,up:'nb-2k'}];
const TPL={
 assistant:{kind:'seats',name:'AI assistant seats',users:2000,active:70,inM:2.4,outM:.21,cache:60,prof:'text',lang:'en',eff:5,bal:85,adv:10,prem:10,usageX:3,seatG:10,suite:'microsoft',pin:'cl-ent'},
 coding:{kind:'seats',name:'Coding agents',users:300,active:100,inM:55,outM:1.2,cache:95,prof:'code',lang:'en',eff:0,bal:60,adv:40,prem:100,usageX:2.5,seatG:0,suite:'microsoft',pin:'cl-ent'},
 agentic:{kind:'agent',name:'Back-office agent: KYC and loan checks',unit:'case',units:40000,steps:12,base:12000,ctxG:1100,outT:800,cache:80,pattern:'planner',tier:'balanced',strong:'advanced',plans:3,subs:3,tools:0,toolFee:.01,runMin:5,runRate:.10,retry:5,human:3,prof:'agent',lang:'en',up:20},
 agentRes:{kind:'agent',name:'Research agent (orchestrator and sub-agents)',unit:'report',units:2000,steps:15,base:6000,ctxG:3000,outT:1000,cache:60,pattern:'multi',tier:'efficient',strong:'advanced',plans:4,subs:4,tools:20,toolFee:.01,runMin:20,runRate:.10,retry:10,human:40,prof:'agent',lang:'en',up:20},
 agentOps:{kind:'agent',name:'Order-to-cash agent',unit:'order',units:3000,steps:10,base:8000,ctxG:900,outT:500,cache:70,pattern:'single',tier:'balanced',strong:'advanced',plans:0,subs:1,tools:2,toolFee:.01,runMin:3,runRate:.10,retry:5,human:2.5,prof:'agent',lang:'en',up:20},
 voice:{kind:'voice',name:'Voice bot',calls:100000,mins:4,caller:50,turns:8,instr:2000,up:30},
 calls:{kind:'api',name:'Call summaries and QA',unit:'call',units:200000,rpu:1,inT:3500,outT:500,cache:42.86,batch:true,prof:'text',lang:'en',design:'single',tier:'efficient',cheap:'efficient',strong:'balanced',share:20,up:30,img:0,extra:.024,fixed:0},
 support:{kind:'api',name:'Customer support agent',unit:'chat',units:300000,rpu:6,inT:6000,outT:300,cache:50,batch:false,prof:'text',lang:'en',design:'routed',tier:'balanced',cheap:'efficient',strong:'balanced',share:20,up:15,img:0,extra:0,fixed:0},
 media:{kind:'media',name:'Marketing video and images',clips:200,secs:8,takes:4,vid:'veo-std',finals:5000,drafts:2,dImg:'gi-low',fImg:'gi-med',up:30},
 docs:{kind:'api',name:'Document processing',unit:'page',units:1000000,rpu:1,inT:2500,outT:400,cache:40,batch:true,prof:'text',lang:'en',design:'routed',tier:'efficient',cheap:'efficient',strong:'balanced',share:10,up:10,img:0,extra:0,fixed:0},
 rag:{kind:'api',name:'Knowledge assistant',unit:'question',units:440000,rpu:1,inT:5000,outT:400,cache:30,batch:false,prof:'text',lang:'en',design:'single',tier:'efficient',cheap:'efficient',strong:'balanced',share:20,up:30,img:0,extra:0,fixed:.10},
 claims:{kind:'api',name:'Claims photo checks',unit:'claim',units:200000,rpu:1,inT:1000,outT:500,cache:100,batch:false,prof:'text',lang:'en',design:'single',tier:'efficient',cheap:'efficient',strong:'balanced',share:20,up:30,img:6,extra:0,fixed:0}
};
const TPLN={assistant:'AI assistant (seats)',coding:'Coding agents (seats or API)',agentic:'Agentic: planner and executor',agentRes:'Agentic: orchestrator and sub-agents',agentOps:'Agentic: single agent',voice:'Voice bot',calls:'Call summaries and QA',support:'Customer support chatbot',media:'Video and image generation',docs:'Document processing',rag:'Knowledge assistant (RAG)',claims:'Vision: photo checks'};
const clone=o=>JSON.parse(JSON.stringify(o));
const mk=(t,ov)=>({...clone(TPL[t]),tpl:t,...(ov||{})});
const PRESETS={
 ent:{n:'Enterprise: financial services, 5,000 staff',lede:'an Indian financial-services firm with 5,000 staff on Microsoft 365',
  uses:()=>['assistant','coding','agentic','voice','calls','support','media','docs','rag','claims'].map(t=>mk(t))},
 mid:{n:'Mid-size: manufacturer and distributor, 500 staff',lede:'an Indian manufacturer and distributor with 500 staff on Microsoft 365, selling through dealers',
  uses:()=>[
   mk('assistant',{users:150,pin:null,prem:0,seatG:15}),
   mk('coding',{name:'Developer seats',users:12,pin:null}),
   mk('agentOps',{}),
   mk('support',{name:'Dealer and customer support chatbot (Indian languages)',units:15000,rpu:5,lang:'indic'}),
   mk('docs',{name:'Invoice and purchase-order extraction',units:40000,data:'internal'}),
   mk('rag',{name:'Product and policy knowledge assistant',units:15000}),
   mk('voice',{name:'Service-call voice bot',calls:4000,mins:3}),
   mk('calls',{name:'Sales call summaries',units:6000})]},
 small:{n:'Small business: D2C brand, 50 staff',lede:'an Indian direct-to-consumer brand with 50 staff on Google Workspace Business Standard',
  uses:()=>[
   mk('assistant',{users:25,suite:'google',pin:null,prem:0,seatG:20}),
   mk('support',{name:'WhatsApp customer support (Indian languages)',units:4000,rpu:4,lang:'indic'}),
   mk('agentOps',{name:'Lead follow-up agent',data:'personal',unit:'lead',units:1500,steps:6,base:4000,ctxG:600,outT:400,tier:'efficient',tools:1,runMin:1,human:1.5}),
   mk('media',{name:'Product images and short videos',clips:10,secs:8,takes:3,vid:'veo-fast',finals:300,drafts:2,dImg:'nb-b',fImg:'nb-1k'}),
   mk('docs',{name:'Invoice and GST bill extraction',units:1500,data:'internal'})]}
};
const INF0={tokM:10000,ratio:3,cache:50,cv:'OpenAI',ct:'balanced',tpsH:2000,tpsB:6000,util:50,inr:356,neo:3.9,aws:5.97,capex:550000,life:48,kw:14,pue:1.4,tariff:9,sup:15};
const PERS0=[{n:'Light user',inM:.5,outM:.05,cache:50,prof:'text'},{n:'Standard user',inM:2.4,outM:.21,cache:60,prof:'text'},{n:'Power user',inM:10,outM:.8,cache:60,prof:'text'},{n:'Developer with agents',inM:55,outM:1.2,cache:95,prof:'code'}];
const allowSet=list=>Object.fromEntries(VALL.map(v=>[v,list.includes(v)]));
const ALLA=allowSet(VALL);
const usesFor=size=>PRESETS[size].uses().map((u,i)=>({...u,id:'u'+(i+1),open:false}));
const fresh=(size='ent')=>{const uses=usesFor(size);return{ver:2,size,view:'cfo',cur:'INR',phase:true,india:false,head:1.5,fx:93,cont:15,grow:40,allow:allowSet([...BIG,'Microsoft']),rates:clone(RATES0),k:clone(K0),inf:clone(INF0),uses,seq:uses.length+1}};
let S=fresh();
// ---------- money
const money=v=>{if(S.cur==='INR'){return'₹'+Math.round(v*S.fx).toLocaleString('en-IN')}return'$'+Math.round(v).toLocaleString('en-US')};
const money2=v=>{const d=S.cur==='INR'?2:Math.abs(v)<.1?4:2;return S.cur==='INR'?'₹'+(v*S.fx).toLocaleString('en-IN',{maximumFractionDigits:d}):'$'+v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})};
const short=v=>{if(S.cur==='INR'){const r=v*S.fx;if(r>=1e7)return'₹'+(r/1e7).toFixed(2)+' crore';if(r>=1e5)return'₹'+(r/1e5).toFixed(1)+' lakh';return'₹'+Math.round(r).toLocaleString('en-IN')}if(v>=1e6)return'$'+(v/1e6).toFixed(2)+'M';if(v>=1e4)return'$'+Math.round(v/1e3)+'K';return'$'+Math.round(v).toLocaleString('en-US')};

// ---------- engine
const kf=(v,prof,lang)=>(S.k[prof][v]??1)*(lang==='indic'?(S.k.indic[v]??1.84):1);
const tokCost=(mid,u,inTok,outTok)=>{const m=S.rates[mid];const c=u.cache/100;return kf(m.v,u.prof,u.lang)*(inTok*((1-c)*m.i+c*m.c)+outTok*m.o)/1e6};
const perReq=(mid,u)=>{const m=S.rates[mid];let x=tokCost(mid,u,u.inT,u.outT)+(u.img||0)*(S.k.img[m.v]||0)*m.i/1e6;return u.batch?x/2:x};
const mixReq=(v,u,cheapT,strongT,s)=>(1-s)*perReq(TIERS[v][cheapT],u)+s*perReq(TIERS[v][strongT],u);
function apiCosts(u){
 const req=u.units*u.rpu,g=S.grow/100,up=u.up/100;
 return V.map(v=>{
  let base,high,label;
  if(u.design==='single'){const t=u.tier;base=req*perReq(TIERS[v][t],u);high=req*((1-up)*perReq(TIERS[v][t],u)+up*perReq(TIERS[v][NEXT[t]],u));label=S.rates[TIERS[v][t]].n}
  else{const s=u.share/100,s2=Math.min(1,s+up);base=req*mixReq(v,u,u.cheap,u.strong,s);high=req*mixReq(v,u,u.cheap,u.strong,s2);label=TIERS[v][u.cheap]===TIERS[v][u.strong]?S.rates[TIERS[v][u.cheap]].n:`${S.rates[TIERS[v][u.cheap]].n} ${100-u.share}% → ${S.rates[TIERS[v][u.strong]].n} ${u.share}%`}
  const ex=u.units*u.extra+u.fixed;
  const vis=!(u.img>0)||!!VEND[v].vis;
  return{id:v,v,label,base:base+ex,high:(1+g)*(high+ex),ok:vis,note:vis?'':'Image input not priced here'}
 })
}
// agentic workflow: each step re-reads the context, which grows by ctxG tokens a step
function agentTask(u,v,workT,planT){
 const n=Math.max(1,u.steps),loopIn=n*u.base+u.ctxG*n*(n-1)/2,loopOut=n*u.outT,full=u.base+u.ctxG*n;
 const w=TIERS[v][workT],p=TIERS[v][planT];
 if(u.pattern==='single')return tokCost(w,u,loopIn,loopOut);
 const plan=u.plans*tokCost(p,u,full,u.outT);
 if(u.pattern==='planner')return tokCost(w,u,loopIn,loopOut)+plan;
 return Math.max(1,u.subs)*tokCost(w,u,loopIn,loopOut)+u.plans*tokCost(p,u,u.base+Math.max(1,u.subs)*u.outT*n,u.outT);
}
function agentCosts(u){
 const g=S.grow/100,up=u.up/100,r=1+u.retry/100;
 const other=u.tools*u.toolFee+u.runMin/60*u.runRate;
 return V.map(v=>{
  const t0=agentTask(u,v,u.tier,u.strong),t1=agentTask(u,v,NEXT[u.tier],u.strong);
  const tok=t0*r,per=tok+other*r;
  const w=S.rates[TIERS[v][u.tier]].n,p=S.rates[TIERS[v][u.strong]].n;
  const label=u.pattern==='single'?`${w}, ${u.steps} steps`:u.pattern==='planner'?`${w} doing ${u.steps} steps, ${p} planning`:`${Math.max(1,u.subs)} × ${w} sub-agents, ${p} orchestrating`;
  return{id:v,v,label,base:u.units*per,high:(1+g)*u.units*(((1-up)*t0+up*t1)*r+other*r),per,tok,tools:u.tools*u.toolFee*r,run:u.runMin/60*u.runRate*r}
 })
}
function seatUsage(v,u,mult){const c=u.cache/100;let t=0;for(const [tier,w] of [['efficient',u.eff],['balanced',u.bal],['advanced',u.adv]]){if(!w)continue;const m=S.rates[TIERS[v][tier]];t+=w/100*kf(v,u.prof,u.lang)*(u.inM*1e6*((1-c)*m.i+c*m.c)+u.outM*1e6*m.o)/1e6}return t*(mult||1)}
const mixL=p=>p<=0?'Standard seats':p>=100?'Premium seats':`${100-p}% Standard and ${p}% Premium seats`;
function seatCosts(u){
 const n=u.users,a=u.active/100,g=1+u.seatG/100,p=u.prem/100,X=u.usageX,s=u.suite||'none';
 const all=u.prem>=100,gen=(ok,note)=>all?[false,'No heavy-use tier; set Premium seats below 100% to compare']:[ok,note];
 const fixed=(id,v,label,price,ok,note,gn)=>{if(gn)[ok,note]=gen(ok,note);return{id,v,label,base:n*price,high:n*g*price,ok,note}};
 const o=[
  fixed('cg-std','OpenAI','ChatGPT Business, Standard seats',20,true,'Usage limits per seat',1),
  fixed('cg-mix','OpenAI',`ChatGPT Business, ${mixL(u.prem)}`,(1-p)*20+p*100,true,'Usage limits per seat'),
  {id:'cl-ent',v:'Anthropic',label:'Claude Enterprise, $20 seat plus usage at API rates',base:n*(20+a*seatUsage('Anthropic',u)),high:n*g*(20+a*seatUsage('Anthropic',u,X)),ok:n>=20,note:'20-seat minimum; no usage caps'},
  fixed('cl-team','Anthropic',`Claude Team, ${mixL(u.prem)}`,(1-p)*20+p*100,n<=150,'2 to 150 seats'),
  fixed('gm-ent','Google','Gemini Enterprise Standard',30,true,'From $30',1),
  fixed('gm-bus','Google','Gemini Enterprise Business',21,n<=300,'Up to 300 seats',1),
  s==='google'?fixed('ws-std','Google','Gemini in Google Workspace (already licensed)',0,true,'Included in Business Standard and above, which the client already pays for; usage limits apply',1)
   :fixed('ws-std','Google','Google Workspace Business Standard, Gemini included',14,s==='none'&&n<=300,s==='microsoft'?'Would mean moving email and files off Microsoft 365':'Price of the whole suite; up to 300 users',1),
  s==='microsoft'?fixed('m365-cb','Microsoft','Microsoft 365 Copilot Business add-on',21,n<=300,'Up to 300 users; $18 promotion ends 31 Dec 2026',1)
   :fixed('m365-cb','Microsoft','Microsoft 365 Business Standard with Copilot',23.5,s==='none'&&n<=300,s==='google'?'Would mean moving off Google Workspace':'Whole suite plus Copilot; up to 300 users',1),
  fixed('m365-ent','Microsoft','Microsoft 365 Copilot, enterprise add-on',30,s==='microsoft','Needs a Microsoft 365 plan',1),
 ];
 for(const v of V)o.push({id:'api-'+v,v,label:`API only, ${v} models, same tier mix`,base:n*a*seatUsage(v,u),high:n*g*a*seatUsage(v,u,X),ok:true,diy:true,note:'Needs your own chat front end; pin it to use'});
 return o
}
function voiceCosts(u){
 const cm=u.mins*u.caller/100,bm=u.mins-cm,g=S.grow/100;
 const llm=mid=>{const m=S.rates[mid];const f=kf(m.v,'text','en');return f*(u.turns*3000*(.3*m.i+.7*m.c)+u.turns*60*m.o)/1e6};
 const casc=(mid,sv)=>sv?cm*.49/S.fx+bm*900*2/1000/S.fx+llm(mid):cm*.017+bm*900*15/1e6+llm(mid);
 const per=[
  {id:'gm-live',v:'Google',label:'Speech to speech: Gemini 3.8 Live',c:cm*1500*3/1e6+bm*1500*12/1e6+u.turns*u.instr*S.k.text.Google*.75/1e6},
  {id:'rt-mini',v:'OpenAI',label:'Speech to speech: gpt-realtime-2.1-mini',c:(cm*600*10+bm*1200*20+u.turns*u.instr*.06)/1e6},
  {id:'rt-full',v:'OpenAI',label:'Speech to speech: gpt-realtime-2.1',c:(cm*600*32+bm*1200*64+u.turns*u.instr*.40)/1e6},
 ];
 for(const v of V){const seen=new Set();for(const t of ['efficient','balanced']){const mid=TIERS[v][t];if(seen.has(mid))continue;seen.add(mid);const sv=v==='Sarvam';per.push({id:`cas-${v}-${t}`,v,label:sv?`Cascade: Sarvam speech-to-text, ${S.rates[mid].n}, Sarvam Bulbul voice`:`Cascade: OpenAI transcription, ${S.rates[mid].n}, OpenAI voice`,c:casc(mid,sv)})}}
 const max=Math.max(...per.map(x=>x.c));
 return per.map(x=>({...x,base:x.c*u.calls,high:(1+g)*u.calls*((1-u.up/100)*x.c+u.up/100*max),unit:x.c}))
}
const imgP=id=>IMG.find(x=>x.id===id)||IMG[0];
function mediaCosts(u){
 const sec=u.clips*u.secs*u.takes,g=S.grow/100,up=u.up/100;
 const dr=u.finals*u.drafts*imgP(u.dImg).p;
 const fin=u.finals*imgP(u.fImg).p,finH=u.finals*((1-up)*imgP(u.fImg).p+up*imgP(imgP(u.fImg).up).p);
 return VID.map(x=>({id:x.id,v:'Google',label:`${x.n} ($${x.p.toFixed(2)}/s) plus images`,base:sec*x.p+dr+fin,high:(1+g)*(sec*x.p+dr+finH),unit:x.p}))
}
function costs(u){return u.kind==='api'?apiCosts(u):u.kind==='agent'?agentCosts(u):u.kind==='seats'?seatCosts(u):u.kind==='voice'?voiceCosts(u):mediaCosts(u)}
const cheap=a=>[...a].sort((x,y)=>x.base-y.base)[0];
const fits=(u,x)=>!(u.kind==='voice'&&u.prio==='quality'&&String(x.id).startsWith('cas-'));
function choose(u,al){
 al=al||S.use||S.allow;
 const o=adjust(u,costs(u));
 const ok=o.filter(x=>x.ok!==false&&(u.kind==='media'||al[x.v])&&fits(u,x));
 let pick,none=false;
 if(u.kind==='media')pick=o.find(x=>x.id===u.vid);
 else if(u.pin)pick=ok.find(x=>x.id===u.pin);
 if(!pick)pick=cheap(ok.filter(x=>!x.diy));
 if(!pick){pick=cheap(o.filter(x=>x.ok!==false&&!x.diy))||o[0];none=true}
 return{o,ok,pick,none}
}



// ---------- what matters most for each use case: cost, balanced (the default) or quality
export const PRIOS=[['cost','Lowest cost'],['bal','Balanced'],['quality','Best quality']];
const DOWN={advanced:'balanced',balanced:'efficient',efficient:'efficient'};
const prioOk=u=>['api','agent','seats','voice'].includes(u.kind);
function applyPrio(u,p){
 u.prio=prioOk(u)&&PRIOS.some(x=>x[0]===p)?p:'bal';if(u.prio==='bal')return u;
 const sh=u.prio==='quality'?(t=>NEXT[t]):(t=>DOWN[t]);
 if(u.kind==='api'){if(u.design==='single')u.tier=sh(u.tier);else{u.cheap=sh(u.cheap);u.strong=sh(u.strong)}}
 else if(u.kind==='agent'){u.tier=sh(u.tier);u.strong=sh(u.strong)}
 else if(u.kind==='seats'){const e=u.eff||0,b=u.bal||0,a=u.adv||0;if(u.prio==='quality'){u.eff=e/2;u.bal=b/2+e/2;u.adv=a+b/2}else{u.adv=a/2;u.bal=b/2+a/2;u.eff=e+b/2}}
 return u;
}
// ---------- how many vendors to manage: 1, 2 or 0 (no limit). The office-suite vendor does not count.
export const VLIMITS=[[1,'One main vendor'],[2,'Up to two vendors'],[0,'The best vendor for each use case']];
const SUITE_V={microsoft:'Microsoft',google:'Google'};
function subsets(a,k){const out=[[]];for(const v of a){const n=out.length;for(let i=0;i<n;i++)if(out[i].length<k)out.push([...out[i],v])}return out}
function vendorSet(){
 const acc=VALL.filter(v=>S.allow[v]);if(!S.maxV)return S.allow;
 const free=SUITE_V[S.suite]&&S.allow[SUITE_V[S.suite]]?[SUITE_V[S.suite]]:[];
 const rest=acc.filter(v=>!free.includes(v));if(rest.length<=S.maxV)return S.allow;
 const opts=S.uses.map(u=>({u,f:fac(u),o:adjust(u,costs(u)).filter(x=>x.ok!==false&&!x.diy&&fits(u,x))}));
 let best=null,bestC=Infinity;
 for(const sub of subsets(rest,S.maxV)){if(!sub.length)continue;const al=allowSet([...free,...sub]);let c=0;
  for(const x of opts){if(x.u.kind==='media')continue;const m=cheap(x.o.filter(y=>al[y.v]));c+=m?m.base*x.f:1e15}
  if(c<bestC){bestC=c;best=al}}
 return best||S.allow;
}

// ---------- rollout, data sensitivity and compliance adjustments
const DEFS={assistant:['internal',0,1,3],coding:['internal',0,1,2],agentic:['regulated',1,4,3],agentRes:['internal',0,4,3],agentOps:['internal',0,3,3],voice:['personal',0,3,3],calls:['personal',0,2,2],support:['personal',0,2,3],media:['public',0,1,1],docs:['personal',0,2,2],rag:['internal',0,2,2],claims:['regulated',1,3,3]};
function norm(u){const d=DEFS[u.tpl]||['internal',0,1,1];if(u.data==null)u.data=d[0];if(u.decide==null)u.decide=!!d[1];if(u.start==null)u.start=d[2];if(u.ramp==null)u.ramp=d[3];return u}
const sens=u=>u.data==='personal'||u.data==='regulated';
// timing: how fast teams take up new tools stretches each use case's ramp; seasonality moves
// customer-facing, pay-per-use volume between the two halves of the plan year (yearly volume unchanged)
export const SPEEDS=[['fast','Fast: about half the usual time'],['typical','Typical'],['slow','Slow: about twice as long']];
const SPEED_X={fast:.5,typical:1,slow:2};
const SEASONAL=['support','voice','calls','docs','claims','agentOps','agentic','media'];
const sw=(u,m)=>!S.season||S.season===50||!SEASONAL.includes(u.tpl)?1:(m<=6?2*S.season/100:2*(100-S.season)/100);
const fm=(u,m)=>{let ph=1;if(S.phase!==false){const s=Math.min(12,Math.max(1,Math.round(u.start||1))),r=Math.max(1,Math.round((u.ramp||1)*(SPEED_X[S.speed]||1)));ph=m<s?0:Math.min(1,(m-s+1)/r)}return ph*sw(u,m)};
const fac=u=>{let t=0;for(let m=1;m<=12;m++)t+=fm(u,m);return t};
const addNote=(x,n)=>{x.note=x.note?x.note+'; '+n:n};
function adjust(u,o){
 if(!sens(u))return o;
 for(const x of o){
  if(x.v==='DeepSeek'){x.ok=false;addNote(x,'Hosted in China: not for personal or regulated data')}
  else if(S.india){
   if(['xAI','Alibaba','Mistral'].includes(x.v)){x.ok=false;addNote(x,'Processes data outside India')}
   else if(BIG.includes(x.v)&&u.kind!=='seats'&&u.kind!=='media'){x.base*=1.1;x.high*=1.1;if(x.per!=null){x.per*=1.1;x.tok*=1.1}if(x.unit!=null)x.unit*=1.1;addNote(x,'Includes about 10% for in-region processing; confirm India availability')}
   else if(x.v==='Amazon'||x.v==='Open models')addNote(x,'Run it in the AWS Mumbai region');
   else if(u.kind==='seats')addNote(x,'Confirm where chat history is stored')
  }
 }
 return o
}

// ---------- what the visitor can pick
export const SIZES=[{id:'ent',n:'Large enterprise',d:'Thousands of staff, several AI programmes'},{id:'mid',n:'Mid-size company',d:'Hundreds of staff, a small IT team'},{id:'small',n:'Small business',d:'Under 100 staff, no dedicated AI team'}];
export const SECTORS=[['bfsi','Banking, insurance or financial services'],['health','Healthcare'],['mfg','Manufacturing'],['retail','Retail and consumer'],['tech','Technology and IT services'],['other','Other']];
export const SUITES=[['microsoft','Microsoft 365'],['google','Google Workspace'],['none','Neither, or something else']];
export const DATA=[['public','Public or marketing content'],['internal','Internal business data'],['personal','Personal data of customers or staff'],['regulated','Regulated records (financial, health, credit)']];
export const GROUPS=[
 {n:'People and productivity',ids:['assistant','coding']},
 {n:'Customers',ids:['support','voice','calls']},
 {n:'Operations and back office',ids:['docs','rag','claims','agentic','agentOps','agentRes']},
 {n:'Marketing',ids:['media']}];
export const CASES={
 assistant:{n:'AI assistant for staff',d:'Chat assistant for writing, analysis and research, bought as user licences',vol:'users',vl:'Number of users'},
 coding:{n:'Coding assistant for developers',d:'AI pair-programmer and coding agents for your software team',vol:'users',vl:'Number of developers'},
 support:{n:'Customer support chatbot',d:'Answers customer questions on your website, app or WhatsApp',vol:'units',vl:'Customer chats a month'},
 voice:{n:'Voice bot for calls',d:'Answers or makes phone calls in natural speech',vol:'calls',vl:'Calls a month'},
 calls:{n:'Call summaries and quality checks',d:'Transcribes and summarises recorded calls',vol:'units',vl:'Calls a month'},
 docs:{n:'Document processing',d:'Reads invoices, forms and KYC documents and extracts the data',vol:'units',vl:'Pages a month'},
 rag:{n:'Knowledge assistant',d:'Answers staff questions from your policies and documents',vol:'units',vl:'Questions a month'},
 claims:{n:'Photo and image checks',d:'Checks photos, for example for claims or quality inspection',vol:'units',vl:'Cases a month'},
 agentic:{n:'Back-office AI agent',d:'Works through a multi-step case, such as KYC or loan checks, with a planner checking its work',vol:'units',vl:'Cases a month'},
 agentOps:{n:'Process AI agent',d:'Runs a routine process end to end, such as order-to-cash or lead follow-up',vol:'units',vl:'Tasks a month'},
 agentRes:{n:'Research AI agent',d:'A lead agent and helpers research a topic and write a report',vol:'units',vl:'Reports a month'},
 media:{n:'Marketing images and video',d:'Generates product images and short video clips',vol:'clips',vl:'Video clips a month'}};
const SCALE={ent:1,mid:.1,small:.01};
export const SECTOR_OF={ent:'bfsi',mid:'mfg',small:'retail'};
export const VSETS=[{k:'big',n:'The main providers',d:'OpenAI, Anthropic, Google and Microsoft',list:[...BIG,'Microsoft']},{k:'india',n:'Main providers plus India-hosted',d:'Adds Sarvam, which runs on GPUs in India',list:[...BIG,'Microsoft','Sarvam']},{k:'all',n:'All 11 vendors',d:'Adds DeepSeek, Mistral, Amazon, xAI, Alibaba and open models',list:VALL}];
export {VALL,VEND,RATES0,TIERS,K0};

// default use cases and volumes for a company size
export function defaults(size){
 const pre=PRESETS[size]?PRESETS[size].uses():[];
 const byTpl={};for(const u of pre)if(!byTpl[u.tpl])byTpl[u.tpl]=norm(u);
 const out={};
 for(const id of Object.keys(CASES)){
  const u=byTpl[id]||norm(mk(id)),k=CASES[id].vol;
  let vol=u[k];if(!byTpl[id])vol=Math.max(1,Math.round(vol*(SCALE[size]||1)));
  out[id]={on:!!byTpl[id],vol,data:u.data,start:u.start};
 }
 return out;
}

// build the engine's state from the visitor's answers
function build(inp){
 const size=PRESETS[inp.size]?inp.size:'ent';
 const st=fresh(size);
 const pre=PRESETS[size].uses();const byTpl={};for(const u of pre)if(!byTpl[u.tpl])byTpl[u.tpl]=u;
 const uses=[];let i=1;
 for(const id of Object.keys(CASES)){
  const a=(inp.cases||{})[id];if(!a||!a.on||a.off)continue;
  const u=norm(byTpl[id]?clone(byTpl[id]):mk(id));
  const k=CASES[id].vol,v=Number(a.vol);if(isFinite(v)&&v>0)u[k]=v;
  if(id==='media'){const base=byTpl[id]||TPL.media;u.finals=Math.max(1,Math.round((base.finals||TPL.media.finals)*(u.clips/(base.clips||TPL.media.clips))))}
  if(u.kind==='seats'){u.suite=inp.suite||'microsoft';u.pin=null}
  u.pin=null;
  if(DATA.some(d=>d[0]===a.data))u.data=a.data;
  if(isFinite(Number(a.start)))u.start=Math.min(12,Math.max(1,Math.round(Number(a.start))));
  u.name=CASES[id].n;u.id='u'+(i++);u._b=clone(u);applyPrio(u,a.prio);uses.push(u);
 }
 const vset=VSETS.find(s=>s.k===inp.vset);
 st.allow=vset?allowSet(vset.list):allowSet(VALL.filter(v=>(inp.vendors||[]).includes(v)));
 if(!VALL.some(v=>st.allow[v]))st.allow=allowSet([...BIG,'Microsoft']);
 Object.assign(st,{uses,cur:inp.cur==='USD'?'USD':'INR',fx:93,cont:clampN(inp.cont,15,0,100),grow:40,phase:inp.phase!==false,india:!!inp.india,head:1.5,sector:inp.sector||SECTOR_OF[size],suite:inp.suite||'none',speed:SPEED_X[inp.speed]?inp.speed:'typical',season:(n=>isFinite(n)&&n>=10&&n<=90&&n!==50?Math.round(n):0)(Number(inp.season)),maxV:[0,1,2].includes(Number(inp.maxV))?Number(inp.maxV):2});
 return st;
}
const clampN=(v,d,lo,hi)=>{const n=Number(v);return isFinite(n)?Math.min(hi,Math.max(lo,n)):d};

// ---------- totals, limits, flags, savings
function totals(al){
 const rows=S.uses.map(u=>{const r=choose(u,al),f=fac(u);return{u,r,b:r.pick.base*f,h:r.pick.high*f,run:r.pick.base*12,mo:Array.from({length:12},(_,i)=>r.pick.base*fm(u,i+1))}});
 const b=rows.reduce((s,x)=>s+x.b,0),h=rows.reduce((s,x)=>s+x.h,0),run=rows.reduce((s,x)=>s+x.run,0);
 const months=Array.from({length:12},(_,i)=>rows.reduce((s,x)=>s+x.mo[i],0));
 const seat=rows.filter(x=>x.u.kind==='seats').reduce((s,x)=>s+x.b,0);
 return{rows,b,h,run,months,seat,ask:b*(1+S.cont/100)}
}
const TYPES={text:[['Light users',.3,30],['Typical users',.8,50],['Heavy users',2.5,20]],code:[['Occasional developers',.3,30],['Daily developers',.8,50],['Heavy agent users',2.5,20]]};
const niceUp=v=>{const st=S.cur==='INR'?(v<1000?50:v<5000?100:v<20000?500:1000):(v<20?1:v<100?5:v<500?25:50);return Math.max(st,Math.ceil(v/st)*st)};
function capPlan(){
 return S.uses.filter(u=>u.kind==='seats').map(u=>{
  const p=choose(u).pick,metered=p.id==='cl-ent'||p.id.startsWith('api-'),n=Math.round(u.users*u.active/100);
  if(!metered)return{name:u.name,vendor:p.v,plan:p.label,metered,users:n,monthly:p.base};
  const base=seatUsage(p.v,u),kx=S.cur==='INR'?S.fx:1;
  const rows=(TYPES[u.prof]||TYPES.text).map(([name,m,share])=>{const exp=base*m,cap=niceUp(exp*kx*S.head)/kx;return{name,share,count:Math.round(n*share/100),exp,cap}});
  return{name:u.name,vendor:p.v,plan:p.label,metered,users:n,rows,exposure:rows.reduce((s,x)=>s+x.count*x.cap,0),budget:n*base}
 })
}
function flagsFor(u,pick){
 const F2=[],sec=S.sector,v=pick.v,s=sens(u);
 if(s)F2.push(['DPDP Act','Personal data: consent, a stated purpose, security safeguards and breach reporting. Most obligations apply from 14 May 2027.']);
 if(u.data==='regulated'&&sec==='bfsi')F2.push(['RBI guidance','Regulated financial records: follow your regulator\'s IT and outsourcing rules. RBI\'s FREE-AI report suggests a board-approved AI policy and an AI incident reporting process.']);
 if(u.data==='regulated'&&sec==='health')F2.push(['Health data','Health records: treat as sensitive, keep an audit trail of every access, and check sector rules before any vendor sees them.']);
 if(u.decide)F2.push(['Human oversight','Decisions about customers: keep a person in the loop for adverse outcomes, log the reasons, and test for bias before launch.']);
 if(s&&!S.india&&!['Sarvam','Microsoft'].includes(v)&&u.kind!=='media')F2.push(['Data location',`${v} may process this data outside India. Choose "Keep personal data in India" to price in-region processing, or confirm transfer terms in the contract.`]);
 return F2
}
function savings(T){
 const L=[];
 const TU=totals(S.allow),su=T.b-TU.b;
 if(su>1){const nv=R=>new Set(R.filter(x=>x.u.kind!=='media').map(x=>x.r.pick.v)).size,n=nv(TU.rows);L.push({amount:su,title:'Run more vendors',text:`Using the best of your accepted vendors for each use case would mean ${n} vendors to contract, review for security and support, instead of ${nv(T.rows)}. Weigh the saving against that extra work.`})}
 const TA=totals(ALLA),sv=TU.b-TA.b;
 if(sv>1&&!VALL.every(v=>S.allow[v])){const ch=TA.rows.filter((x,i)=>x.r.pick.v!==TU.rows[i].r.pick.v);L.push({amount:sv,title:'Accept more vendors',text:`Allowing all 11 vendors, with no limit on how many you run, would move ${ch.length} use case${ch.length===1?'':'s'} to ${[...new Set(ch.map(x=>x.r.pick.v))].join(' and ')}. Test quality and check where data is processed first.`})}
 const seats=T.rows.filter(x=>x.u.kind==='seats');const sb=seats.reduce((a,x)=>a+x.b,0);
 if(sb*.2>1)L.push({amount:sb*.2,title:'Right-size licences',text:`If one in five licensed users does not need a seat. Licences are ${T.b?Math.round(100*T.seat/T.b):0}% of the budget, so review actual use after 90 days and reclaim idle seats.`});
 let a=0;for(const x of T.rows.filter(x=>x.u.kind==='agent')){const u=x.u;const c=choose({...u,steps:Math.max(1,Math.round(u.steps*.75))}).pick;a+=(x.r.pick.base-c.base)*fac(u)}
 if(a>1)L.push({amount:a,title:'Shorten AI agent tasks',text:'By cutting each agent\'s steps per task by a quarter. Each step re-reads the work so far, so shorter tasks save more than their share.'});
 let bt=0;for(const x of T.rows.filter(x=>x.u.kind==='api'&&!x.u.batch&&['docs','calls'].includes(x.u.tpl))){const c=choose({...x.u,batch:true}).pick;bt+=(x.r.pick.base-c.base)*fac(x.u)}
 if(bt>1)L.push({amount:bt,title:'Run non-urgent work in batch',text:'Vendors charge about half for work that can wait a few hours, such as overnight document runs.'});
 return L.filter(x=>x.amount>=T.b*.005).sort((x,y)=>y.amount-x.amount)
}
function risks(T){
 const used=new Set(),vs=new Set();for(const x of T.rows){vs.add(x.r.pick.v);for(const id in S.rates)if((x.r.pick.label||'').includes(S.rates[id].n))used.add(id)}
 const has=id=>T.rows.some(x=>x.r.pick.id===id);
 const L=[];
 if(used.has('gm-flash'))L.push('Gemini 3.8 Flash is budgeted at its 2027 price; its introductory price ends on 31 December 2026.');
 if(has('cl-ent'))L.push('Claude Enterprise bills all usage on top of the seat, with no cap unless you set one. Set the spending limits below.');
 if(has('m365-cb'))L.push('Microsoft 365 Copilot Business is budgeted at $21 a user; its $18 promotion ends on 31 December 2026 and the plan is capped at 300 users.');
 if(T.rows.some(x=>x.r.pick.id==='ws-std'&&x.r.pick.base===0))L.push('Gemini in Google Workspace is budgeted at no extra cost because it comes with Business Standard and above; heavy users may reach its limits.');
 if(vs.has('Sarvam'))L.push('Sarvam launched its pricing in November 2026 with introductory rates; confirm prices and volume limits in writing.');
 if([...vs].some(v=>!BIG.includes(v)&&v!=='Microsoft'))L.push('Cheaper vendors are not equal in quality. Test them on your own work before moving anything to them.');
 const vsn=new Set(T.rows.filter(x=>x.u.kind!=='media').map(x=>x.r.pick.v));if(vsn.size===1)L.push(`Every use case runs on ${[...vsn][0]}. An outage or a price rise hits all of them at once, so keep a tested fallback for the most important ones.`);
 if(S.uses.some(u=>u.kind==='agent'))L.push('AI agents cost more as tasks get longer, because each step re-reads the work so far. Cap steps per task and watch the retry rate.');
 L.push(`Exchange rate: every 1% move in the rupee changes the rupee budget by about ${short(T.ask*0.01)}.`);
 return L
}

// ---------- the whole plan, for the page, the email and the stored record
export const PRICES_AS_OF='16 December 2026';
// where every price comes from: the vendors' own pricing pages, checked on PRICES_CHECKED
export const PRICES_CHECKED='2026-12-16';
export const SOURCES=[
 ['OpenAI','API models, voice and images','https://developers.openai.com/api/docs/pricing'],
 ['OpenAI','ChatGPT Business and Enterprise seats','https://help.openai.com/en/articles/8792828-chatgpt-business-overview'],
 ['Anthropic','Claude API models','https://platform.claude.com/docs/en/about-claude/pricing'],
 ['Anthropic','Claude Enterprise seats and usage billing','https://support.claude.com/en/articles/9797531'],
 ['Google','Gemini, Veo and image models on Vertex AI','https://cloud.google.com/vertex-ai/generative-ai/pricing'],
 ['Google','Gemini in Google Workspace, India','https://workspace.google.com/intl/en_in/lp/business/'],
 ['Microsoft','Microsoft 365 Copilot Business, India','https://www.microsoft.com/en-in/copilot/pricing/business'],
 ['Sarvam','Sarvam models, including DeepSeek hosted in India','https://docs.sarvam.ai/api/getting-started/pricing'],
 ['DeepSeek','DeepSeek API','https://api-docs.deepseek.com/quick_start/pricing'],
 ['Mistral','Mistral API','https://mistral.ai/pricing'],
 ['Amazon','Amazon Nova and open models on Bedrock','https://aws.amazon.com/bedrock/pricing/'],
 ['xAI','Grok API','https://docs.x.ai/docs/models'],
 ['Alibaba','Qwen on Model Studio','https://www.alibabacloud.com/help/model-studio/billing-for-model-studio']];
export function plan(inp){
 S=build(inp||{});S.use=null;S.use=vendorSet();
 const T=totals();
 const rows=[...T.rows].sort((a,b)=>b.b-a.b).map(x=>{
  const ok=x.r.ok.filter(o=>!o.diy).sort((a,b)=>a.base-b.base);
  const seen=new Set([x.r.pick.v+'|'+Math.round(x.r.pick.base)]);const alts=ok.filter(o=>{const k=o.v+'|'+Math.round(o.base);if(o===x.r.pick||seen.has(k))return false;seen.add(k);return true}).slice(0,2).map(o=>({vendor:o.v,label:o.label,run:o.base*12}));
  const unit=CASES[x.u.tpl].vol;
  const prios=prioOk(x.u)?Object.fromEntries(PRIOS.map(([k])=>{const v=applyPrio(clone(x.u._b),k),c=choose(v).pick;return[k,{year:c.base*fac(v),vendor:c.v,label:c.label}]})):null;
  return{id:x.u.tpl,name:x.u.name,prio:x.u.prio,prios,kind:x.u.kind,vendor:x.r.pick.v,label:x.r.pick.label,note:x.r.pick.note||'',none:x.r.none,year:x.b,high:x.h,run:x.run,
   vol:x.u[unit],volLabel:CASES[x.u.tpl].vl,start:x.u.start,data:x.u.data,per:x.r.pick.per,perUnit:x.u.unit,human:x.u.kind==='agent'?x.u.human:null,alts,flags:flagsFor(x.u,x.r.pick)}});
 return{input:inp,size:S.size,sector:S.sector,cur:S.cur,fx:S.fx,cont:S.cont,grow:S.grow,phase:S.phase,india:S.india,
  allowed:VALL.filter(v=>S.allow[v]),speed:S.speed,season:S.season,seasonal:S.uses.filter(u=>SEASONAL.includes(u.tpl)).map(u=>u.name),maxV:S.maxV,vendors:[...new Set(T.rows.filter(x=>x.u.kind!=='media').map(x=>x.r.pick.v))],suiteVendor:SUITE_V[S.suite]||null,ask:T.ask,year:T.b,high:T.h,run:T.run,months:T.months,seatShare:T.b?T.seat/T.b:0,
  allVendorsYear:totals(ALLA).b,rows,savings:savings(T),limits:capPlan(),risks:risks(T)};
}
// money formatting in the plan's currency
export function fmt(p){S={...S,cur:p.cur,fx:p.fx};return{money,money2,short}}
export const RATE_ROWS=()=>Object.entries(RATES0).map(([id,m])=>({id,...m}));
