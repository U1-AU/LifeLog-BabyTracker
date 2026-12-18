import {stamp} from './domain.js';

export const quietDefaults={enabled:false,start:'22:00',end:'07:00'};
export const isClockTime=time=>typeof time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time);

export function inQuietHours(at,{enabled,start,end}){
  if(!enabled||start===end)return false;
  const time=stamp(at,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  return start<end?time>=start&&time<end:time>=start||time<end;
}

export function receivesReminder(item,me){
  if(item.claimedBy)return item.claimedBy===me?.id;
  if(item.assigneeId!==undefined)return item.assigneeId===null||item.assigneeId===me?.id;
  return !item.assignee||item.assignee==='Shared'||item.assignee===me?.name;
}
