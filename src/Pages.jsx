import {palettes} from './useAppearance.js';
import ConcernSupport from './ConcernSupport.jsx';
import {BrandMark} from './Identity.jsx';
import React,{lazy,Suspense,useEffect,useId,useRef,useState} from 'react';
import {Activity,ArrowRight,ArrowUpRight,Bell,CalendarDays,Check,ChevronRight,Database,Download,FileText,Footprints,History,ImageOff,KeyRound,LockKeyhole,Milk,Plus,Send,ShieldCheck,Sparkles,Upload,UsersRound} from 'lucide-react';
import {kinds,profileInfo,dateLabel,clock,guides} from './domain.js';
import {Avatar,Tile,Empty} from './ui.jsx';
import {answer} from './assistant.js';
import ReminderSettings from './ReminderSettings.jsx';
import Timeline from './Timeline.jsx';

const Pregnancy=lazy(()=>import('./Pregnancy.jsx'));
const Report=lazy(()=>import('./Report.jsx'));
const SleepSounds=lazy(()=>import('./SleepSounds.jsx'));
const SleepTracker=lazy(()=>import('./SleepTracker.jsx'));
const HealthVisits=lazy(()=>import('./HealthVisits.jsx'));
const DeviceSimulator=lazy(()=>import('./DeviceSimulator.jsx'));
const Catalogue=lazy(()=>import('./FeedingTools.jsx').then(module=>({default:module.Catalogue})));
const Devices=lazy(()=>import('./FeedingTools.jsx').then(module=>({default:module.Devices})));
const FeedingLab=lazy(()=>import('./FeedingTools.jsx').then(module=>({default:module.FeedingLab})));
const stageGuide={Pregnancy:'Keep your appointment questions and movement observations together.',Newborn:'Keep feeds, sleep, nappy changes and health visits together for your newborn check-ups.',Baby:'Record new skills, feeding changes and measurements as your baby grows.',Toddler:'Capture first words, play and everyday routines to share at care visits.',Child:'Keep school milestones, health appointments and activity notes in one place.',Teen:'Discuss privacy and consent together before adding adolescent care notes.',Adult:'Review consent and access with the adult before continuing a shared record.'};
function GrowthChart({points,min,max,onSelect,current,metric}){
  const fillId=useId();
  const plotted=points.map(({x,y})=>x+','+y).join(' ');
  const precision=metric==='weight'?2:1;
  return <figure className="growth-figure">
    <figcaption className="contextline">Caregiver-recorded {metric}</figcaption>
    <svg className="growthchart" viewBox="0 0 600 190" role="img" aria-label={'Recorded '+metric+' over time'}>
      <defs><linearGradient id={fillId} x2="0%" y2="100%"><stop offset="0%" stopColor="currentColor" stopOpacity=".24"/><stop offset="100%" stopColor="currentColor" stopOpacity=".03"/></linearGradient></defs>
      {[0,1,2,3].map(i=><g key={i}><line x1="43" y1={31+44*i} x2="580" y2={31+44*i}/><text x="2" y={35+44*i}>{(max-(max-min)*i/3).toFixed(precision)}</text></g>)}
      <polygon points={points[0].x+',163 '+plotted+' '+points.at(-1).x+',163'} fill={'url(#'+fillId+')'}/>
      <polyline points={plotted} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/>
      {points.map(({x,y,entry})=><circle key={entry.id} cx={x} cy={y} r={current.id===entry.id?6:4.5}
        aria-hidden="true" onClick={()=>onSelect(entry.id)}>
        <title>{dateLabel(entry.at)} · {entry.value} {kinds[metric].unit}</title>
      </circle>)}
    </svg>
    <div className="spread contextline"><span>{dateLabel(points[0].entry.at)}</span>{points.length>1&&<span>{dateLabel(points.at(-1).entry.at)}</span>}</div>
    <label>Inspect measurement<select value={current.id} onChange={event=>onSelect(event.target.value)}>
      {points.map(({entry})=><option key={entry.id} value={entry.id}>{dateLabel(entry.at)} · {entry.value} {kinds[metric].unit}</option>)}
    </select></label>
  </figure>;
}

