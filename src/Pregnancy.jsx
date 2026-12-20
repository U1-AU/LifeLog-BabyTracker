import {GrowthRings} from './Identity.jsx';
import React,{useState,useEffect} from 'react';import {Orbit,Timer,Footprints,Plus,ArrowUpRight,CalendarDays,ArrowRight,BookOpen,HeartHandshake} from 'lucide-react';
import {ActivityRow,Empty,Tile} from './ui.jsx';import {profileInfo,dateLabel,dayDiff,localDay} from './domain.js';
import {australianAntenatalWeek,sizeComparison} from './pregnancyReference.js';
import PregnancyPlan from './PregnancyPlan.jsx';
import DevelopmentExplorer from './DevelopmentExplorer.jsx';
import {loadAccountPlan,PREGNANCY_ADDON,saveAccountPlan} from './accountPlans.js';
import {formatLocalPrice,loadLocalePrefs} from './regionConfig.js';
function PregnancyPlanning({p,entries,reminders,canEdit,setModal,openEntry,openRem,go}){
 const days=dayDiff(p.date,localDay());
 const tasks=reminders.filter(row=>row.category==='Task'||row.category==='Appointment');
 return <div className="columns flush">
   <section className="card stack">
     <div className="control-label"><Tile icon={CalendarDays} colour="blue"/><h2>Appointments & preparation</h2></div>
     <p>{days>0?days+' days until the estimated due date':days===0?'Today is the estimated due date':'Estimated due date passed '+(-days)+' days ago'}</p>
     {tasks.length?tasks.map(row=><button className="profileChoice" key={row.id} onClick={()=>openRem(row)}><span>{row.done?'✓':'○'}</span><span><strong>{row.title}</strong><small>{row.category} · {dateLabel(row.due)}</small></span></button>):<Empty>No appointments or preparation tasks yet.</Empty>}
     {canEdit&&<div className="wrap">
       <button className="btn" onClick={()=>setModal({kind:'reminder',category:'Appointment',title:'Antenatal appointment'})}>Plan an appointment</button>
       <button className="btn" onClick={()=>setModal({kind:'reminder',category:'Task',title:'Pack hospital bag'})}>Add a preparation task</button>
     </div>}
     <a className="link" href="https://www.pregnancybirthbaby.org.au/pregnancy/antenatal-care-and-tests/antenatal-care-during-your-pregnancy" target="_blank" rel="noreferrer">Australian antenatal care guide <ArrowUpRight size={14}/></a>
   </section>
   <section className="card stack">
     <div className="control-label"><Tile icon={HeartHandshake} colour="rose"/><h2>Maternal care & pregnancy journal</h2></div>
     <p className="contextline">Maternal observations, symptoms, appointment questions and birth preferences stay separate from fetal population figures.</p>
     {entries.slice(0,4).map(row=><ActivityRow key={row.id} entry={row} open={openEntry} showDate/>)}
     {!entries.length&&<Empty>No journal entries yet.</Empty>}
     <div className="wrap">
       {canEdit&&<><button className="btn" onClick={()=>setModal({kind:'entry',type:'note'})}>Add journal note</button><button className="btn" onClick={()=>setModal({kind:'entry',type:'symptom'})}>Track symptoms</button></>}
       <button className="link" onClick={()=>go('Daily log')}>Open full journal</button>
     </div>
   </section>
 </div>;
}
export default function Pregnancy({p,state,selectProfile,owner,setModal,canEdit,go,entries,reminders,openEntry,openRem}){
 const info=profileInfo(p),[week,setWeek]=useState(Math.min(42,info.week||24)),[moves,setMoves]=useState(0),[start,setStart]=useState(null),[elapsed,setElapsed]=useState(0);
 const [plan,setPlan]=useState(()=>loadAccountPlan());
 const locale=loadLocalePrefs();
 useEffect(()=>{if(!start)return;const update=()=>setElapsed(Math.floor((Date.now()-start)/1000));update();const i=setInterval(update,500);return()=>clearInterval(i);},[start]);
 const active=p.kind==='pregnancy';
 const profiles=state.profiles.filter(f=>f.kind==='pregnancy');
 const antenatal=australianAntenatalWeek(week);
 const sizeGuide=sizeComparison(week);
 return <div className="studio-stack pregnancy-studio">
   <section className="pregnancy-opening studio-reveal">
     <div className="pregnancy-opening-copy">
       <span className="studio-kicker"><Orbit size={15}/> {active?'Pregnancy journal':'Pregnancy development'}</span>
       <h2>{active?p.name:'Week by week'}</h2>
       <p>{active?info.age+' · Due '+dateLabel(p.date):'Explore development in 3D, or open a pregnancy profile to keep a journal and plan appointments.'}</p>
       <div className="pregnancy-reference-tags wrap">
         <span className="pregnancy-size-pill">{sizeGuide.trimester}</span>
         <span className="pregnancy-size-pill is-analogy">Illustrative size: {sizeGuide.label}</span>
       </div>
       {!active&&<div className="pregnancy-profile-links">
         {profiles.map(f=><button key={f.id} className="profileChoice" onClick={()=>selectProfile(f.id)}><Tile icon={BookOpen} colour="violet"/><span><strong>{f.name}</strong><small>{profileInfo(f).age}</small></span><ArrowRight size={16}/></button>)}
         {owner&&<button className="btn" onClick={()=>setModal({kind:'profile',profileKind:'pregnancy'})}><Plus size={15}/>Add pregnancy profile</button>}
       </div>}
     </div>
     <div className="gestation-display" aria-hidden="true">
       <GrowthRings/>
       <div className="gestation-display-copy">
         <small>Week in view</small><b key={week}>{week}</b>
         <span className="gestation-progress" style={{'--gestation-progress':week/42*100+'%'}}/>
       </div>
     </div>
   </section>
   <DevelopmentExplorer p={active?p:null} week={week} setWeek={setWeek} currentWeek={info.week}/>
   <section className="card spread" style={{gap:12,flexWrap:'wrap'}}>
     <div><strong>{PREGNANCY_ADDON.name} · {formatLocalPrice(PREGNANCY_ADDON.audMonthly,locale.country)}/mo preview</strong><p className="contextline">{(plan.tier==='complete'||plan.pregnancyPlus)?'Active in your local Family preview — week-by-week 3D Explorer, Antenatal Plan & Contraction Timer unlocked.':'Enable Pregnancy+ preview for full interactive pregnancy tools (local preview only).'}</p></div>
     <button type="button" className="btn" aria-pressed={plan.tier==='complete'||plan.pregnancyPlus} onClick={()=>{const next={...plan,pregnancyPlus:!plan.pregnancyPlus};setPlan(next);saveAccountPlan(next);}}>{plan.tier==='complete'?'Included in Bundle':plan.pregnancyPlus?'Pregnancy+ Active':'Activate Pregnancy+ Preview'}</button>
   </section>
   <section className="card stack antenatal-panel">
     <div className="spread"><div><small className="eyedate">Australian antenatal guidance · Week {week}</small><h2>{antenatal.title}</h2></div>
       <a className="link" href={antenatal.sourceUrl} target="_blank" rel="noreferrer">{antenatal.sourceName} <ArrowUpRight size={14}/></a>
     </div>
     <ul style={{margin:0,paddingLeft:18,display:'grid',gap:6}}>{antenatal.checks.map(item=><li key={item}>{item}</li>)}</ul>
     <p className="contextline">General Australian pregnancy guide for discussion with your midwife or GP — not individual medical advice.</p>
   </section>
   {active&&<>
 <PregnancyPlanning {...{p,entries,reminders,canEdit,setModal,openEntry,openRem,go}}/>
 <PregnancyPlan key={p.id} {...{p,canEdit,setModal}}/>
 <div className="columns flush"><section className="card stack"><Tile icon={Footprints} colour="rose"/><h2>Movement journal</h2><p>Count the movements you notice during this session.</p><strong className="bigvalue">{moves}</strong><div className="wrap">{canEdit&&<><button className="btn" onClick={()=>setMoves(m=>m+1)}>Count movement</button><button className="link" disabled={!moves} onClick={()=>{setModal({kind:'entry',type:'kick',value:moves});}}>Review & log</button><button className="link" onClick={()=>setMoves(0)}>Reset count</button></>}</div></section><section className="card stack"><Tile icon={Timer} colour="violet"/><h2>Contraction timer</h2><p>Record the elapsed time for a single contraction.</p><strong className="bigvalue">{elapsed}s</strong>{canEdit&&<button className="btn" onClick={()=>{if(start){const sec=Math.max(1,Math.round((Date.now()-start)/1000));setElapsed(sec);setStart(null);setModal({kind:'entry',type:'contraction',value:sec});}else{setElapsed(0);setStart(Date.now());}}}>{start?'Stop & review':'Start timer'}</button>}</section></div><section className="card stack"><h2>Pregnancy care</h2><p>For concerns about movements or contractions, contact your maternity care team promptly. Journal counts do not assess wellbeing.</p><div className="wrap"><button className="btn" onClick={()=>go('Care planner')}>Open care planner</button>{owner&&<button className="btn" onClick={()=>setModal({kind:'birth'})}>Record birth</button>}</div></section></>}
 </div>;
}
