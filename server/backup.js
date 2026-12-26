import {randomBytes,scryptSync} from 'node:crypto';
import {kinds,sleepFeedOptions,sleepHealthOptions} from '../src/domain.js';
import {seal,unseal} from './seal.js';
import {choice,date,instant,str} from './validation.js';

export const RESTORE_BODY_LIMIT = 64 * 1024 * 1024;

// Each version fixes its own scrypt cost, so a file cannot choose how much memory a
// restore uses. v1 stays readable; new files are always v2, which also protects the date.
const versions={
  'lifelog-backup-v1':{scrypt:{N:2**14},context:()=>'lifelog-backup-v1'},
  'lifelog-backup-v2':{scrypt:{N:2**17,maxmem:256*1024*1024},context:exportedAt=>'lifelog-backup-v2|'+exportedAt},
};
const currentVersion='lifelog-backup-v2';

export function createBackup(passphrase,state){
  const version=currentVersion,exportedAt=new Date().toISOString(),salt=randomBytes(16);
  const {scrypt,context}=versions[version];
  const packed=seal(scryptSync(passphrase,salt,32,scrypt),context(exportedAt),validateBackupState(state));
  const backup={version,salt:salt.toString('base64'),iv:packed.subarray(0,12).toString('base64'),
    tag:packed.subarray(12,28).toString('base64'),ciphertext:packed.subarray(28).toString('base64'),exportedAt};
  // Reserve room for the passphrase and request envelope regardless of its characters.
  if(Buffer.byteLength(JSON.stringify(backup))>RESTORE_BODY_LIMIT-1024){
    throw Object.assign(Error('This workspace exceeds the supported size for a restorable backup.'),{status:413});
  }
  return backup;
}

export function readBackup(passphrase,backup){
  if(!backup||!Object.hasOwn(versions,backup.version))throw Error('Unsupported backup version.');
  const {scrypt,context}=versions[backup.version];
  const {salt,packed}=restoreEnvelope(backup);
  const state=validateBackupState(unseal(scryptSync(passphrase,salt,32,scrypt),context(backup.exportedAt),packed));
  validateDisplayFields(state);
  const {audit,ownerKeyIssued,...records}=state;
  return records;
}

function restoreEnvelope(backup) {
  const decode=(name,length)=>{
    const value=backup[name];
    if(typeof value!=='string'||!value.length)throw Error('Missing backup field.');
    const bytes=Buffer.from(value,'base64');
    if((length!==undefined&&bytes.length!==length)||bytes.toString('base64')!==value){
      throw Error('Invalid backup encoding.');
    }
    return bytes;
  };
  return {
    salt:decode('salt',16),
    packed:Buffer.concat([decode('iv',12),decode('tag',16),decode('ciphertext')]),
  };
}

function validateRows(rows,limit,validate) {
  if(!Array.isArray(rows)||rows.length>limit)throw Error('Invalid backup collection.');
  const ids=new Set();
  for(const row of rows){
    const id=str(row?.id,80);
    if(ids.has(id))throw Error('Backup contains duplicate records.');
    ids.add(id);
    validate(row);
  }
  return ids;
}

function validateBackupState(state) {
  const profiles=validateRows(state?.profiles,20,profile=>{
    str(profile.name,48);
    choice(profile.kind,['born','pregnancy']);
    date(profile.date);
    if(profile.dueDate!==undefined)date(profile.dueDate);
  });
  if(!profiles.size)throw Error('Backup requires a family profile.');
  function validateProfile(id){
    if(!profiles.has(id))throw Error('Backup contains a record for an unknown profile.');
  }
  validateRows(state.entries,50_000,row=>{
    validateProfile(row.profile);
    const type=choice(row.type,Object.keys(kinds));
    instant(row.at);
    str(row.detail,180,kinds[type].unit?0:1);
    if(kinds[type].unit?(!Number.isFinite(row.value)||row.value<=0):row.value!=null){
      throw Error('Invalid backup measurement.');
    }
  });
  validateRows(state.reminders,10_000,row=>{
    validateProfile(row.profile);
    str(row.title,140);
    instant(row.due);
    if(typeof row.done!=='boolean')throw Error('Invalid reminder status.');
  });
  if(state.doctors!==undefined)validateRows(state.doctors,50,row=>{
    validateProfile(row.profile);
    str(row.name,80);
  });
  for(const timers of [state.sleepTimers,state.feedTimers]){
    if(timers===undefined)continue;
    if(!timers||typeof timers!=='object'||Array.isArray(timers))throw Error('Invalid timer collection.');
    for(const [profile,timer] of Object.entries(timers)){
      validateProfile(profile);
      str(timer?.id,80);
      instant(timer.at);
    }
  }
  return state;
}

