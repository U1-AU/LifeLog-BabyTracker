import {guides,kinds,localDay,profileInfo,shiftDay,clock,dateLabel,duration,recent} from './domain.js';
import {measure,nutritionSummary} from './feeding.js';
// A small multinomial naïve Bayes classifier trained solely on fixed synthetic phrases.
// The browser scores a question transiently. User text never updates the classifier.
const corpus={
 anxiety:['I feel anxious overwhelmed worried exhausted scared stressed lonely','help me cope with parenting anxiety panic worry','I need emotional support as a parent'],
 logs:['summarise our day show daily summary recent activity records today','how many feeds sleeps and nappies did I log','tell me what is in my logbook'],
 visit:['prepare questions for a doctor visit appointment GP paediatrician','what to bring for my appointment health report','prepare for my next care visit'],
 vaccines:['vaccination immunisation vaccines schedule immunize when immunisations due'],
 pregnancy:['pregnancy pregnant trimester fetal week development antenatal baby bump'],
 growth:['weight height growth measurement length chart growing tracking'],
 symptoms:['fever vomiting pain rash symptom temperature breathing sick unwell cough illness medication medicine dosage dose treatment'],
 sleep:['sleep naps bedtime settle settling routine tired night waking'],
 feed:['feed fed feeding bottle breast milk breastfeeding feeds formula volumes'],
};
const words=s=>s.toLowerCase().match(/[a-z]+/g)||[];
const vocab=new Set(),counts={};for(const [k,docs] of Object.entries(corpus)){const c=new Map();let total=0;for(const w of words(docs.join(' '))){c.set(w,(c.get(w)||0)+1);vocab.add(w);total++;}counts[k]={c,total};}
export function classify(q){const tokens=words(q).filter(w=>vocab.has(w)&&!['a','the','i','my','me','in','is','as','what','to','for','how','did','of','our','and','when'].includes(w));if(!tokens.length)return 'other';return Object.keys(counts).sort((a,b)=>score(b)-score(a))[0];function score(k){const {c,total}=counts[k];return tokens.reduce((s,t)=>s+Math.log(((c.get(t)||0)+1)/(total+vocab.size)),0);}}
const formulaGuide='https://www.pregnancybirthbaby.org.au/babies/feeding-and-nutrition/feeding-your-baby-with-formula';
const weightGuide='https://www.pregnancybirthbaby.org.au/babies/growth-and-development/how-your-baby-gains-weight';
const panda='https://www.panda.org.au/articles/pandas-national-perinatal-mental-health-helpline';
const babySleep='https://raisingchildren.net.au/babies/sleep';
const emergency='https://www.healthdirect.gov.au/healthcare-and-services/emergency-and-urgent-care/calling-triple-zero';
const sourceNames={
 [weightGuide]:'Pregnancy, Birth and Baby · How babies gain weight',
 [formulaGuide]:'Pregnancy, Birth and Baby · Formula feeding',
 [panda]:'PANDA · National Perinatal Mental Health Helpline',
 [babySleep]:'Raising Children Network · Baby sleep',
 [emergency]:'healthdirect · Calling Triple Zero',
 [guides.health]:'healthdirect · How healthdirect can help',
 [guides.vaccine]:'Australian Department of Health · National Immunisation Program',
 [guides.pregnancy]:'Pregnancy, Birth and Baby · Week-by-week guide',
};

