import http from 'node:http';
import {randomUUID} from 'node:crypto';
import {readFileSync,statSync} from 'node:fs';
import {resolve,extname,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openStore,digest,secret,recordAudit} from './store.js';
import {fields,str,choice,instant,profileDate,entry,fail} from './validation.js';
import {kinds,localDay,nextDue,recent,sleepFeedOptions,sleepHealthOptions} from '../src/domain.js';
import {retailProducts} from '../src/retail.js';
import {livePrices,searchLiveAustralianStores} from './prices.js';
import {avatars} from '../src/avatars.js';
import {amendEntry} from './entryHistory.js';
import {fetchCityWeather} from './weather.js';
import {DOCTOR_ROLES} from '../src/australianDoctors.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),dist=resolve(root,'dist'),distMobile=resolve(root,'dist-mobile');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.gz':'application/gzip','.wasm':'application/wasm','.webmanifest':'application/manifest+json','.mp4':'video/mp4'};
export function createApp(dir,transport,{camera=false,demoLimit=20,keyPath}={}){
 const store=openStore(dir,{keyPath}),rate=new Map();
 function limited(key,max){const now=Date.now();if(!rate.has(key)||rate.get(key).until<now)rate.set(key,{count:0,until:now+60000});if(++rate.get(key).count>max)fail(429,'Please try again in a minute.');}
 const serve=transport?.create||http.createServer;
 const server=serve(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','SAMEORIGIN');
 res.setHeader('Permissions-Policy',(camera?'camera=(self)':'camera=()')+', microphone=(), geolocation=(), display-capture=()');
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'"+(camera?" 'wasm-unsafe-eval'":"")+"; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; frame-src 'self'; base-uri 'none'; frame-ancestors 'self'; form-action 'none'; object-src 'none'");
 const out=(v,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(v));};
 try{
 const host=req.headers.host||'';if(transport){if(host!==new URL(transport.origin).host||!transport.allows(req))fail(403,'Trusted device required.');}else if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host))fail(403,'Local access only.');
 const url=new URL(req.url,'http://'+host);const path=url.pathname;
 if(!path.startsWith('/api/')){if(req.method!=='GET'&&req.method!=='HEAD')fail(405,'Method unavailable.');if(path==='/mobile'){res.writeHead(302,{Location:'/mobile/'});res.end();return;}const isMobileBuild=path.startsWith('/mobile/');const baseDir=isMobileBuild?distMobile:dist;const rel=isMobileBuild?path.slice('/mobile'.length):path;let file=resolve(baseDir,'.'+decodeURIComponent(rel==='/'?'/index.html':rel));if(!file.startsWith(baseDir+sep)||!mime[extname(file)]||!statSync(file,{throwIfNoEntry:false})?.isFile())fail(404,'Page unavailable.');res.writeHead(200,{'Content-Type':mime[extname(file)]});res.end(req.method==='HEAD'?undefined:readFileSync(file));return;}
 let b={};if(req.method==='POST'){
 if(req.headers.origin!==(transport?.origin||'http://'+host)||req.headers['sec-fetch-site']==='cross-site')fail(403,'Origin rejected.');
 if(req.headers['content-type']!=='application/json')fail(415,'JSON only.');
 const maxBytes=path==='/api/backup/restore'?2_000_000:4096;
 let chunks=[],n=0;for await(const c of req){n+=c.length;if(n>maxBytes)fail(413,'Request too large.');chunks.push(c);}
 try{b=JSON.parse(Buffer.concat(chunks));}catch{fail(400,'Invalid JSON.');}fields(b,Object.keys(b||{}));
 }
 const token=(req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('lifelog='))?.slice(8)||'';
 const sessionCookie=t=>res.setHeader('Set-Cookie','lifelog='+t+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400'+(transport?'; Secure':''));
 if(req.method==='POST'&&path==='/api/demo'){fields(b,[]);if(transport)fail(403,'Use your caregiver access key.');if(!store.auth(token)){limited('demo',demoLimit);sessionCookie(store.demo());}return out({ok:true});}
 if(req.method==='POST'&&path==='/api/login'){fields(b,['code']);limited('login',10);const member=store.db.prepare('SELECT id FROM member WHERE credential=?').get(digest(str(b.code,60)));if(!member)fail(401,'Invalid access key.');sessionCookie(store.start(member.id));return out({ok:true});}
 const m=store.auth(token);if(!m)fail(401,'Your workspace is locked.');
 const members=()=>store.members(m.family);
 const allowedSet=Array.isArray(m.allowedProfiles)?new Set(m.allowedProfiles):null;
 const canAccessProfile=id=>!allowedSet||allowedSet.has(id);
 if(req.method==='GET'&&path==='/api/state'){
   const {handoffSeen,audit,...family}=store.data(m.family);
   const roster=members();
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
   return out({...family,profiles,entries,reminders,sleepTimers,feedTimers,doctors,handoffSeen:seen,serverAt:new Date().toISOString(),members:roster,me:{id:m.id,name:m.name,role:m.role,allowedProfiles:m.allowedProfiles},csrf:m.csrf,features:{camera}});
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
 if(path==='/api/key'){fields(b,[]);const code=secret();store.db.prepare('UPDATE member SET credential=? WHERE id=?').run(digest(code),m.id);store.mutate(m.family,s=>recordAudit(s,m.name,'KEY_ROTATED','Owner rotated workspace access key'));return out({code});}
 if(path==='/api/revoke'){fields(b,['id']);const target=members().find(a=>a.id===b.id&&a.role!=='owner');if(!target)fail(404,'Member unavailable.');store.db.prepare('DELETE FROM member WHERE id=? AND family=?').run(target.id,m.family);store.mutate(m.family,s=>recordAudit(s,m.name,'MEMBER_REVOKED','Revoked caregiver '+target.name));return out({ok:true});}
 fields(b,['name','role','allowedProfiles']);if(members().length>=12)fail(400,'Care team limit reached.');
 let scoped=null;
 if(b.allowedProfiles!==undefined&&b.allowedProfiles!==null){
   if(!Array.isArray(b.allowedProfiles)||!b.allowedProfiles.length)fail(400,'Select at least one profile or allow all profiles.');
   const familyIds=new Set(store.data(m.family).profiles.map(p=>p.id));
   if(b.allowedProfiles.some(id=>typeof id!=='string'||!familyIds.has(id)))fail(400,'Choose valid household profiles.');
   scoped=[...new Set(b.allowedProfiles)];
 }
 const created=store.addMember(m.family,choice(b.role,['editor','viewer']),str(b.name,48),scoped);
 store.mutate(m.family,s=>recordAudit(s,m.name,'MEMBER_ADDED','Invited '+b.role+' '+str(b.name,48)));
 return out(created);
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
   try{
     store.importEncryptedBackup(m.family,pass,b.backup);
   }catch{
     fail(400,'Backup passphrase or ciphertext verification failed.');
   }
   store.mutate(m.family,s=>recordAudit(s,m.name,'BACKUP_RESTORED','Restored family records from encrypted backup'));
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
 if(m.role==='viewer')fail(403,'Read-only access.');
 let entryId;
 store.mutate(m.family,s=>{
 if(path==='/api/profile'){if(m.role!=='owner')fail(403,'Owner access required.');fields(b,['name','kind','date']);if(s.profiles.length>=20)fail(400,'Profile limit reached.');const kind=choice(b.kind,['born','pregnancy']);s.profiles.push({id:randomUUID(),name:str(b.name,48),kind,date:profileDate(b.date,kind)});return;}
 const p=s.profiles.find(p=>p.id===b.profile);if(!p)fail(404,'Profile unavailable.');
 if(!canAccessProfile(p.id))fail(403,'You do not have access to this profile.');
 if(path==='/api/birth'){if(m.role!=='owner')fail(403,'Owner access required.');fields(b,['profile','date','name']);if(p.kind!=='pregnancy')fail(400,'Birth already recorded.');const born=profileDate(b.date,'born');if(Math.abs(Date.parse(born)-Date.parse(p.date))>280*86400000)fail(400,'Check birth date against due date.');p.dueDate=p.date;p.date=born;p.kind='born';p.name=str(b.name,48);}
 else if(path==='/api/sleep-start'){
   fields(b,['profile','sleepKind','feedBefore','sleepHealth','detail']);
   if(p.kind!=='born')fail(400,'Select a child profile to track sleep.');
   const sleepKind=b.sleepKind===undefined?undefined:choice(b.sleepKind,['nap','night']);
   const feedBefore=b.feedBefore&&b.feedBefore!==''?choice(b.feedBefore,Object.keys(sleepFeedOptions)):undefined;
   const sleepHealth=b.sleepHealth&&b.sleepHealth!==''?choice(b.sleepHealth,Object.keys(sleepHealthOptions)):undefined;
   const detail=b.detail?str(b.detail,180,0):undefined;
   s.sleepTimers??={};
   s.sleepTimers[p.id]??={id:randomUUID(),at:new Date().toISOString(),by:m.name,sleepKind,feedBefore,sleepHealth,detail};
 }
 else if(path==='/api/sleep-end'){
   fields(b,['profile','id','feedBefore','sleepHealth','detail']);
   const timer=s.sleepTimers?.[p.id];
   if(!timer||timer.id!==b.id)return;
   if(s.entries.length>=50000)fail(400,'Local demo capacity reached.');
   const at=new Date().toISOString();
   const minutes=Math.max(1,Math.round((Date.parse(at)-Date.parse(timer.at))/60000));
   const feedBefore=b.feedBefore&&b.feedBefore!==''?choice(b.feedBefore,Object.keys(sleepFeedOptions)):timer.feedBefore;
   const sleepHealth=b.sleepHealth&&b.sleepHealth!==''?choice(b.sleepHealth,Object.keys(sleepHealthOptions)):timer.sleepHealth;
   const noteText=b.detail?str(b.detail,180,0):timer.detail;
   s.entries.push({id:randomUUID(),profile:p.id,type:'sleep',at,recordedAt:at,value:minutes,detail:noteText||'Timed sleep',by:m.name,startedAt:timer.at,startedBy:timer.by,sleepKind:timer.sleepKind,feedBefore,sleepHealth});
   delete s.sleepTimers[p.id];
 }
 else if(path==='/api/feed-start'){
   fields(b,['profile','kind','side']);
   if(p.kind!=='born')fail(400,'Select a child profile to track feeding.');
   const kind=choice(b.kind,['breastfeed','pump']);
   const side=choice(b.side,['left','right','both']);
   s.feedTimers??={};
   const existing=s.feedTimers[p.id];
   if(existing&&existing.kind===kind){
     existing.side=side;
   }else{
     s.feedTimers[p.id]={id:randomUUID(),at:new Date().toISOString(),by:m.name,kind,side};
   }
 }
 else if(path==='/api/feed-end'){
   fields(b,['profile','id','value']);
   const timer=s.feedTimers?.[p.id];
   if(!timer||timer.id!==b.id)return;
   if(s.entries.length>=50000)fail(400,'Local demo capacity reached.');
   const at=new Date().toISOString();
   const minutes=Math.max(1,Math.round((Date.parse(at)-Date.parse(timer.at))/60000));
   const value=timer.kind==='pump'?(Number.isFinite(b.value)&&b.value>0?b.value:minutes):minutes;
   const sideLabel=timer.side==='left'?'Left side':timer.side==='right'?'Right side':'Both sides';
   entryId=randomUUID();
   s.entries.push({
     id:entryId,profile:p.id,type:timer.kind,at,recordedAt:at,value,
     detail:sideLabel+(timer.kind==='pump'?' · '+minutes+' min':''),
     by:m.name,startedAt:timer.at,startedBy:timer.by,side:timer.side,
   });
   delete s.feedTimers[p.id];
 }
 else if(path==='/api/entry'){
   const {requestId,...values}=b;
   if(requestId!==undefined){
     if(typeof requestId!=='string'||!/^[a-f0-9-]{36}$/.test(requestId))fail(400,'Invalid request identifier.');
     const saved=s.entries.find(row=>row.profile===p.id&&row.requestId===requestId);
     if(saved){entryId=saved.id;return;}
   }
   if(s.entries.length>=50000)fail(400,'Local demo capacity reached.');
   entryId=randomUUID();
   s.entries.push({...entry(values,p,m.name),id:entryId,requestId,recordedAt:new Date().toISOString()});
 }
 else if(['/api/entry-correct','/api/entry-hide','/api/entry-restore','/api/entry-undo'].includes(path))amendEntry(path,b,s,p,m.name);
 else if(path==='/api/doctor'){
   fields(b,['profile','name','role','clinic','suburb','phone','website','notes']);
   s.doctors??=[];
   if(s.doctors.length>=50)fail(400,'Linked doctor limit reached.');
   const name=str(b.name,80,1);
   const role=choice(b.role,DOCTOR_ROLES);
   const clinic=str(b.clinic||'',100,0);
   const suburb=str(b.suburb||'',80,0);
   const phone=str(b.phone||'',32,0);
   if(phone&&!/^[0-9+\s()-]{4,32}$/.test(phone))fail(400,'Enter a valid phone number.');
   let website=str(b.website||'',200,0);
   if(website){
     let parsed;
     try{parsed=new URL(website);}catch{fail(400,'Enter an https:// clinic website link.');}
     if(parsed.protocol!=='https:')fail(400,'Enter an https:// clinic website link.');
     website=parsed.href;
   }
   const notes=str(b.notes||'',180,0);
   const exists=s.doctors.find(d=>d.profile===p.id&&d.name.toLowerCase()===name.toLowerCase()&&(d.clinic||'').toLowerCase()===clinic.toLowerCase());
   if(!exists){
     s.doctors.push({id:randomUUID(),profile:p.id,name,role,clinic,suburb,phone,website,notes,linkedAt:new Date().toISOString(),by:m.name});
     recordAudit(s,m.name,'DOCTOR_LINKED','Linked '+name+' to '+p.name);
   }
 }
 else if(path==='/api/doctor-remove'){
   fields(b,['profile','id']);
   s.doctors??=[];
   const before=s.doctors.length;
   s.doctors=s.doctors.filter(d=>!(d.profile===p.id&&d.id===b.id));
   if(s.doctors.length===before)fail(404,'Doctor record unavailable.');
   recordAudit(s,m.name,'DOCTOR_UNLINKED','Removed linked doctor for '+p.name);
 }
 else if(path==='/api/reminder'){fields(b,['profile','title','category','due','repeat','assignee']);if(s.reminders.length>=2000)fail(400,'Reminder capacity reached.');const person=members().find(v=>v.id===b.assignee);if(!person&&b.assignee!=='')fail(400,'Choose a care team member.');s.reminders.push({id:randomUUID(),profile:p.id,title:str(b.title,80),category:choice(b.category,['Feeding','Sleep','Medication','Vaccination','Appointment','Task']),repeat:choice(b.repeat,['none','daily','weekly']),due:instant(b.due),assignee:person?.name||'Shared',assigneeId:person?.id||null,done:false});}
 else if(path==='/api/task-claim'||path==='/api/task-release'){
   fields(b,['profile','id','due']);
   const task=s.reminders.find(r=>r.profile===p.id&&r.id===b.id&&r.category==='Task');
   if(!task)fail(404,'Task unavailable.');
   if(task.done||task.due!==b.due)fail(409,'This task changed. Reopen it to see the latest details.');
   const claimedBy=task.claimedBy&&members().find(person=>person.id===task.claimedBy);
   if(path==='/api/task-release'){
     if(claimedBy&&claimedBy.id!==m.id&&m.role!=='owner')fail(403,'Only the claimant or family owner can release this task.');
     delete task.claimedBy;
   }else{
     if(claimedBy&&claimedBy.id!==m.id)fail(409,'Another caregiver already claimed this task.');
     task.claimedBy=m.id;
   }
 }
 else if(path==='/api/complete'||path==='/api/snooze'){
   fields(b,['profile','id','due']);
   const r=s.reminders.find(r=>r.profile===p.id&&r.id===b.id);
   if(!r)fail(404,'Reminder unavailable.');
   if(r.done||r.due!==b.due)return;
   if(path==='/api/snooze'){
     r.scheduledDue??=r.due;
     r.due=new Date(Math.max(Date.now(),Date.parse(r.due))+15*60000).toISOString();
   } else {
     if(r.repeat==='none')r.done=true;
     else r.due=nextDue({...r,due:r.scheduledDue??r.due},Date.now());
     delete r.scheduledDue;
     delete r.claimedBy;
   }
 }
 else fail(404,'Action unavailable.');
 });
 out({ok:true,entryId});
 }catch(e){out({error:e.status?e.message:'Request could not be completed.'},e.status||500);}
 });
 server.requestTimeout=15000;server.headersTimeout=10000;server.on('close',()=>store.db.close());return {server,store};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){process.umask(0o077);const port=Number(process.env.PORT||4173);createApp(process.env.LIFELOG_DATA||resolve(root,'.private'),undefined,{camera:process.env.LIFELOG_DEMO_CAMERA==='1',keyPath:process.env.LIFELOG_KEY_PATH}).server.listen(port,'127.0.0.1',()=>console.log('LifeLog is available at http://127.0.0.1:'+port));}
