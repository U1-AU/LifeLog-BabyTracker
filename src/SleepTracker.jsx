import React,{useEffect,useState} from 'react';
import {ArrowRight,MoonStar,Headphones} from 'lucide-react';
import {ActivityRow,AsyncForm,Empty,Tile} from './ui.jsx';
import SleepStudioNav from './SleepStudioNav.jsx';
import {clock,duration,localDay,shiftDay,dateLabel,sleepFeedOptions,sleepHealthOptions,sleepMinutesOnDay,sleepSummaryParts} from './domain.js';

export default function SleepTracker({p,state,entries,canEdit,mutate,openEntry,add,go}){
  const timer=state.sleepTimers?.[p.id];
  const [now,setNow]=useState(Date.now());
  const [category,setCategory]=useState('all');
  const [selectedDay,setSelectedDay]=useState(null);
  useEffect(()=>{
    if(!timer)return;
    setNow(Date.now());
    const tick=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(tick);
  },[timer?.id]);
  const elapsed=timer?Math.max(0,Math.floor((now-Date.parse(timer.at))/1000)):0;
  const naps=entries.filter(e=>e.type==='sleep'&&(category==='all'||e.sleepKind===category));
  const day=localDay();
  const daily=Array.from({length:7},(_,i)=>{
    const date=shiftDay(day,i-6);
    const minutes=naps.reduce((sum,e)=>sum+sleepMinutesOnDay(e,date),0);
    return {date,minutes};
  });
  const max=Math.max(1,...daily.map(d=>d.minutes));
  const selected=daily.find(row=>row.date===selectedDay)??daily.at(-1);
  return <div className="studio-stack sleep-studio">
    <SleepStudioNav active="tracker" go={go}/>
    <section className={'sleep-opening studio-reveal '+(timer?'sleep-running':'')}>
      <div className="sleep-opening-copy"><span className="studio-kicker"><MoonStar size={16}/> Sleep timer</span><h2>{timer?'Sleep in progress':'Time a sleep'}</h2>
        {timer?<>
          <p>Started by {timer.by} at {clock(timer.at)}.</p>
          {(timer.feedBefore&&timer.feedBefore!=='none'||timer.sleepHealth&&timer.sleepHealth!=='none'||timer.detail)&&<small className="sleep-timer-notes">{sleepSummaryParts(timer).join(' · ')}</small>}
        </>:<p>Start a timer and record the feed type, any vomit or sickness, and sleep notes.</p>}</div>
      <div className="sleep-clock" aria-hidden="true"><span><MoonStar size={44} strokeWidth={1.2}/></span><i/><i/><i/></div>
      <div className="sleep-action">
        {timer&&<strong className="timer-readout" aria-label="Elapsed sleep">{Math.floor(elapsed/60)}:{String(elapsed%60).padStart(2,'0')}</strong>}
        {canEdit&&p.kind==='born'&&<AsyncForm key={timer?timer.id:'start'} button={timer?'End sleep and save':'Start sleep'} save={values=>timer
          ? mutate('sleep-end',{profile:p.id,id:timer.id,feedBefore:values.feedBefore||undefined,sleepHealth:values.sleepHealth||undefined,detail:values.detail||undefined})
          : mutate('sleep-start',{profile:p.id,sleepKind:values.sleepKind,feedBefore:values.feedBefore||undefined,sleepHealth:values.sleepHealth||undefined,detail:values.detail||undefined})}>
          <div className="sleep-form-fields">
            {!timer&&<label>Sleep category<select name="sleepKind"><option value="nap">Daytime nap</option><option value="night">Night sleep</option></select></label>}
            <label>Feed before sleep<select name="feedBefore" defaultValue={timer?.feedBefore||'none'}>{Object.entries(sleepFeedOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
            <label>Vomit / sickness check<select name="sleepHealth" defaultValue={timer?.sleepHealth||'none'}>{Object.entries(sleepHealthOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
            <label>Sleep notes (optional)<input name="detail" maxLength={180} defaultValue={timer?.detail||''} placeholder="e.g. Burped well, settled after cuddle"/></label>
          </div>
        </AsyncForm>}
      </div>
    </section>
    <div className="sleep-reading-grid">
    <section className="card stack sleep-history">
      <div className="spread"><h2>Seven days of logged sleep</h2>{canEdit&&<button className="btn" onClick={()=>add('sleep')}>Log a sleep</button>}</div>
      <div className="seg">{[['all','All sleep'],['nap','Naps'],['night','Night']].map(([value,label])=><button key={value} aria-pressed={category===value} className={category===value?'sel':''} onClick={()=>setCategory(value)}>{label}</button>)}</div>
      <div className="sleep-selection" aria-live="polite"><strong>{duration(selected.minutes)}</strong><span>{dateLabel(selected.date)} · logged sleep</span></div>
      <div className="sleep-bars sleep-interactive-bars" role="group" aria-label="Sleep totals by date">{daily.map(({date,minutes})=>
        <button key={date} aria-pressed={date===selected.date} onClick={()=>setSelectedDay(date)}>
          <b>{duration(minutes)}</b>{' '}<span aria-hidden="true" style={{height:Math.max(3,86*minutes/max)}}/><small>{dateLabel(date).split(' ').slice(0,2).join(' ')}</small>
        </button>)}</div>
      <p className="contextline">Totals split overnight sessions at Melbourne midnight. Older uncategorised sessions appear in All sleep.</p>
    </section>
    <section className="card stack sleep-recent"><h2>Recent sleep entries</h2>
      {naps.slice(0,8).map(e=><ActivityRow key={e.id} entry={e} open={openEntry} showDate />)}
      {!naps.length&&<Empty>No sleep entries yet.</Empty>}
    </section>
    </div>
    <button className="sleep-sounds-link" onClick={()=>go('Sleep sounds')}><Tile icon={Headphones} colour="blue"/><span><strong>Sleep sounds</strong><small>White noise, rain and a lullaby</small></span><ArrowRight size={18}/></button>
  </div>;
}