function answerFromLog(q,p,entries,reminders){
 const today=localDay();
 const period=/\b(?:last|past)\s+([1-9]\d?)\s+days?\b/i.exec(q);
 const yesterday=/\byesterday\b/i.test(q);
 const days=period?Number(period[1]):/\b(?:this week|past week|last week)\b/i.test(q)?7:1;
 const end=yesterday?shiftDay(today,-1):today;
 const start=shiftDay(end,1-days);
 const range=yesterday?'yesterday':days===1?'today':'in the last '+days+' days, including today';
 const rows=entries.filter(row=>localDay(row.at)>=start&&localDay(row.at)<=end);
 const requested=[
   ['feed',/\b(?:feed(?:s|ing)?|bottles?|milk|formula)\b/i],['sleep',/\b(?:sleep|slept|naps?)\b/i],
   ['nappy',/\b(?:napp(?:y|ies)|diapers?)\b/i],['weight',/\b(?:weight|weigh|weighed)\b/i],
   ['height',/\b(?:height|length)\b/i],['vaccine',/\b(?:vaccin\w*|immunis\w*)\b/i],
   ['breastfeed',/\b(?:nurs\w*|breastfeed\w*)\b/i],['pump',/\b(?:pump\w*|expressed)\b/i],['solids',/\bsolids?\b/i],
 ].filter(([,pattern])=>pattern.test(q)).map(([kind])=>kind);
 const last=/\b(?:last|latest|most recent)\s+(?!(?:\d+\s+days?|week)\b)/i.test(q);
 if(last&&requested.length===1){
   const kind=requested[0];
   const row=recent(entries).find(e=>e.type===kind);
   if(!row)return {text:'There is no '+kinds[kind].label.toLowerCase()+' entry recorded for '+p.name+'.',basis:'Selected child’s log'};
   const value=row.value==null?'':(kind==='sleep'?duration(row.value):row.value+' '+kinds[kind].unit)+' · ';
   return {text:'Latest '+kinds[kind].label.toLowerCase()+' entry for '+p.name+' was '+value+dateLabel(row.at)+' at '+clock(row.at)+'.',basis:'Selected child’s log',recordIds:[row.id].filter(Boolean)};
 }
 if(/\b(?:next|upcoming)\b/i.test(q)&&/\b(?:reminder|appointment|visit|vaccin\w*)\b/i.test(q)){
   const r=reminders.find(item=>!item.done&&Date.parse(item.due)>=Date.now()&&(!/\b(?:appointment|visit)\b/i.test(q)||item.category==='Appointment')&&(!/\bvaccin/i.test(q)||item.category==='Vaccination'));
   return {text:r?'Next matching reminder is '+r.title+' on '+dateLabel(r.due)+' at '+clock(r.due)+'.':'There is no matching upcoming reminder in LifeLog.',basis:'Selected child’s care planner',reminderId:r?.id};
 }
 const selected=requested.length?requested:['feed','sleep','nappy'];
 const details=selected.map(kind=>{
   const matches=rows.filter(e=>e.type===kind);
   const total=matches.reduce((sum,e)=>sum+(e.value||0),0);
   if(kind==='feed'||kind==='pump')return kinds[kind].label+' · '+matches.length+' entries, '+measure(total)+' mL recorded';
   if(kind==='breastfeed')return 'Breastfeeding · '+matches.length+' sessions, '+duration(total)+' recorded';
   if(kind==='sleep')return 'Sleep · '+matches.length+' entries, '+duration(total)+' recorded';
   return kinds[kind].label+' · '+matches.length+' entries';
 });
 const nutr=nutritionSummary(rows);
 if(/\b(?:nutrition|energy|protein|carbohydrate|fat)\b/i.test(q)) details.push(
   nutr.covered?'Formula labels cover '+measure(nutr.covered)+' mL. Estimated energy '+measure(nutr.totals.energy)+' kJ, protein '+measure(nutr.totals.protein)+' g, fat '+measure(nutr.totals.fat)+' g and carbohydrate '+measure(nutr.totals.carbs)+' g.':'No prepared-formula nutrition was recorded for this period.');
 const nutritionQuestion=/\b(?:nutrition|energy|protein|carbohydrate|fat)\b/i.test(q);
 const relevant=recent(rows.filter(row=>selected.includes(row.type)||(nutritionQuestion&&row.type==='feed')));
 return {text:p.name+' has '+rows.length+' entries '+range+'. '+details.join('. ')+'. These totals reflect the entries saved in LifeLog.',basis:'Selected child’s records · Melbourne dates',recordIds:relevant.slice(0,4).map(row=>row.id).filter(Boolean),matchedRecords:relevant.length};
}