function Growth({p,entries,canEdit,add}){
  const [metric,setMetric]=useState('weight');
  const [selected,setSelected]=useState(null);
  const measurements=entries.filter(entry=>entry.type===metric).reverse();
  const current=measurements.find(entry=>entry.id===selected)||measurements.at(-1);
  const info=profileInfo(p);
  const values=measurements.map(entry=>entry.value);
  const low=values.length?Math.min(...values):0;
  const high=values.length?Math.max(...values):1;
  const pad=Math.max((high-low)*.2,metric==='weight'?.02:.2);
  const min=Math.max(0,low-pad),max=high+pad;
  const start=Date.parse(measurements[0]?.at);
  const elapsed=Date.parse(measurements.at(-1)?.at)-start;
  const points=measurements.map(entry=>({
    x:elapsed>0?45+525*(Date.parse(entry.at)-start)/elapsed:307,
    y:163-132*(entry.value-min)/(max-min),entry,
  }));
  const latestWeight=entries.find(e=>e.type==='weight');
  const latestHeight=entries.find(e=>e.type==='height');
  return <div className="stack">
    <section className="card growth-overview">
      <div className="growth-hero-main">
        <Avatar id={p.avatar||(p.kind==='pregnancy'?'moon':'bear')}/>
        <div><span className="pill">{info.stage}</span><h2>{p.name}</h2><p className="contextline">{info.age} · {p.kind==='pregnancy'?'Due':'Born'} {dateLabel(p.date)}</p></div>
      </div>
      {(latestWeight||latestHeight)&&<div className="growth-kpis">
        {latestWeight&&<div className="growth-kpi kpi-mint"><small>Latest weight</small><strong>{latestWeight.value} kg</strong></div>}
        {latestHeight&&<div className="growth-kpi kpi-blue"><small>Latest height</small><strong>{latestHeight.value} cm</strong></div>}
      </div>}
    </section>
    <div className="guidance-banner static-banner">
      <span className="guidance-ic" aria-hidden="true"><Sparkles size={16}/></span>
      <span className="guidance-copy"><strong>The app adapts as {p.name.split(' ')[0]} grows</strong><small>Your tools, guidance and dashboards update automatically for each stage.</small></span>
    </div>
    <section className="card stack growth-panel">
      <div className="spread"><SectionHeading icon={Footprints} title="Growth chart"/>
        <div className="seg" role="group" aria-label="Growth measurement">
          {['weight','height'].map(key=><button aria-pressed={metric===key} className={metric===key?'sel':''} key={key} onClick={()=>{setMetric(key);setSelected(null);}}>{kinds[key].label}</button>)}
        </div>
      </div>
      {current?<><div className="growth-reading"><div className="bigvalue">{current.value} <small>{kinds[metric].unit}</small></div>
        <p className="contextline">{dateLabel(current.at)} · measured {kinds[metric].label.toLowerCase()}</p></div>
        <GrowthChart {...{points,min,max,metric,current}} onSelect={setSelected}/>
      </>:<Empty>Record a measurement to start this chart.</Empty>}
      {canEdit&&<button className="btn" onClick={()=>add(metric)}><Plus size={15}/>Add measurement</button>}
    </section>
    <section className="card stack growth-care-card"><h2>{info.stage} care</h2><p>{stageGuide[info.stage]}</p>
      <p className="contextline">Age determines the stage shown. Growth values come from dated measurements. A clinician can assess development and interpret growth.</p>
      <a href={p.kind==='pregnancy'?guides.pregnancy:guides.parent} rel="noreferrer" target="_blank" className="link">Australian family guidance <ArrowUpRight size={14}/></a>
    </section>
  </div>;
}
function SectionHeading({icon,colour='violet',title,children}){
  return <div className="section-heading">
    <Tile icon={icon} colour={colour}/>
    <h2>{title}</h2>
    {children}
  </div>;
}

