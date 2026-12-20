import React,{useRef,useState} from 'react';
import {ArrowRight,ChevronRight,Heart,RefreshCw} from 'lucide-react';
import {clock,dateLabel} from './domain.js';
import {Tile} from './ui.jsx';
import {TimelineRows} from './Timeline.jsx';

export default function CareHandoff({p,state,entries,reminders,openEntry,openRem,go,tick,refresh,toast,mutate,canEdit}) {
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  const seen=state.handoffSeen?.[p.id];
  const cutoff=seen||new Date(tick-8*3600000).toISOString();
  const changedAt=row=>row.history?.at(-1)?.at||row.recordedAt||row.at;
  const changes=entries.filter(row=>!row.archived&&changedAt(row)>cutoff).sort((a,b)=>changedAt(b).localeCompare(changedAt(a)));
  const feed=entries.find(row=>row.type==='feed'||row.type==='breastfeed');
  const sleep=state.sleepTimers?.[p.id];
  const next=reminders.filter(row=>!row.done).sort((a,b)=>a.due.localeCompare(b.due))[0];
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
    <div className="handoff-overview" aria-label="At the handover">
      <div><small>Latest feed</small>{feed?<button className="link" onClick={()=>openEntry(feed)}>{feed.value} {feed.type==='feed'?'mL':'min'} · {clock(feed.at)}</button>:<strong>No feed logged</strong>}</div>
      <div><small>Sleep timer</small>{sleep?<button className="link" onClick={()=>go('Sleep tracker')}>Since {clock(sleep.at)}</button>:<strong>No active timer</strong>}</div>
      <div><small>Next reminder</small>{next?<button className="link" onClick={()=>openRem(next)}>{next.title}</button>:<strong>Nothing scheduled</strong>}</div>
    </div>
    <div className="handoff-summary"><h3>{seen?'Since you last checked':'Last 8 hours'}</h3>
      <p className="contextline">{changes.length?changes.length+' care '+(changes.length===1?'update':'updates'):'You’re caught up.'}{seen&&' · Checked '+dateLabel(seen)+' at '+clock(seen)}</p>
      {changes[0]&&<button className="handoff-latest" onClick={()=>openEntry(changes[0])}>
        <Tile type={changes[0].type}/><span><small>Most recent update</small><strong>{changes[0].type==='feed'?changes[0].value+' mL bottle':changes[0].type==='breastfeed'?'Breastfeed':changes[0].type==='sleep'?'Sleep':changes[0].type==='nappy'?'Nappy change':changes[0].type}</strong><small>{clock(changedAt(changes[0]))}{changes[0].by?' · '+changes[0].by:''}</small></span><ChevronRight size={15}/>
      </button>}
      <TimelineRows entries={changes.slice(0,3)} openEntry={openEntry} showDate/>
      {changes.length>3&&<button className="link" onClick={()=>go('Daily log')}>Open full timeline <ArrowRight size={14}/></button>}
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