export function answer(q,p,entries,reminders=[]){
 const urgent=/can.?t breathe|cannot breathe|not breathing|turning blue|unresponsive|unconscious|seizure|suicid|kill myself|hurt (?:myself|my baby)/i.test(q);
 const info=profileInfo(p);
 entries=entries.filter(row=>!row.archived);
 if(urgent)return {text:'If someone may be in immediate danger, call Triple Zero (000) now. Ask someone nearby to stay with you while you get help.',url:emergency,sourceName:sourceNames[emergency]};
 if(/\b(?:what can you do|how do i use lifelog|help using lifelog)\b/i.test(q))return {
   text:'Ask for the latest weight, today’s feed total, the next appointment, a visit brief or an Australian parenting resource.',
   basis:'LifeLog help',
 };
 if(/\b(?:how old|life stage)\b/i.test(q))return {text:p.name+' is '+info.age+' · '+info.stage+'.',basis:'Selected profile date'};
 if(/\b(?:weight gain|weight target|target weight|required weight|gaining weight|gain weight|los(?:e|ing) weight)\b/i.test(q))return {
   text:'If you are concerned about growth or feeding, speak with your child and family health nurse or doctor. In Feeding Lab you can compare the latest measured weight with a target your clinician already gave you.',
   basis:'Australian guidance',url:weightGuide,sourceName:sourceNames[weightGuide],
 };
 const topic=classify(q);
 const healthDecision=/\b(?:should|safe|normal|dangerous|enough|diagnos\w*|dosage|dose|sick|fever)\b/i.test(q);
 const recorded=/\b(?:log(?:s|ged|book)?|record(?:s|ed)?|summary|summarise|summarize|how many|how much did|when (?:was|did)|next (?:appointment|reminder|vaccination)|latest|last (?:feed|bottle|nap|sleep|weight|height|nappy|diaper))\b/i.test(q);
 if(!healthDecision&&(topic==='logs'||recorded))return answerFromLog(q,p,entries,reminders);
 const replies={anxiety:['That sounds like a lot to carry. If it feels manageable, pause and name one thing you need help with today. A trusted person could take one task while you talk with your GP or child and family health nurse. For support in pregnancy or after birth, PANDA can help on 1300 726 306.',panda],
 visit:['For '+p.name+'’s next appointment, use the Visit brief in Health reports to pick recent observations, include measured growth and write the questions you want to ask.',null],
 vaccines:['Your vaccination log can hold dates and names from your immunisation provider. The Australian National Immunisation Program and your state or territory schedule cover eligibility and timing. Ask your provider which dates apply to your family.',guides.vaccine],
 pregnancy:['The pregnancy studio follows the estimated due date and lets you explore individual weeks. Pregnancy, Birth and Baby has an Australian week-by-week guide for questions to discuss with your maternity team.',guides.pregnancy],
 growth:['Open Growth & profile to compare dated measurements for '+p.name+'. A clinician can interpret the pattern in context. Age alone cannot predict an individual child’s weight or height.',guides.health],
 symptoms:['For a symptom, medicine or dose question, contact your clinician or pharmacist. In Australia, a healthdirect nurse is available on 1800 022 222. For a life-threatening emergency call 000. You can record what happened and when for that conversation.',guides.health],
 sleep:['You can log sleep duration and observations to discuss patterns at your next visit. For personalised settling or sleep advice, contact your child and family health nurse.',babySleep],
 feed:['For formula preparation, follow the instructions on the tin for that exact product. Your child and family health nurse can discuss feeding questions for the '+info.stage.toLowerCase()+' stage. LifeLog can total recorded feeds and show how much has a confirmed nutrition label.',formulaGuide],
 other:['I couldn’t match that question to a care record or a topic I can cover. Try asking about a specific date, feed, measurement, sleep log or care visit. For individual health advice call healthdirect on 1800 022 222.',guides.health]};
 const safeTopic=healthDecision&&/\b(?:feed\w*|formula|bottle)\b/i.test(q)&&! /\b(?:fever|sick|dose|dosage|symptom|medicine|medication)\b/i.test(q)?'feed':topic;
 const [text,url]=replies[safeTopic]??replies.other;return {text,url,sourceName:sourceNames[url],basis:'General guidance'};
}
