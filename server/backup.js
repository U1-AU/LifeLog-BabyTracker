import {kinds} from '../src/domain.js';
import {choice,date,instant,str} from './validation.js';

export const BACKUP_VERSION = 'lifelog-backup-v1';
export const RESTORE_BODY_LIMIT = 64 * 1024 * 1024;

export function restoreEnvelope(backup) {
  if(!backup||backup.version!==BACKUP_VERSION)throw Error('Unsupported backup version.');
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

export function validateBackupState(state) {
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
