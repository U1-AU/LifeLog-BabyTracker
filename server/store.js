import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {mkdirSync,chmodSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {recordAudit,scrubAudit} from './audit.js';
import {createBackup} from './backup.js';
import {loadRecordKey} from './recordKey.js';
import {seal as sealWithKey,unseal} from './seal.js';
import {seed,demoOwner,demoCaregivers} from './seed.js';
export const digest=s=>createHash('sha256').update(s).digest('hex');
export const secret=()=>randomBytes(32).toString('base64url');
const restoreUndoWindow=24*60*60_000;
const keyIssued=state=>Boolean(state.ownerKeyIssued||state.audit?.some(event=>event.action==='KEY_ROTATED'));
export function openStore(dir,{keyPath=process.env.LIFELOG_KEY_PATH}={}){
 mkdirSync(dir,{recursive:true,mode:0o700});chmodSync(dir,0o700);
 const resolvedKeyPath=keyPath?resolve(keyPath):join(dir,'record.key');
 const path=join(dir,'family.sqlite');const db=new DatabaseSync(path);chmodSync(path,0o600);
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS family(id TEXT PRIMARY KEY, blob BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS member(id TEXT PRIMARY KEY, family TEXT REFERENCES family(id), role TEXT NOT NULL, name BLOB NOT NULL, credential TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS session(token TEXT PRIMARY KEY, member TEXT REFERENCES member(id) ON DELETE CASCADE, csrf TEXT NOT NULL, expiry INTEGER NOT NULL, seen INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS push_device(token TEXT PRIMARY KEY REFERENCES session(token) ON DELETE CASCADE,
   endpoint_hash TEXT NOT NULL UNIQUE, blob BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS restore_point(family TEXT PRIMARY KEY REFERENCES family(id) ON DELETE CASCADE,
   at INTEGER NOT NULL, blob BLOB NOT NULL);`);
 const memberCols=db.prepare('PRAGMA table_info(member)').all().map(c=>c.name);
 if(!memberCols.includes('allowed_profiles'))db.exec('ALTER TABLE member ADD COLUMN allowed_profiles BLOB');
 let key;
 try{key=loadRecordKey(resolvedKeyPath,{hasRecords:Boolean(db.prepare('SELECT 1 FROM family LIMIT 1').get())});}
 catch(error){db.close();throw error;}
 const seal=(id,value)=>sealWithKey(key,id,value);
 const read=(id,sealed)=>unseal(key,id,sealed);
 function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const out=fn();db.exec('COMMIT');return out;}catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e;}}
 function addMember(family,role,name,allowedProfiles=null){const id=randomUUID(),code=secret();const scoped=Array.isArray(allowedProfiles)?seal(id,allowedProfiles):null;db.prepare('INSERT INTO member(id,family,role,name,credential,allowed_profiles) VALUES (?,?,?,?,?,?)').run(id,family,role,seal(id,name),digest(code),scoped);return {id,code};}
 function start(id){const token=secret(),csrf=secret(),now=Date.now();db.prepare('DELETE FROM session WHERE expiry<=? OR seen<=?').run(now,now-3600000);db.prepare('INSERT INTO session VALUES (?,?,?,?,?)').run(digest(token),id,csrf,now+86400000,now);return token;}
 function addDemoCaregivers(family){
  for(const {role,name} of demoCaregivers){
   const id=randomUUID();
   db.prepare('INSERT INTO member(id,family,role,name,credential,allowed_profiles) VALUES (?,?,?,?,NULL,NULL)').run(id,family,role,seal(id,name));
  }
 }
 function demo(){return transaction(()=>{
  const family=randomUUID();
  db.prepare('INSERT INTO family VALUES (?,?)').run(family,seal(family,seed()));
  const owner=addMember(family,'owner',demoOwner);
  addDemoCaregivers(family);
  return start(owner.id);
 });}
 function auth(token){const now=Date.now(),hash=digest(token);const m=db.prepare('SELECT m.*, s.csrf FROM session s JOIN member m ON m.id=s.member WHERE token=? AND expiry>? AND seen>?').get(hash,now,now-3600000);if(m){m.name=read(m.id,m.name);m.allowedProfiles=m.allowed_profiles?read(m.id,m.allowed_profiles):null;delete m.allowed_profiles;db.prepare('UPDATE session SET seen=? WHERE token=?').run(now,hash);}return m;}
 function data(family){return read(family,db.prepare('SELECT blob FROM family WHERE id=?').get(family).blob);}
 function write(family,state){db.prepare('UPDATE family SET blob=? WHERE id=?').run(seal(family,state),family);}
 function mutate(family,fn){return transaction(()=>{const state=data(family),out=fn(state);write(family,state);return out;});}
 // Confirms the key fits before anything is written with it. One damaged family
 // stays closed on its own and does not stop the others from opening.
 function checkRecords(){
  const families=db.prepare('SELECT id FROM family').all();
  let opened=0;
  for(const {id} of families){
   let state;
   try{state=data(id);}catch{continue;}
   opened++;
   if(scrubAudit(state))mutate(id,scrubAudit);
  }
  if(families.length&&!opened)throw Error('The encryption key at '+resolvedKeyPath+' does not open these family records. Put back the key they were saved with. If the key is right, the database is damaged and needs a backup. Nothing was changed.');
  forgetExpiredRestorePoints();
 }
 function forgetExpiredRestorePoints(){db.prepare('DELETE FROM restore_point WHERE at<=?').run(Date.now()-restoreUndoWindow);}
 function forgetRestorePoint(family){db.prepare('DELETE FROM restore_point WHERE family=?').run(family);}
 function members(family){return db.prepare('SELECT id,role,name,allowed_profiles FROM member WHERE family=?').all(family).map(m=>({id:m.id,role:m.role,name:read(m.id,m.name),allowedProfiles:m.allowed_profiles?read(m.id,m.allowed_profiles):null}));}
 function replaceOwnerKey(member,action,detail){
  const code=secret();
  db.prepare('UPDATE member SET credential=? WHERE id=?').run(digest(code),member.id);
  db.prepare('DELETE FROM session WHERE member=?').run(member.id);
  const state=data(member.family);
  state.ownerKeyIssued=true;
  recordAudit(state,member.name,action,detail);
  write(member.family,state);
  return code;
 }
 function rotateOwnerKey(member){
  return transaction(()=>({
   code:replaceOwnerKey(member,'KEY_ROTATED','Rotated owner key and revoked prior owner sessions'),
   token:start(member.id),
  }));
 }
 function recoverOwnerKey(family){
  return transaction(()=>{
   const {id,name}=db.prepare("SELECT id,name FROM member WHERE family=? AND role='owner'").get(family);
   return replaceOwnerKey({id,family,name:read(id,name)},'KEY_RECOVERED','Issued a new owner key from the computer that stores the records');
  });
 }
 function exportEncryptedBackup(family,passphrase){
  const {audit,ownerKeyIssued,...records}=data(family);
  return createBackup(passphrase,records);
 }
 // The replaced records are kept, sealed, for a day so a mistaken restore can be undone.
 function restoreBackup(family,restored,actor){
  return transaction(()=>{
   const current=data(family);
   db.prepare('INSERT INTO restore_point VALUES (?,?,?) ON CONFLICT(family) DO UPDATE SET at=excluded.at,blob=excluded.blob')
    .run(family,Date.now(),seal('restore-point:'+family,current));
   const merged={...restored,audit:current.audit??[],ownerKeyIssued:keyIssued(current)};
   recordAudit(merged,actor,'BACKUP_RESTORED','Restored family records from encrypted backup');
   write(family,merged);
  });
 }
 function undoRestore(family,actor){
  return transaction(()=>{
   forgetExpiredRestorePoints();
   const point=db.prepare('SELECT blob FROM restore_point WHERE family=?').get(family);
   if(!point)return false;
   const current=data(family);
   const previous={...read('restore-point:'+family,point.blob),audit:current.audit??[],ownerKeyIssued:keyIssued(current)};
   recordAudit(previous,actor,'RESTORE_UNDONE','Returned to the family records from before the last restore');
   write(family,previous);
   forgetRestorePoint(family);
   return true;
  });
 }
 function refreshDemoNames(previousSurname,replacement){
  return transaction(()=>{
   const escaped=previousSurname.split('-')
    .map(part=>part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))
    .join('(?:[\\s‐‑–—-]+)?');
   const pattern=new RegExp(escaped,'giu');
   const replaceName=name=>name.replace(pattern,()=>replacement);
   const counts={families:0,members:0};
   for(const {id} of db.prepare('SELECT id FROM family').all()){
    const state=data(id);
    const original=JSON.stringify(state);
    const updated=JSON.stringify(state,(_key,value)=>typeof value==='string'?replaceName(value):value);
    if(original!==updated){
     write(id,JSON.parse(updated));
     forgetRestorePoint(id);
     counts.families++;
    }
    const roster=members(id);
    for(const member of roster){
     const next=replaceName(member.name);
     if(next!==member.name){
      db.prepare('UPDATE member SET name=? WHERE id=?').run(seal(member.id,next),member.id);
      counts.members++;
     }
    }
    if(original!==updated&&roster.length===1&&roster[0].name===demoOwner&&state.profiles.some(p=>p.name!==replaceName(p.name))){
     addDemoCaregivers(id);
    }
   }
   return counts;
  });
 }
 function readPush(tokenHash){
  const row=db.prepare('SELECT blob FROM push_device WHERE token=?').get(tokenHash);
  return row?read('push:'+tokenHash,row.blob):null;
 }
 function savePush(tokenHash,endpointHash,device){
  db.prepare('INSERT INTO push_device VALUES (?,?,?) ON CONFLICT(token) DO UPDATE SET endpoint_hash=excluded.endpoint_hash,blob=excluded.blob')
    .run(tokenHash,endpointHash,seal('push:'+tokenHash,device));
 }
 function savePushProgress(tokenHash,revision,device){
  const current=readPush(tokenHash);
  if(current?.revision===revision){
    db.prepare('UPDATE push_device SET blob=? WHERE token=?').run(seal('push:'+tokenHash,device),tokenHash);
  }
 }
 try{checkRecords();}catch(error){db.close();throw error;}
 return {db,readPush,savePush,savePushProgress,demo,auth,mutate,data,members,addMember,start,transaction,rotateOwnerKey,recoverOwnerKey,keyIssued,refreshDemoNames,exportEncryptedBackup,restoreBackup,undoRestore,forgetRestorePoint};
}
