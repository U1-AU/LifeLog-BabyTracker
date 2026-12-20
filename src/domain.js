export const DAY = 86400000;
export const ZONE = 'Australia/Melbourne';
const fmtDay = new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
export function localDay(at = Date.now()){ const p = Object.fromEntries(fmtDay.formatToParts(new Date(at)).map(v=>[v.type,v.value])); return p.year+'-'+p.month+'-'+p.day; }
export const dayDiff = (a,b) => Math.round((Date.parse(a)-Date.parse(b))/DAY);
export const shiftDay = (day,n)=>new Date(Date.parse(day)+n*DAY).toISOString().slice(0,10);
const fmtFull = new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
export function melbourneMidnightMs(day){
  const [y,m,d]=day.split('-').map(Number);
  let guess=Date.UTC(y,m-1,d,0,0,0)-11*3600000;
  for(let i=0;i<3;i++){
    const p=Object.fromEntries(fmtFull.formatToParts(new Date(guess)).map(v=>[v.type,v.value]));
    const actualUtc=Date.UTC(Number(p.year),Number(p.month)-1,Number(p.day),Number(p.hour),Number(p.minute),Number(p.second));
    const targetUtc=Date.UTC(y,m-1,d,0,0,0);
    const diff=targetUtc-actualUtc;
    if(diff===0)break;
    guess+=diff;
  }
  return guess;
}
export function sleepOverlapOnDay(row,day){
  if(row?.type!=='sleep'||!Number.isFinite(row.value)||row.value<=0)return 0;
  const endMs=Date.parse(row.at);
  const startMs=row.startedAt?Date.parse(row.startedAt):endMs-row.value*60000;
  if(!Number.isFinite(startMs)||!Number.isFinite(endMs)||endMs<=startMs)return 0;
  const dayStart=melbourneMidnightMs(day),dayEnd=melbourneMidnightMs(shiftDay(day,1));
  return Math.max(0,Math.min(endMs,dayEnd)-Math.max(startMs,dayStart));
}
export function sleepMinutesOnDay(row,day){
  return Math.round(sleepOverlapOnDay(row,day)/60000);
}
export function profileInfo(p, today = localDay()){
  if (p.kind==='pregnancy'){const days=280-dayDiff(p.date,today);const week=Math.max(1,Math.floor(days/7));return {stage:'Pregnancy',age:week+' weeks pregnant',week,days};}
  const days=dayDiff(today,p.date);const [y,m,d]=today.split('-').map(Number), [by,bm,bd]=p.date.split('-').map(Number);
  const months=Math.max(0,(y-by)*12+m-bm-(d<bd?1:0));const years=Math.floor(months/12);
  const stage=months<1?'Newborn':months<12?'Baby':years<4?'Toddler':years<13?'Child':years<18?'Teen':'Adult';
  const [n,u]=months<1?(days>=7&&days%7===0?[days/7,'week']:[days,'day']):months<24?[months,'month']:[years,'year'];
  return {days,months,years,age:n+' '+u+(n===1?'':'s')+' old',stage};
}
export const kinds={
 feed:{label:'Feeding',title:'Bottle feed',unit:'mL',field:'Volume',max:5000},
 breastfeed:{label:'Breastfeeding',title:'Breastfeed',unit:'min',field:'Duration',max:720},
 sleep:{label:'Sleep',title:'Sleep',unit:'min',field:'Duration',max:1440},
 nappy:{label:'Nappy',title:'Nappy change'},symptom:{label:'Symptom',title:'Symptom'},
 medication:{label:'Medication',title:'Medication'},vaccine:{label:'Vaccination',title:'Vaccination'},
 appointment:{label:'Appointment',title:'Care appointment'},
 pump:{label:'Pumping',title:'Pumping session',unit:'mL',field:'Volume expressed',max:5000},
 solids:{label:'Solids',title:'Solid food'},
 activity:{label:'Activity',title:'Activity'},
 milestone:{label:'Milestone',title:'Milestone'},note:{label:'Note',title:'Care note'},
 weight:{label:'Weight',title:'Weight measurement',unit:'kg',field:'Weight',max:500},
 height:{label:'Height',title:'Height measurement',unit:'cm',field:'Height',max:300},
 kick:{label:'Movement',title:'Movement session',unit:'movements',field:'Movements recorded',max:10000},
 contraction:{label:'Contraction',title:'Contraction',unit:'sec',field:'Duration',max:7200}};
export function deviceTime(time=Date.now()) {
  const d=new Date(time);
  return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
export function entryTimestamp(rawValue,baselineDeviceTime,existingIso=null){
  if(existingIso&&rawValue===deviceTime(Date.parse(existingIso)))return existingIso;
  if(baselineDeviceTime&&rawValue===baselineDeviceTime)return new Date().toISOString();
  return new Date(rawValue).toISOString();
}
export function duration(min){let h=Math.floor(min/60),m=Math.round(min%60);return [h?h+'h':'',m?m+'m':''].filter(Boolean).join(' ')||'0m';}
export const stamp=(at,opts)=>new Intl.DateTimeFormat('en-AU',{timeZone:ZONE,...opts}).format(new Date(at));
export const clock=at=>stamp(at,{hour:'numeric',minute:'2-digit'});
export const dateLabel=at=>stamp(at,{day:'numeric',month:'short',year:'numeric'});
export const recent=(entries)=>[...entries].sort((a,b)=>b.at.localeCompare(a.at));
export const nextDue=(rem,now)=>{let t=Date.parse(rem.due);const period={daily:DAY,weekly:7*DAY}[rem.repeat];if(period)t+=Math.max(1,Math.floor((now-t)/period)+1)*period;return new Date(t).toISOString();};
export const guides={pregnancy:'https://www.pregnancybirthbaby.org.au/pregnancy/pregnancy-stages/pregnancy-week-by-week',health:'https://www.healthdirect.gov.au/how-healthdirect-can-help-you',vaccine:'https://www.health.gov.au/topics/immunisation/when-to-get-vaccinated/national-immunisation-program-schedule',parent:'https://raisingchildren.net.au/'};
export const sleepFeedOptions={none:'No feed before sleep',breastfeed:'Breastfed before sleep',formula:'Formula bottle',expressed:'Expressed milk bottle',solids:'Solids / meal',mixed:'Mixed feed'};
export const sleepHealthOptions={none:'Settled · no sickness',spitup:'Mild spit-up / posset',vomit:'Vomiting noted',fever:'Fever / feels warm',congestion:'Congestion / sniffles',unsettled:'Unsettled / unwell'};
export function sleepSummaryParts(row){
  return [
    row?.feedBefore&&row.feedBefore!=='none'?sleepFeedOptions[row.feedBefore]:'',
    row?.sleepHealth&&row.sleepHealth!=='none'?sleepHealthOptions[row.sleepHealth]:'',
    row?.wakes>0?row.wakes+' wakes':'',
    row?.detail,
  ].filter(Boolean);
}

