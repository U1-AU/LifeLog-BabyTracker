import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,createHash,createCipheriv,createDecipheriv,scryptSync} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,chmodSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {BACKUP_VERSION,RESTORE_BODY_LIMIT,restoreEnvelope,validateBackupState} from './backup.js';
import {seed,demoOwner,demoCaregivers} from './seed.js';
export const digest=s=>createHash('sha256').update(s).digest('hex');
export const secret=()=>randomBytes(32).toString('base64url');
export function recordAudit(state,actor,action,detail){
  state.audit??=[];
  state.audit.push({id:randomUUID(),at:new Date().toISOString(),actor,action,detail});
  if(state.audit.length>200)state.audit=state.audit.slice(-200);
}
export function openStore(dir,{keyPath=process.env.LIFELOG_KEY_PATH}={}){
 mkdirSync(dir,{recursive:true,mode:0o700});chmodSync(dir,0o700);
 const resolvedKeyPath=keyPath?resolve(keyPath):join(dir,'record.key');
 mkdirSync(dirname(resolvedKeyPath),{recursive:true,mode:0o700});
 try{writeFileSync(resolvedKeyPath,randomBytes(32),{mode:0o600,flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}
 chmodSync(resolvedKeyPath,0o600);
 const key=readFileSync(resolvedKeyPath);if(key.length!==32)throw Error('Invalid encryption key');
 const path=join(dir,'family.sqlite');const db=new DatabaseSync(path);chmodSync(path,0o600);
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS family(id TEXT PRIMARY KEY, blob BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS member(id TEXT PRIMARY KEY, family TEXT REFERENCES family(id), role TEXT NOT NULL, name BLOB NOT NULL, credential TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS session(token TEXT PRIMARY KEY, member TEXT REFERENCES member(id) ON DELETE CASCADE, csrf TEXT NOT NULL, expiry INTEGER NOT NULL, seen INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS push_device(token TEXT PRIMARY KEY REFERENCES session(token) ON DELETE CASCADE,
   endpoint_hash TEXT NOT NULL UNIQUE, blob BLOB NOT NULL);`);
 const memberCols=db.prepare('PRAGMA table_info(member)').all().map(c=>c.name);
 if(!memberCols.includes('allowed_profiles'))db.exec('ALTER TABLE member ADD COLUMN allowed_profiles BLOB');
 function sealWithKey(aesKey,aad,value){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',aesKey,iv);c.setAAD(Buffer.from(aad));const buf=Buffer.concat([c.update(JSON.stringify(value),'utf8'),c.final()]);return Buffer.concat([iv,c.getAuthTag(),buf]);}
 function readWithKey(aesKey,aad,cipher){const b=Buffer.from(cipher),c=createDecipheriv('aes-256-gcm',aesKey,b.subarray(0,12));c.setAAD(Buffer.from(aad));c.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([c.update(b.subarray(28)),c.final()]).toString());}
 const seal=(id,value)=>sealWithKey(key,id,value);
 const read=(id,cipher)=>readWithKey(key,id,cipher);
 function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const out=fn();db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}}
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
 function mutate(family,fn){return transaction(()=>{const state=data(family);fn(state);db.prepare('UPDATE family SET blob=? WHERE id=?').run(seal(family,state),family);});}
 function members(family){return db.prepare('SELECT id,role,name,allowed_profiles FROM member WHERE family=?').all(family).map(m=>({id:m.id,role:m.role,name:read(m.id,m.name),allowedProfiles:m.allowed_profiles?read(m.id,m.allowed_profiles):null}));}
 function rotateOwnerKey(member){
  return transaction(()=>{
   const code=secret();
   db.prepare('UPDATE member SET credential=? WHERE id=?').run(digest(code),member.id);
   db.prepare('DELETE FROM session WHERE member=?').run(member.id);
   const state=data(member.family);
   recordAudit(state,member.name,'KEY_ROTATED','Rotated owner key and revoked prior owner sessions');
   db.prepare('UPDATE family SET blob=? WHERE id=?').run(seal(member.family,state),member.family);
   return {code,token:start(member.id)};
  });
 }
 function exportEncryptedBackup(family,passphrase){
  const salt=randomBytes(16),k=scryptSync(passphrase,salt,32);
  const state=validateBackupState(data(family));
  const packed=sealWithKey(k,BACKUP_VERSION,state);
  const backup={version:BACKUP_VERSION,salt:salt.toString('base64'),iv:packed.subarray(0,12).toString('base64'),tag:packed.subarray(12,28).toString('base64'),ciphertext:packed.subarray(28).toString('base64'),exportedAt:new Date().toISOString()};
  // Reserve room for the passphrase and request envelope regardless of its characters.
  if(Buffer.byteLength(JSON.stringify(backup))>RESTORE_BODY_LIMIT-1024){
   throw Object.assign(Error('This workspace exceeds the supported size for a restorable backup.'),{status:413});
  }
  return backup;
 }
 function importEncryptedBackup(family,passphrase,backup,actor){
  const {salt,packed}=restoreEnvelope(backup);
  const k=scryptSync(passphrase,salt,32);
  const restored=validateBackupState(readWithKey(k,BACKUP_VERSION,packed));
  return transaction(()=>{
   const current=data(family);
   const merged={...restored,audit:Array.isArray(current.audit)?current.audit.slice(-200):[]};
   recordAudit(merged,actor,'BACKUP_RESTORED','Restored family records from encrypted backup');
   db.prepare('UPDATE family SET blob=? WHERE id=?').run(seal(family,merged),family);
   return merged;
  });
 }
 function refreshDemoNames(previousSurname,replacement){
  db.exec('PRAGMA secure_delete=ON');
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
     db.prepare('UPDATE family SET blob=? WHERE id=?').run(seal(id,JSON.parse(updated)),id);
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
 return {db,readPush,savePush,savePushProgress,demo,auth,mutate,data,members,addMember,start,transaction,rotateOwnerKey,refreshDemoNames,exportEncryptedBackup,importEncryptedBackup};
}
