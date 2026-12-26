import {randomUUID} from 'node:crypto';

const auditLimit=1000;

export function recordAudit(state,actor,action,detail){
  state.audit??=[];
  state.audit.push({id:randomUUID(),at:new Date().toISOString(),actor,action,detail});
  if(state.audit.length>auditLimit)state.audit=state.audit.slice(-auditLimit);
}

// Earlier releases stored the whole signed-in member, including session values,
// as the actor of profile changes. Keep the event and drop everything but the name.
export function scrubAudit(state){
  let changed=false;
  for(const event of state.audit??[]){
    if(typeof event.actor!=='string'){
      event.actor=typeof event.actor?.name==='string'?event.actor.name:'Unknown caregiver';
      changed=true;
    }
    if(typeof event.detail!=='string'){
      event.detail=event.action==='PROFILE_DELETED'?'Deleted a family profile':'Updated a family profile';
      changed=true;
    }
  }
  return changed;
}
