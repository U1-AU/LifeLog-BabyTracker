import {kinds,localDay,dayDiff,sleepFeedOptions,sleepHealthOptions} from '../src/domain.js';
import {nutrients} from '../src/feeding.js';
export function fail(status,msg){throw Object.assign(Error(msg),{status});}
export function fields(obj,allowed){if(!obj||typeof obj!=='object'||Array.isArray(obj)||Object.keys(obj).some(k=>!allowed.includes(k)))fail(400,'Unexpected fields.');}
export function str(s,max=140,min=1){if(typeof s!=='string'||s.trim().length<min||s.length>max||/[\u0000-\u001f]/.test(s)||/data:|base64,|[a-zA-Z0-9+/=]{64}/i.test(s))fail(400,'Enter plain text within the field limit.');return s.trim();}
export function choice(v,opts){if(!opts.includes(v))fail(400,'Choose a supported option.');return v;}
export function date(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)fail(400,'Enter a valid date.');return v;}
export function instant(v){if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString()!==v)fail(400,'Enter a valid time.');return v;}
export function profileDate(v,kind){date(v);const delta=dayDiff(v,localDay());if(delta< -45000||delta>(kind==='born'?0:280))fail(400,'Date outside the supported range.');return v;}
export function entry(b,p,by){
 fields(b,['profile','type','value','detail','at','formula','bottle','sleepKind','startedAt','wakes','feedBefore','sleepHealth','side','reaction']);
 const type=choice(b.type,Object.keys(kinds)),at=instant(b.at);
 if(Date.parse(at)>Date.now()+60000||dayDiff(p.date,localDay(at))>(p.kind==='born'?300:294))fail(400,'Use a date within this life record, up to today.');
 const spec=kinds[type];if(spec.unit){if(!Number.isFinite(b.value)||b.value<=0||b.value>spec.max)fail(400,'Enter a positive measurement within the field limit.');}else if(b.value!=null)fail(400,'Unexpected measurement.');
 const row = {type,at,by,profile:p.id,value:b.value??null,detail:str(b.detail,180,spec.unit?0:1)};
 if (b.sleepKind !== undefined) {
   if (type!=='sleep')fail(400,'Sleep sessions use nap or night labels.');
   row.sleepKind=choice(b.sleepKind,['nap','night']);
 }
 if (b.startedAt !== undefined) {
   if (type!=='sleep')fail(400,'Start time applies to sleep sessions.');
   const start=instant(b.startedAt);
   if (Date.parse(start)>Date.parse(at))fail(400,'Sleep start time must be before end time.');
   row.startedAt=start;
 }
 if (b.wakes !== undefined) {
   if (type!=='sleep'||!Number.isInteger(b.wakes)||b.wakes<0||b.wakes>20)fail(400,'Enter night wakes between 0 and 20.');
   row.wakes=b.wakes;
 }
 if (b.feedBefore !== undefined) {
   if (type!=='sleep')fail(400,'Feed-before-sleep applies to sleep entries.');
   row.feedBefore=choice(b.feedBefore,Object.keys(sleepFeedOptions));
 }
 if (b.sleepHealth !== undefined) {
   if (type!=='sleep')fail(400,'Wellness & sickness checks apply to sleep entries.');
   row.sleepHealth=choice(b.sleepHealth,Object.keys(sleepHealthOptions));
 }
 if (b.side !== undefined) {
   if (type!=='breastfeed'&&type!=='pump')fail(400,'Side applies to breastfeeding or pumping entries.');
   row.side=choice(b.side,['left','right','both']);
 }
 if (b.reaction !== undefined) {
   if (type!=='solids')fail(400,'Reaction tracking applies to solid food entries.');
   row.reaction=choice(b.reaction,['none','mild','watch']);
 }
 if (b.formula !== undefined) {
   if (type !== 'feed') fail(400, 'Formula data belongs to feeding entries.');
   fields(b.formula, ['label','per100']);
   fields(b.formula.per100, nutrients.map(([key]) => key));
   for (const [key, label, , max] of nutrients) {
     const amount = b.formula.per100[key];
     if (!Number.isFinite(amount) || amount < 0 || amount > max ||
         (key === 'energy' && amount === 0)) fail(400, 'Check the prepared formula value for '+label+'.');
   }
   row.formula = {label:str(b.formula.label,80),per100:b.formula.per100};
 }
 if (b.bottle !== undefined) {
   if (type !== 'feed') fail(400, 'Bottle details belong to feeding entries.');
   fields(b.bottle,['label','scoops']);
   const {scoops}=b.bottle;
   if (scoops!==null&&(!Number.isFinite(scoops)||scoops<0||scoops>100)) fail(400,'Enter a valid recorded scoop count.');
   row.bottle = {label:str(b.bottle.label,80,0),scoops};
 }
 return row;
}