const isText=value=>typeof value==='string'&&value.length<=2048;
const isPlainObject=value=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value);

function optional(row,names,accepts){
  for(const name of names){
    if(row[name]!==undefined&&row[name]!==null&&!accepts(row[name]))throw Error('Invalid backup field.');
  }
}

function validateChange(row){
  optional(row,['detail','by','startedBy','requestId'],isText);
  optional(row,['value','wakes'],Number.isFinite);
  optional(row,['at','startedAt','recordedAt'],instant);
  optional(row,['sleepKind'],value=>choice(value,['nap','night']));
  optional(row,['side'],value=>choice(value,['left','right','both']));
  optional(row,['reaction'],value=>choice(value,['none','mild','watch']));
  optional(row,['feedBefore'],value=>choice(value,Object.keys(sleepFeedOptions)));
  optional(row,['sleepHealth'],value=>choice(value,Object.keys(sleepHealthOptions)));
  optional(row,['bottle','formula'],isPlainObject);
  if(row.bottle){
    optional(row.bottle,['label'],isText);
    optional(row.bottle,['scoops'],Number.isFinite);
  }
  if(row.formula){
    optional(row.formula,['label'],isText);
    if(!isPlainObject(row.formula.per100)||!Object.values(row.formula.per100).every(Number.isFinite))throw Error('Invalid backup formula.');
  }
}

// A restored value of the wrong type would stop every screen that shows it from opening,
// so anything the app displays is checked before the current records are replaced.
function validateDisplayFields(state){
  for(const profile of state.profiles)optional(profile,['avatar','colour'],isText);
  for(const row of state.entries){
    validateChange(row);
    optional(row,['archived'],value=>typeof value==='boolean');
    optional(row,['revision'],Number.isSafeInteger);
    optional(row,['history'],Array.isArray);
    for(const change of row.history??[]){
      if(!isPlainObject(change)||!isPlainObject(change.previous))throw Error('Invalid backup history.');
      instant(change.at);
      optional(change,['action','by'],isText);
      validateChange(change.previous);
    }
  }
  for(const row of state.reminders){
    optional(row,['category','assignee','assigneeId','claimedBy'],isText);
    optional(row,['repeat'],value=>choice(value,['none','daily','weekly']));
    optional(row,['scheduledDue'],instant);
  }
  for(const row of state.doctors??[]){
    optional(row,['role','clinic','suburb','phone','website','notes','by','linkedAt'],isText);
    if(row.website&&new URL(row.website).protocol!=='https:')throw Error('Invalid backup link.');
  }
  for(const timer of [...Object.values(state.sleepTimers??{}),...Object.values(state.feedTimers??{})])validateChange(timer);
  for(const timer of Object.values(state.feedTimers??{}))choice(timer.kind,['breastfeed','pump']);
  optional(state,['memberAvatars','handoffSeen'],isPlainObject);
  if(!Object.values(state.memberAvatars??{}).every(isText))throw Error('Invalid backup avatar.');
  for(const seen of Object.values(state.handoffSeen??{})){
    if(!isPlainObject(seen))throw Error('Invalid backup checkpoint.');
    Object.values(seen).forEach(instant);
  }
}