function Planner({reminders,openRem,tick,state}){
  const [done,setDone]=useState(false);
  const [cat,setCat]=useState('All');
  const catGroups={
    All:()=>true,
    Feeding:r=>r.category==='Feeding',
    Health:r=>['Health','Medication','Vaccination','Appointment'].includes(r.category),
    Tasks:r=>!['Feeding','Health','Medication','Vaccination','Appointment'].includes(r.category),
  };
  const statusRows=reminders.filter(reminder=>reminder.done===done);
  const rows=statusRows.filter(catGroups[cat]||catGroups.All);
  const counts=reminders.reduce((acc,row)=>{
    acc[row.done?'complete':'upcoming']++;
    return acc;
  },{upcoming:0,complete:0});
  const dueCount=reminders.filter(r=>!r.done&&Date.parse(r.due)<=tick).length;
  return <section className="card stack planner-panel">
    <div className="spread">
      <SectionHeading icon={Bell} title="Family reminders">{dueCount>0&&<span className="pill planner-due">{dueCount} due</span>}</SectionHeading>
      <div className="seg" role="group" aria-label="Reminder status">
        <button className={!done?'sel':''} aria-pressed={!done} onClick={()=>setDone(false)}>Upcoming <span aria-hidden="true">{counts.upcoming}</span></button>
        <button className={done?'sel':''} aria-pressed={done} onClick={()=>setDone(true)}>Completed <span aria-hidden="true">{counts.complete}</span></button>
      </div>
    </div>
    <div className="planner-cat-tabs" role="group" aria-label="Reminder categories">
      {['All','Feeding','Health','Tasks'].map(name=><button key={name} type="button" aria-pressed={cat===name} className={cat===name?'pill sim-jump active':'pill sim-jump'} onClick={()=>setCat(name)}>{name}</button>)}
    </div>
    <p className="contextline">Reminder alerts appear while LifeLog is open. Times use Melbourne time.</p>
    <div className="planner-list">
      {rows.map(reminder=>{
        const claimant=state.members.find(person=>person.id===reminder.claimedBy);
        const due=!reminder.done&&Date.parse(reminder.due)<=tick;
        const catSlug=(reminder.category||'task').toLowerCase();
        return <button className={'profileChoice planner-item planner-cat-'+catSlug} onClick={()=>openRem(reminder)} key={reminder.id}>
          <Tile icon={reminder.done?Check:Bell} colour={reminder.done?'mint':'violet'}/>
          <span><strong>{reminder.title}</strong><small>{reminder.category} · {dateLabel(reminder.due)} · {clock(reminder.due)} · {claimant?'Claimed by '+claimant.name:reminder.assignee}</small></span>
          {due&&<span className="pill planner-due">Due</span>}
          <ChevronRight size={16}/>
        </button>;
      })}
    </div>
    {!rows.length&&<Empty>No {done?'completed':'upcoming'} reminders.</Empty>}
  </section>;
}
function CalmBreathBubble(){
  const [active,setActive]=useState(false);
  const [sec,setSec]=useState(0);
  useEffect(()=>{
    if(!active){setSec(0);return;}
    const id=setInterval(()=>setSec(s=>(s+1)%19),1000);
    return ()=>clearInterval(id);
  },[active]);
  const phase=sec<4?['Breathe in gently',4-sec,'inhale']:sec<11?['Hold softly',11-sec,'hold']:['Breathe out slowly',19-sec,'exhale'];
  return <div className="breath-widget">
    <div className={'breath-orb '+(active?'is-running is-'+phase[2]:'')} aria-live="polite">
      <span>{active?phase[1]+'s':'4-7-8'}</span>
    </div>
    <div className="breath-copy">
      <strong>{active?phase[0]:'Parent calm breath reset'}</strong>
      <small>An unhurried 4-7-8 breath rhythm when caregiving feels heavy. PANDA support: 1300 726 306.</small>
    </div>
    <button type="button" className="btn" aria-pressed={active} onClick={()=>setActive(!active)}>{active?'Pause breath':'Start breathing'}</button>
  </div>;
}

