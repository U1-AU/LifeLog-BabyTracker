import http from 'node:http';
import {readJson,replyJson,requestUrl,securityHeaders,serveAsset,sessionToken,setSessionCookie} from './http.js';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openStore,digest} from './store.js';
import {recordAudit} from './audit.js';
import {RESTORE_BODY_LIMIT,readBackup} from './backup.js';
import {fields,str,choice,instant,fail} from './validation.js';
import {kinds,localDay,recent,sleepFeedOptions,sleepHealthOptions} from '../src/domain.js';
import {retailProducts} from '../src/retail.js';
import {livePrices,searchLiveAustralianStores} from './prices.js';
import {avatars} from '../src/avatars.js';
import {fetchCityWeather} from './weather.js';
import {writeCareRecord} from './careRecords.js';
import {assistantIdea,assistantIdeasModel} from './assistantIdeas.js';
import {configuredPush,createReminderPush} from './reminderPush.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export function createApp(dir,transport,{camera=false,demoLimit=20,keyPath,pushConfig=configuredPush(process.env,{dir,origin:transport?.origin})}={}){
 const localIdeas=assistantIdeasModel(process.env);
 const store=openStore(dir,{keyPath}),rate=new Map(),push=createReminderPush(store,pushConfig);
 function limited(key,max){const now=Date.now();if(!rate.has(key)||rate.get(key).until<now)rate.set(key,{count:0,until:now+60000});if(++rate.get(key).count>max)fail(429,'Please try again in a minute.');}
 const serve=transport?.create||http.createServer;
 const server=serve(async(req,res)=>{
 const out=(body,status)=>replyJson(res,body,status);
 securityHeaders(res,camera);
 try{
 const url=requestUrl(req,transport);
 const path=url.pathname;
 if(!path.startsWith('/api/'))return serveAsset(req,res,path);
 const token=sessionToken(req);
 const sessionCookie=value=>setSessionCookie(res,value,Boolean(transport));
 const isRestore=req.method==='POST'&&path==='/api/backup/restore';
 const restoringMember=isRestore?store.auth(token):null;
 if(isRestore){
   if(!restoringMember)fail(401,'Your workspace is locked.');
   if(restoringMember.role!=='owner')fail(403,'Owner access required.');
   if(req.headers['x-csrf-token']!==restoringMember.csrf)fail(403,'Request verification failed.');
 }
 const b=req.method==='POST'?await readJson(req,url.origin,isRestore?RESTORE_BODY_LIMIT:4096):{};
 if(req.method==='POST'&&path==='/api/demo'){fields(b,[]);if(transport)fail(403,'Use your caregiver access key.');if(!store.auth(token)){limited('demo',demoLimit);sessionCookie(store.demo());}return out({ok:true});}
 if(req.method==='POST'&&path==='/api/login'){fields(b,['code']);limited('login',10);const member=store.db.prepare('SELECT id,family FROM member WHERE credential=?').get(digest(str(b.code,60)));if(!member)fail(401,'Invalid access key.');
   sessionCookie(store.mutate(member.family,s=>{
     recordAudit(s,store.members(member.family).find(person=>person.id===member.id).name,'SIGNED_IN','Signed in with an access key');
     return store.start(member.id);
   }));
   return out({ok:true});}
 const m=store.auth(token);if(!m)fail(401,'Your workspace is locked.');
 const members=()=>store.members(m.family);
 const allowedSet=Array.isArray(m.allowedProfiles)?new Set(m.allowedProfiles):null;
 const canAccessProfile=id=>!allowedSet||allowedSet.has(id);
 if(req.method==='GET'&&path==='/api/state'){
   const {handoffSeen,audit,...family}=store.data(m.family);
   const roster=members().map(person=>person.allowedProfiles?{...person,allowedProfiles:person.allowedProfiles.filter(canAccessProfile)}:person);
   const active=new Set(roster.map(person=>person.id));
   const profiles=family.profiles.filter(p=>canAccessProfile(p.id));
   const entries=family.entries.filter(e=>canAccessProfile(e.profile));
   const reminders=family.reminders.filter(r=>canAccessProfile(r.profile)).map(item=>{
     const assignedRemoved=item.assigneeId&&!active.has(item.assigneeId);
     const claimantRemoved=item.claimedBy&&!active.has(item.claimedBy);
     if(!assignedRemoved&&!claimantRemoved)return item;
     return {...item,...(assignedRemoved?{assigneeId:null,assignee:'Shared'}:{}),...(claimantRemoved?{claimedBy:null}:{})};
   });
   const sleepTimers=Object.fromEntries(Object.entries(family.sleepTimers||{}).filter(([pid])=>canAccessProfile(pid)));
   const feedTimers=Object.fromEntries(Object.entries(family.feedTimers||{}).filter(([pid])=>canAccessProfile(pid)));
   const doctors=(family.doctors||[]).filter(d=>canAccessProfile(d.profile));
   const seen={};
   for(const [pid,val] of Object.entries(handoffSeen?.[m.id]||{}))if(canAccessProfile(pid))seen[pid]=val;
   return out({memberAvatars:family.memberAvatars||{},profiles,entries,reminders,sleepTimers,feedTimers,doctors,handoffSeen:seen,serverAt:new Date().toISOString(),members:roster,me:{id:m.id,name:m.name,role:m.role,allowedProfiles:m.allowedProfiles,...(m.role==='owner'?{keyIssued:store.keyIssued({...family,audit})}:{})},csrf:m.csrf,features:{camera,localIdeas:Boolean(localIdeas)}});
 }
 if(req.method==='GET'&&path==='/api/entries'){
   const pid=url.searchParams.get('profile');
   if(!pid)fail(400,'Profile required.');
   const family=store.data(m.family);
   if(!family.profiles.some(p=>p.id===pid))fail(404,'Profile unavailable.');
   if(!canAccessProfile(pid))fail(403,'You do not have access to this profile.');
   const type=url.searchParams.get('type')||'all';
   const q=(url.searchParams.get('q')||'').trim().toLowerCase();
   const day=url.searchParams.get('day')||'';
   const showArchived=url.searchParams.get('archived')==='1';
   const offset=Math.max(0,Number(url.searchParams.get('offset')||0)|0);
   const limit=Math.min(100,Math.max(1,Number(url.searchParams.get('limit')||40)|0));
   const rows=recent(family.entries.filter(row=>{
     if(row.profile!==pid||Boolean(row.archived)!==showArchived)return false;
     if(type!=='all'&&row.type!==type)return false;
     if(day&&localDay(row.at)!==day)return false;
     if(q){
       const text=[kinds[row.type]?.label,row.detail,row.by,row.bottle?.label,row.feedBefore&&sleepFeedOptions[row.feedBefore],row.sleepHealth&&sleepHealthOptions[row.sleepHealth]].join(' ').toLowerCase();
       if(!text.includes(q))return false;
     }
     return true;
   }));
   return out({entries:rows.slice(offset,offset+limit),total:rows.length,offset,limit,hasMore:offset+limit<rows.length});
 }
 if(req.method==='GET'&&path==='/api/push')return out(push.getStatus(token));
 if(req.method==='GET'&&path==='/api/audit'){
   if(m.role!=='owner')fail(403,'Owner access required.');
   const {audit=[]}=store.data(m.family);
   return out({events:[...audit].reverse()});
 }
 if(req.method==='GET'&&path==='/api/weather'){
   limited('weather',20);
   const city=(url.searchParams.get('city')||'Melbourne').trim();
   return out(await fetchCityWeather(city));
 }
 if(req.method!=='POST')fail(405,'Method unavailable.');
 if(req.headers['x-csrf-token']!==m.csrf)fail(403,'Request verification failed.');
 if(path==='/api/assistant/ideas'){
   fields(b,['topic']);
   limited('assistant-ideas',3);
   return out({answer:await assistantIdea(localIdeas,b.topic)});
 }
 if(path==='/api/push'){
   limited('push:'+m.id,15);
   push.save(token,b);
   return out({ok:true});
 }
 if(path==='/api/push/disable'){
   fields(b,[]);
   push.remove(token);
   return out({ok:true});
 }
 if(path==='/api/push/quiet'){
   push.updateQuiet(token,b);
   return out({ok:true});
 }
 if(path==='/api/push/test'){
   fields(b,['receipt','background']);
   limited('push-test:'+m.id,3);
   return out(await push.test(token,b.receipt,b.background));
 }
 if(path==='/api/prices'){
   fields(b,['product']);
   const product=retailProducts.find(item=>item.id===b.product);
   if(!product)fail(404,'Product unavailable.');
   limited('retail-prices',12);
   return out({rows:await livePrices(product)});
 }
 if(path==='/api/retail-search'){
   fields(b,['query']);
   const q=str(b.query,60,2);
   limited('retail-search',20);
   return out({results:await searchLiveAustralianStores(q)});
 }
 if(path==='/api/avatar'){
   fields(b,['avatar','profile']);
   const id=choice(b.avatar,avatars.map(a=>a.id));
   store.mutate(m.family, family=>{
     if(b.profile===undefined) {
       family.memberAvatars ??= {};
       family.memberAvatars[m.id]=id;
       return;
     }
     if(m.role!=='owner')fail(403,'Owner access required.');
     const profile=family.profiles.find(p=>p.id===b.profile);
     if(!profile)fail(404,'Profile unavailable.');
     profile.avatar=id;
   });
   return out({ok:true});
 }
 if(path==='/api/logout'){fields(b,[]);store.db.prepare('DELETE FROM session WHERE token=?').run(digest(token));sessionCookie('');return out({ok:true});}
 if(path==='/api/member'||path==='/api/revoke'||path==='/api/key'){
 if(m.role!=='owner')fail(403,'Owner access required.');
 if(path==='/api/key'){
   fields(b,[]);
   const {code,token:renewed}=store.rotateOwnerKey(m);
   sessionCookie(renewed);
   return out({code});
 }
 if(path==='/api/revoke'){fields(b,['id']);const target=members().find(a=>a.id===b.id&&a.role!=='owner');if(!target)fail(404,'Member unavailable.');store.mutate(m.family,s=>{store.db.prepare('DELETE FROM member WHERE id=? AND family=?').run(target.id,m.family);recordAudit(s,m.name,'MEMBER_REVOKED','Revoked caregiver '+target.name);});return out({ok:true});}
 fields(b,['name','role','allowedProfiles']);if(members().length>=12)fail(400,'Care team limit reached.');
 let scoped=null;
 if(b.allowedProfiles!==undefined&&b.allowedProfiles!==null){
   if(!Array.isArray(b.allowedProfiles)||!b.allowedProfiles.length)fail(400,'Select at least one profile or allow all profiles.');
   const familyIds=new Set(store.data(m.family).profiles.map(p=>p.id));
   if(b.allowedProfiles.some(id=>typeof id!=='string'||!familyIds.has(id)))fail(400,'Choose valid household profiles.');
   scoped=[...new Set(b.allowedProfiles)];
 }
 const role=choice(b.role,['editor','viewer']),name=str(b.name,48);
 return out(store.mutate(m.family,s=>{
   recordAudit(s,m.name,'MEMBER_ADDED','Invited '+role+' '+name);
   return store.addMember(m.family,role,name,scoped);
 }));
 }
 if(path==='/api/backup/export'){
   if(m.role!=='owner')fail(403,'Owner access required.');
   fields(b,['passphrase']);
   const pass=str(b.passphrase,120,10);
   const backup=store.exportEncryptedBackup(m.family,pass);
   store.mutate(m.family,s=>recordAudit(s,m.name,'BACKUP_EXPORTED','Exported passphrase-encrypted family backup'));
   return out({backup});
 }
 if(path==='/api/backup/restore'){
   if(m.role!=='owner')fail(403,'Owner access required.');
   fields(b,['passphrase','backup']);
   const pass=str(b.passphrase,120,10);
   let restored;
   try{restored=readBackup(pass,b.backup);}
   catch{fail(400,'Backup verification failed. Check the passphrase, file and record structure.');}
   store.restoreBackup(m.family,restored,m.name);
   return out({ok:true});
 }
 if(path==='/api/backup/undo-restore'){
   if(m.role!=='owner')fail(403,'Owner access required.');
   fields(b,[]);
   if(!store.undoRestore(m.family,m.name))fail(409,'There is no restore from the last 24 hours to undo.');
   return out({ok:true});
 }
 if(path==='/api/handoff-seen'){
   fields(b,['profile','through']);
   const through=instant(b.through);
   if(Date.parse(through)>Date.now())fail(400,'Invalid handoff time.');
   const roster=new Set(members().map(member=>member.id));
   store.mutate(m.family,s=>{
     if(!s.profiles.some(profile=>profile.id===b.profile))fail(404,'Profile unavailable.');
     if(!canAccessProfile(b.profile))fail(403,'You do not have access to this profile.');
     s.handoffSeen??={};
     for(const id of Object.keys(s.handoffSeen))if(!roster.has(id))delete s.handoffSeen[id];
     const seen=s.handoffSeen[m.id]??={};
     if(!seen[b.profile]||seen[b.profile]<through)seen[b.profile]=through;
   });
   return out({ok:true});
 }
 out(writeCareRecord({store,path,b,m,members,canAccessProfile}));
 }catch(e){out({error:e.status?e.message:'Request could not be completed.'},e.status||500);}
 });
 server.requestTimeout=15000;server.headersTimeout=10000;
 const ticker=pushConfig?setInterval(()=>void push.deliverDue().catch(()=>{}),30_000):null;
 ticker?.unref();
 server.on('close',()=>{clearInterval(ticker);store.db.close();});
 return {server,store,push};

}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){process.umask(0o077);const port=Number(process.env.PORT||4173);createApp(process.env.LIFELOG_DATA||resolve(root,'.private'),undefined,{camera:process.env.LIFELOG_DEMO_CAMERA==='1',keyPath:process.env.LIFELOG_KEY_PATH}).server.listen(port,'127.0.0.1',()=>console.log('LifeLog is available at http://127.0.0.1:'+port));}
