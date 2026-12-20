import React,{useEffect,useState} from 'react';
import {ArrowRight,MoonStar,Headphones,ChevronLeft,ChevronRight} from 'lucide-react';
import {ActivityRow,AsyncForm,Empty,Tile} from './ui.jsx';
import SleepStudioNav from './SleepStudioNav.jsx';
import {clock,duration,localDay,shiftDay,dateLabel,sleepFeedOptions,sleepHealthOptions,sleepMinutesOnDay,sleepOverlapOnDay,sleepSummaryParts} from './domain.js';
import {compareSleepWindows,latestCompletedSleep} from './sleepSummary.js';
import {computeSleepFeedSync} from './sleepSync.js';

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
  const lastSleep=latestCompletedSleep(entries,now);
  const sleepFeedSync=computeSleepFeedSync(p,entries,state,now);
  const windowComparison=compareSleepWindows(entries,day);
  const delta=windowComparison.deltaMinutes;
  const deltaLabel=delta===0?'Same as prior 7 days':`${delta>0?'+':'-'}${duration(Math.abs(delta))} vs prior 7 days`;
  const daily=Array.from({length:7},(_,i)=>{
    const date=shiftDay(day,i-6);
    const minutes=naps.reduce((sum,e)=>sum+sleepMinutesOnDay(e,date),0);
    return {date,minutes};
  });
  const max=Math.max(1,...daily.map(d=>d.minutes));
  const selectedIndex=daily.findIndex(row=>row.date===selectedDay);
  const index=selectedIndex===-1?daily.length-1:selectedIndex;
  const selected=daily[index];
  const sessions=naps.map(entry=>({entry,overlap:sleepOverlapOnDay(entry,selected.date)}))
    .filter(({overlap})=>overlap>0);
  const dayTitle=selected.date===day?'Today':dateLabel(selected.date);
  return <div className="studio-stack sleep-studio">
    <SleepStudioNav active="tracker" go={go}/>
    <div className={'sleep-console'+(canEdit&&p.kind==='born'?' has-recorder':'')}>
    <section className={'sleep-opening studio-reveal '+(timer?'sleep-running':'')}>
      <div className="sleep-opening-copy"><span className="studio-kicker"><MoonStar size={16}/> Sleep timer</span><h2>{timer?'Sleep in progress':'Time a sleep'}</h2>
        {timer?<>
          <p>Started by {timer.by} at {clock(timer.at)}.</p>
          {(timer.feedBefore&&timer.feedBefore!=='none'||timer.sleepHealth&&timer.sleepHealth!=='none'||timer.detail)&&<small className="sleep-timer-notes">{sleepSummaryParts(timer).join(' · ')}</small>}
        </>:<><p>Start a timer for a nap or night sleep.</p>
          {lastSleep&&<small className="sleep-timer-notes">Time since last logged sleep: {duration(lastSleep.awakeMinutes)} (ended {clock(lastSleep.entry.at)})</small>}</>}
        {timer&&<strong className="timer-readout" aria-label="Elapsed sleep">{Math.floor(elapsed/60)}:{String(elapsed%60).padStart(2,'0')}</strong>}
      </div>
      <div className="sleep-clock" style={{'--sweep':elapsed%60*6+'deg'}} aria-hidden="true"><span><MoonStar size={44} strokeWidth={1.2}/></span><i/><i/><i/></div>
    </section>
      {canEdit&&p.kind==='born'&&<section className="card sleep-recorder" aria-labelledby="sleep-recorder-title">
        <h2 id="sleep-recorder-title">Session details</h2>
        <AsyncForm key={timer?timer.id:'start'} button={timer?'End sleep and save':'Start sleep'} save={values=>timer
          ? mutate('sleep-end',{profile:p.id,id:timer.id,feedBefore:values.feedBefore||undefined,sleepHealth:values.sleepHealth||undefined,detail:values.detail||undefined})
          : mutate('sleep-start',{profile:p.id,sleepKind:values.sleepKind,feedBefore:values.feedBefore||undefined,sleepHealth:values.sleepHealth||undefined,detail:values.detail||undefined})}>
          <div className="sleep-form-fields">
            {!timer&&<label>Sleep category<select name="sleepKind"><option value="nap">Daytime nap</option><option value="night">Night sleep</option></select></label>}
            <label>Feed before sleep<select name="feedBefore" defaultValue={timer?.feedBefore||'none'}>{Object.entries(sleepFeedOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
            <label>Vomit / sickness check<select name="sleepHealth" defaultValue={timer?.sleepHealth||'none'}>{Object.entries(sleepHealthOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
            <label>Sleep notes (optional)<input name="detail" maxLength={180} defaultValue={timer?.detail||''} placeholder="e.g. Burped well, settled after cuddle"/></label>
          </div>
        </AsyncForm>
      </section>}
    </div>
    <section className="card stack sleep-patterns">
      <h2>Sleep patterns this week</h2>
      <p className="contextline">A view of saved sessions for {p.name.split(' ')[0]}, using Melbourne calendar days.</p>
      <div className="sleep-pattern-grid">
        <div><small>Recorded sessions</small><strong>{naps.filter(row=>daily.some(day=>sleepOverlapOnDay(row,day.date)>0)).length}</strong></div>
        <div><small>Daily average</small><strong>{duration(Math.round(daily.reduce((sum,row)=>sum+row.minutes,0)/7))}</strong></div>
        <div><small>Longest logged day</small><strong>{duration(Math.max(...daily.map(row=>row.minutes)))}</strong></div>
        <div><small>This 7 days vs prior 7 days</small><strong>{duration(windowComparison.currentTotal)} vs {duration(windowComparison.previousTotal)}</strong><small className="contextline">{deltaLabel}</small></div>
        <div><small>Daytime / Night split</small><strong>{duration(windowComparison.napTotal)} naps · {duration(windowComparison.nightTotal)} night</strong></div>
      </div>
      <p className="contextline">Recorded sleep varies with what caregivers enter. Discuss concerns and your child’s cues with a health professional.</p>
    </section>
    {sleepFeedSync&&<section className="card stack" aria-label="Baby sleep and feed sync schedule">
      <div className="spread">
        <div>
          <h2>Sleep &amp; Feed Rhythm Sync ({sleepFeedSync.guide.label})</h2>
          <p className="contextline">Synchronises typical awake windows ({sleepFeedSync.guide.minAwakeMin}–{sleepFeedSync.guide.maxAwakeMin} min) with {p.name.split(' ')[0]}’s last feed &amp; sleep — educational only, always follow baby’s tiredness &amp; hunger cues.</p>
        </div>
        <span className="pill">{sleepFeedSync.eatPlaySleepPhase}</span>
      </div>
      <div className="sleep-pattern-grid">
        <div><small>Next settle / sleep window</small><strong>{sleepFeedSync.targetSleepAtMs?clock(new Date(sleepFeedSync.targetSleepAtMs).toISOString()):'Sleeping now'}</strong><small className="contextline">{sleepFeedSync.lastSleep?`Last woke ${clock(sleepFeedSync.lastSleep.at)}`:'Based on stage guide'}</small></div>
        <div><small>Next feed rhythm window</small><strong>{clock(new Date(sleepFeedSync.targetFeedAtMs).toISOString())}</strong><small className="contextline">{sleepFeedSync.lastFeed?`Last feed ${clock(sleepFeedSync.lastFeed.at)}`:'No feed logged yet'}</small></div>
      </div>
      <div className="wrap">
        <button type="button" className="btn" onClick={()=>go('Feeding lab')}>Open Feeding lab</button>
        <button type="button" className="btn" onClick={()=>go('Care planner')}>Schedule synced reminder</button>
      </div>
    </section>}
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
    <section className="card stack sleep-recent">
      <div className="spread">
        <div><h2>Day breakdown</h2>
          <p className="contextline">{dayTitle} · {sessions.length} {sessions.length===1?'session':'sessions'}</p></div>
        <div className="wrap sleep-day-arrows">
          <button type="button" className="iconbtn" aria-label="Previous sleep day" disabled={index===0} onClick={()=>setSelectedDay(daily[index-1].date)}><ChevronLeft size={20}/></button>
          <button type="button" className="iconbtn" aria-label="Next sleep day" disabled={index===daily.length-1} onClick={()=>setSelectedDay(daily[index+1].date)}><ChevronRight size={20}/></button>
        </div>
      </div>
      {sessions.map(({entry,overlap})=><div className="sleep-session-detail" key={entry.id}>
        <ActivityRow entry={entry} open={openEntry} showDate/>
        <span className="pill">{overlap<60000?'Under 1m':duration(Math.round(overlap/60000))} on this day</span>
      </div>)}
      {!sessions.length&&<Empty>No sleep sessions logged for this day and filter.</Empty>}
    </section>
    </div>
    <button className="sleep-sounds-link" onClick={()=>go('Sleep sounds')}><Tile icon={Headphones} colour="blue"/><span><strong>Sleep sounds</strong><small>White noise, rain and a lullaby</small></span><ArrowRight size={18}/></button>
  </div>;
}