function Assistant({p,entries,reminders,openEntry,openRem,add,go,canEdit}){
  const [chat,setChat]=useState([]),[q,setQ]=useState(''),end=useRef();
  function submit(question){
    if(!question.trim())return;
    setChat(previous=>[...previous,{q:question,...answer(question,p,entries,reminders)}].slice(-20));
    setQ('');
  }
  useEffect(()=>{if(chat.length)end.current?.scrollIntoView({block:'nearest'});},[chat]);
  return <section className="card stack assistant">
    <div className="market-banner assistant-hero">
      <BrandMark/>
      <h2>Ask about {p.name.split(' ')[0]}’s care</h2>
      <p>Look up a logged feed, recap the week or find an Australian health resource.</p>
    </div>
    <ConcernSupport key={p.id}/>
    <CalmBreathBubble/>
    <div className="assistant-prompts" role="group" aria-label="Suggested questions">{['Summarise today’s log','When was the last feed?','Summarise sleep in the last 7 days','Help me prepare for a visit','I feel overwhelmed'].map(prompt=><button key={prompt} className="btn assistant-prompt-chip" onClick={()=>submit(prompt)}>{prompt}</button>)}</div>
    <div className="chat" aria-live="polite">{chat.map((message,i)=>{
      const records=(message.recordIds||[]).map(id=>entries.find(row=>row.id===id)).filter(Boolean);
      const reminder=reminders.find(row=>row.id===message.reminderId);
      return <React.Fragment key={i}><p className="question">{message.q}</p>
      <div className="answer"><Sparkles size={15}/><div>{message.basis&&<small className="assistant-basis">{message.basis}</small>}<p>{message.text}</p>
        {message.url&&<a href={message.url} target="_blank" rel="noreferrer">{message.sourceName||'Read the Australian source'} ↗</a>}
        {records.length>0&&<div className="assistant-records"><small>{message.matchedRecords>records.length?'Recent records used':'Records used'}</small>{records.map(row=><button className="link" key={row.id} onClick={()=>openEntry(row)}>{kinds[row.type].title} · {dateLabel(row.at)} · {clock(row.at)} <ArrowRight size={14}/></button>)}</div>}
        {reminder&&<button className="link" onClick={()=>openRem(reminder)}>Open {reminder.title} <ArrowRight size={14}/></button>}
      </div></div>
    </React.Fragment>;})}<div ref={end}/></div>
    <div className="assistant-actions" role="group" aria-label="Quick care shortcuts">
      <button type="button" className="btn" onClick={()=>canEdit?add('feed'):go('Feeding lab')}><Milk size={15}/>Log Feed</button>
      <button type="button" className="btn" onClick={()=>canEdit?add('symptom'):go('Daily log')}><Activity size={15}/>Log Symptom</button>
      <button type="button" className="btn" onClick={()=>go('Care planner')}><CalendarDays size={15}/>Set Reminder</button>
      <button type="button" className="btn" onClick={()=>go('Health reports')}><FileText size={15}/>View Report</button>
    </div>
    <form onSubmit={e=>{e.preventDefault();submit(q);}} className="ask">
      <input aria-label="Assistant question" value={q} maxLength={400} onChange={e=>setQ(e.target.value)} placeholder="Ask a parenting or log question…"/>
      <button className="primary" aria-label="Send question" disabled={!q.trim()}><Send size={16}/></button>
    </form>
    <p className="contextline">Questions stay on this device and clear when you leave. For health advice call <a href="tel:1800022222">healthdirect on 1800 022 222</a>. In an emergency call <a href="tel:000">000</a>.</p>
  </section>;
}
function Team({state,setModal,owner}){
  return <section className="card stack team-panel">
    <div className="spread">
      <SectionHeading icon={UsersRound} title="Your care team"/>
      {owner&&<button className="btn" onClick={()=>setModal({kind:'member'})}><Plus size={15}/>Add caregiver</button>}
    </div>
    <ul className="team-roster">
      {state.members.map(member=>{
        const isMe=member.id===state.me.id;
        const scopeLabel=Array.isArray(member.allowedProfiles)
          ? member.allowedProfiles.map(id=>state.profiles.find(p=>p.id===id)?.name).filter(Boolean).join(', ')||'Scoped profiles'
          : 'All household profiles';
        return <li key={member.id} className="team-member">
          <Avatar id={state.memberAvatars?.[member.id]||(member.role==='owner'?'star':member.role==='editor'?'owl':'moon')}/>
          <div><strong>{member.name}</strong><small>{isMe?'Signed in as you · ':''}{scopeLabel}</small></div>
          <span className={'pill team-role role-'+member.role}>{member.role}</span>
          {owner&&member.role!=='owner'&&<button className="link" onClick={()=>setModal({kind:'revoke',id:member.id,name:member.name})}>Revoke</button>}
        </li>;
      })}
    </ul>
    <p className="contextline">Viewers read reports and logs. Editors also record care and manage reminders. Owners manage profiles, profile scoping and access across the family.</p>
  </section>;
}

