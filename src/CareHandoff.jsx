import {handoffUpdates} from './handoff.js';
import React,{useRef,useState} from 'react';
import {ArrowRight,ChevronRight,Heart,RefreshCw} from 'lucide-react';
import {clock,dateLabel} from './domain.js';
import {Tile} from './ui.jsx';
import {TimelineRows} from './Timeline.jsx';

export default function CareHandoff({p,state,entries,reminders,openEntry,openRem,go,tick,refresh,toast,mutate,canEdit}) {
  const [expanded,setExpanded]=useState(false);
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  const seen=state.handoffSeen?.[p.id];
  const changes=handoffUpdates(entries,seen,tick);
  const tasks=reminders.filter(row=>row.category==='Task'&&!row.done);
  async function run(task,message){
    if(pending.current)return;
    pending.current=true;
    setBusy(true);
    try{await task();toast(message);}catch(error){toast(error.message);}
    finally{pending.current=false;setBusy(false);}
  }
  return <section className="card handoff">
    <div className="handoff-heading"><span><Heart size={15}/></span><h2>Care handoff</h2>
      <strong className="handoff-count" aria-label={changes.length+' care updates since last check'}>{changes.length} new</strong>
      <button aria-label="Refresh care handoff" className="iconbtn" disabled={busy} onClick={()=>run(refresh,'Care handoff updated')}><RefreshCw size={15}/></button>
    </div>
    <div className="handoff-summary"><h3>{seen?'Since you last checked':'Last 8 hours'}</h3>
      <p className="contextline">{changes.length?changes.length+' care '+(changes.length===1?'update':'updates'):'You’re caught up.'}{seen&&' · Checked '+dateLabel(seen)+' at '+clock(seen)}</p>
      <TimelineRows entries={expanded?changes:changes.slice(0,3)} openEntry={openEntry} showDate/>
      {changes.length>3&&<button className="link" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Show fewer updates':'Review all '+changes.length+' updates'}</button>}
      <button className="btn" disabled={busy||!changes.length} onClick={()=>run(
        ()=>mutate('handoff-seen',{profile:p.id,through:state.serverAt}),'Handoff marked as checked')}>Mark as checked</button>
    </div>
    <div className="handoff-tasks"><h3>Open tasks</h3>
      {tasks.length?tasks.slice(0,3).map(row=>{
        const claimant=state.members.find(person=>person.id===row.claimedBy);
        return <div className="handoff-task-row" key={row.id}><button className="plannerrow" onClick={()=>openRem(row)}><Tile type="milestone"/><span>
          <strong>{row.title}</strong><small>{claimant?'Claimed by '+claimant.name:'Available to claim'}</small>
        </span><ChevronRight size={14}/></button>
          {canEdit&&!claimant&&<button className="btn" disabled={busy} aria-label={'Claim '+row.title}
            onClick={()=>run(()=>mutate('task-claim',{profile:p.id,id:row.id,due:row.due}),'Task claimed')}>Claim</button>}
        </div>;
      }):<p className="contextline">No open tasks.</p>}
      <button className="link" onClick={()=>go('Care planner')}>Open care planner <ArrowRight size={14}/></button>
    </div>
  </section>;
}