function Privacy({setModal,owner}){
  const [auditEvents,setAuditEvents]=useState(null);
  const [auditError,setAuditError]=useState('');
  const protections=[
    [Database,'Encrypted records','Family records and caregiver names use authenticated AES-256-GCM encryption on the local server (LIFELOG_KEY_PATH supports separate key storage).'],
    [ImageOff,'No family media','LifeLog does not accept child photo or video uploads. When live product scanning is enabled, frames are processed on the device without saving photos.'],
    [ShieldCheck,'Private assistant','Questions stay in browser memory. No advertising, analytics or family-data training.'],
  ];
  async function loadAudit(){
    setAuditError('');
    try{
      const r=await fetch('/api/audit',{cache:'no-store'});
      const data=await r.json();
      if(!r.ok)throw Error(data.error||'Audit log unavailable.');
      setAuditEvents(data.events);
    }catch(e){setAuditError(e.message);}
  }
  return <div className="stack">
    <section className="card stack privacy-panel">
      <div className="spread"><SectionHeading icon={ShieldCheck} colour="mint" title="Workspace protection"/><span className="pill linked-badge">AES-256-GCM Active</span></div>
      <div className="protection-grid">{protections.map(([Icon,title,description])=>
        <div className="protection-card" key={title}><Tile icon={Icon} colour="mint"/><h3>{title}</h3><p>{description}</p></div>
      )}</div>
    </section>
    <section className="card stack">
      <SectionHeading icon={LockKeyhole} title="Access controls &amp; encrypted backups"/>
      <p>Use your key to reopen this family on an authorised browser. Owners can export or restore passphrase-wrapped AES-256-GCM backups.</p>
      <div className="wrap">
        {owner&&<button className="btn" onClick={()=>setModal({kind:'key'})}><KeyRound size={15}/>Manage owner key</button>}
        <button className="btn" onClick={()=>setModal({kind:'lock'})}><LockKeyhole size={15}/>Lock workspace</button>
        {owner&&<button className="btn" onClick={()=>setModal({kind:'backup'})}><Download size={15}/>Export encrypted backup</button>}
        {owner&&<button className="btn" onClick={()=>setModal({kind:'restore'})}><Upload size={15}/>Restore backup</button>}
        {owner&&<button className="btn" onClick={loadAudit}><History size={15}/>Security audit log</button>}
      </div>
      {auditError&&<p role="alert" className="error">{auditError}</p>}
      {auditEvents&&<div className="stack">
        <h3>Recent security events ({auditEvents.length})</h3>
        {!auditEvents.length?<Empty>No security events recorded yet.</Empty>:auditEvents.slice(0,20).map(ev=>
          <div key={ev.id} className="reportrow"><small>{dateLabel(ev.at)} {clock(ev.at)}</small><b>{ev.action}</b><span>{ev.detail}</span><small>{ev.actor}</small></div>
        )}
      </div>}
    </section>
  </div>;
}
function Appearance({preferences}){
  const {dark,setDark,motion,setMotion,palette,setPalette}=preferences;
  return <section className="card stack appearance-controls">
    <div className="appearance-row">
      <div><h2>Colour theme</h2><p className="contextline">Applies on this device.</p></div>
      <div className="seg" role="group" aria-label="Colour theme">
        <button type="button" className={dark?'':'sel'} aria-pressed={!dark} onClick={()=>setDark(false)}>Light</button>
        <button type="button" className={dark?'sel':''} aria-pressed={dark} onClick={()=>setDark(true)}>Dark</button>
      </div>
    </div>
    <fieldset className="palette-picker">
      <legend>Animated theme</legend>
      <div className="palette-options">
        {palettes.map(({id,label,detail})=><label className="palette-option" key={id} data-swatch={id}>
          <input type="radio" name="palette" value={id} checked={palette===id} onChange={()=>setPalette(id)}/>
          <span className="palette-swatch" aria-hidden="true"><i/><i/><i/></span>
          <span><strong>{label}</strong><small>{detail}</small></span>
        </label>)}
      </div>
    </fieldset>
    <label className="appearance-row">
      <span><strong>Interface animation</strong><small>Movement follows your device’s reduced-motion setting.</small></span>
      <input type="checkbox" checked={motion} onChange={event=>setMotion(event.target.checked)}/>
    </label>
  </section>;
}

const pages={
  'Daily log':Timeline,
  'Growth & profile':Growth,
  'Pregnancy studio':Pregnancy,
  'Health reports':Report,
  'LifeLog assistant':Assistant,
  'Care team':Team,
  'Privacy & access':Privacy,
  Appearance,
  'Feeding lab':FeedingLab,
  'Baby catalogue':Catalogue,
  'Connected devices':Devices,
  'Sleep tracker':SleepTracker,
  'Sleep sounds':SleepSounds,
  'Health visits':HealthVisits,
  'iPhone & Android sim':DeviceSimulator,
};

export default function Pages(props){
  if(props.page==='Care planner'){
    return <div className="stack"><Planner {...props}/><ReminderSettings alerts={props.alerts}/></div>;
  }
  const Page=pages[props.page];
  return Page?<Suspense fallback={<p className="contextline" role="status">Opening view…</p>}><Page {...props}/></Suspense>:null;
}
