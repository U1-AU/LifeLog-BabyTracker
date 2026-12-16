import React,{useEffect,useState} from 'react';
import {ArrowRight,ChevronRight,Cloud,CloudRain,Clock3,Download,Heart,MapPin,MoonStar,Plus,RefreshCw,ScanLine,Sparkles,Sun} from 'lucide-react';
import {Tile,DatePick,Empty} from './ui.jsx';
import {kinds,profileInfo,localDay,dateLabel,clock,duration,stamp,sleepMinutesOnDay} from './domain.js';
import {TimelineRows} from './Timeline.jsx';

const AU_CITY_ZONES={
  Melbourne:'Australia/Melbourne',Sydney:'Australia/Sydney',Brisbane:'Australia/Brisbane',
  Perth:'Australia/Perth',Adelaide:'Australia/Adelaide',Hobart:'Australia/Hobart',
  Canberra:'Australia/Canberra',Darwin:'Australia/Darwin',
};

function LocalTimeWeather(){
  const [city,setCity]=useState(()=>{
    try{const saved=localStorage.getItem('lifelog-city');return AU_CITY_ZONES[saved]?saved:'Melbourne';}catch{return 'Melbourne';}
  });
  const [now,setNow]=useState(()=>Date.now());
  const [weather,setWeather]=useState(null);
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState('');
  useEffect(()=>{
    const id=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(id);
  },[]);
  const zone=AU_CITY_ZONES[city]||'Australia/Melbourne';
  const liveClock=new Intl.DateTimeFormat('en-AU',{timeZone:zone,hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true}).format(now);
  const liveDate=new Intl.DateTimeFormat('en-AU',{timeZone:zone,weekday:'short',day:'numeric',month:'short',timeZoneName:'short'}).format(now);
  async function loadWeather(targetCity=city){
    setBusy(true);setErr('');
    try{
      const r=await fetch('/api/weather?'+new URLSearchParams({city:targetCity}),{cache:'no-store'});
      const data=await r.json();
      if(!r.ok)throw Error(data.error||'Local weather unavailable.');
      setWeather(data);
    }catch(e){setErr(e.message);}
    finally{setBusy(false);}
  }
  const CondIcon=weather?.code>=51?CloudRain:weather?.code>=2?Cloud:Sun;
  return <section className="card local-pulse" aria-label="Local time and weather">
    <div className="local-clock-group">
      <Tile icon={Clock3} colour="blue" size={18}/>
      <div>
        <strong className="local-time-readout" aria-live="off">{liveClock}</strong>
        <small className="contextline">{city} · {liveDate}</small>
      </div>
    </div>
    <div className="local-weather-group">
      <label className="city-select"><MapPin size={14} aria-hidden="true"/>
        <select aria-label="Australian city" value={city} onChange={e=>{
          const next=e.target.value;setCity(next);setWeather(null);setErr('');
          try{localStorage.setItem('lifelog-city',next);}catch{}
        }}>{Object.keys(AU_CITY_ZONES).map(name=><option key={name} value={name}>{name}</option>)}</select>
      </label>
      <button type="button" className="btn" disabled={busy} onClick={()=>loadWeather(city)}>
        <CondIcon size={15}/>{busy?'Checking…':weather?'Refresh weather':'Check weather'}
      </button>
    </div>
    {weather&&<div className="local-weather-readout" role="status">
      <strong>{weather.temp}°C · {weather.condition}</strong>
      <small>{weather.min!=null&&weather.max!=null?`Low ${weather.min}° / High ${weather.max}° · `:''}{weather.feelsLike!=null?`Feels like ${weather.feelsLike}° · `:''}{weather.source}</small>
    </div>}
    {err&&<p className="contextline" role="status">{err}</p>}
  </section>;
}

function Hero({p,entries,go}) {
  const info=profileInfo(p);
  const prenatal=p.kind==='pregnancy';
  const weight=entries.find(e=>e.type==='weight')?.value;
  const height=entries.find(e=>e.type==='height')?.value;
  const hour=new Date().getHours();
  const greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
  return <section className={'hero care-hero'+(prenatal?' care-hero-pregnancy':'')}>
    <div className="care-hero-copy">
      <p className="hero-greeting">{greeting} · Here’s how {p.name.split(' ')[0]} is doing today.</p>
      <span className="care-stage"><span/>{info.stage}</span>
      <h2>{p.name}</h2>
      <div className="herostats"><span>{info.age}</span>{prenatal
        ?<><i/><span>Due {dateLabel(p.date)}</span></>
        :<>{weight&&<><i/><span>{weight} kg</span></>}{height&&<><i/><span>{height} cm</span></>}</>}
      </div>
      <button className="hero-profile" onClick={()=>go(prenatal?'Pregnancy studio':'Growth & profile')}>{prenatal?'Open pregnancy studio':'View growth profile'} <ArrowRight size={16}/></button>
    </div>
  </section>;
}

function Stats({entries,allEntries,day,open}) {
  const types=[['feed','Bottle feeds','mL'],['sleep','Sleep',''],['nappy','Nappies','changes']];
  const nursing=entries.filter(e=>e.type==='breastfeed'||e.type==='pump');
  return <div className="care-metrics">{types.map(([type,label,unit])=>{
    const rows=entries.filter(e=>e.type===type);
    const sum=type==='sleep'
      ? allEntries.filter(e=>e.type==='sleep').reduce((total,row)=>total+sleepMinutesOnDay(row,day),0)
      : rows.reduce((total,row)=>total+(row.value||0),0);
    const values=Array(8).fill(0);
    for(const row of rows)values[Math.floor(Number(stamp(row.at,{hour:'2-digit',hourCycle:'h23'}))/3)]+=row.value||1;
    const max=Math.max(1,...values);
    const value=type==='feed'?Number(sum.toFixed(2)):type==='sleep'?duration(sum):rows.length;
    const sub=type==='nappy'
      ?'Recorded changes'
      :type==='feed'
      ?rows.length+' feeds'+(nursing.length?' · '+nursing.length+' nursing/pump':'')
      :rows.length+' sessions';
    const fillPct=type==='feed'?Math.min(100,Math.round((sum/800)*100)):type==='sleep'?Math.min(100,Math.round((sum/720)*100)):Math.min(100,rows.length*14);
    return <button className={'metric metric-'+type} key={type} onClick={()=>open(type,day)}>
      <div className="metricHead"><Tile type={type}/><b>{label}</b></div>
      <div className="metricValue">{value} <small>{unit}</small></div>
      <small>{sub}</small>
      <span className="metric-bar" aria-hidden="true"><i style={{width:Math.max(8,fillPct)+'%'}}/></span>
      <span className="care-spark" aria-hidden="true">{values.map((v,i)=><i key={i} style={{height:Math.round(3+20*v/max)}}/>)}</span>
    </button>;
  })}</div>;
}

function eventWhen(entry) {
  if(!entry)return 'No entry';
  return [localDay(entry.at)===localDay()?clock(entry.at):dateLabel(entry.at),entry.by].filter(Boolean).join(' · ');
}

function CarePriority({type,label,value,caption,onClick,disabled=false,live=false}) {
  return <button className={'care-priority priority-'+type+(live?' is-live':'')} disabled={disabled} onClick={onClick}>
    <Tile type={type}/>
    <span className="priority-copy"><small>{live&&<i className="live-dot" aria-hidden="true"/>}{label}</small><strong>{value}</strong>{caption&&<small>{caption}</small>}</span>
    {!disabled&&<ChevronRight className="priority-arrow" size={16}/>}
  </button>;
}

function elapsedLabel(at,tick){
  if(!at)return '';
  const mins=Math.max(0,Math.floor((tick-Date.parse(at))/60000));
  return mins<1?'Just now':duration(mins)+' ago';
}

function Priorities({lastFeed,timer,next,tick,openEntry,openRem,go}){
  const dueIn=next?Math.ceil((Date.parse(next.due)-tick)/60000):0;
  const asleep=timer?duration(Math.max(0,Math.floor((tick-Date.parse(timer.at))/60000))):null;
  const feedValue=lastFeed?(lastFeed.type==='feed'?lastFeed.value+' mL':duration(lastFeed.value)):'No feed logged';
  const feedAgo=lastFeed?elapsedLabel(lastFeed.at,tick):'';
  return <section className="today-priorities" aria-label="Care priorities">
    <CarePriority type="feed" label="Last feed" value={feedValue} live={Boolean(lastFeed)} caption={lastFeed?[feedAgo,eventWhen(lastFeed)].filter(Boolean).join(' · '):undefined}
      disabled={!lastFeed} onClick={()=>openEntry(lastFeed)}/>
    <CarePriority type="sleep" label="Sleep now" value={asleep?'Asleep · '+asleep:'No active timer'} live={Boolean(timer)}
      caption={timer&&'Started '+eventWhen(timer)} onClick={()=>go('Sleep tracker')}/>
    <CarePriority type="appointment" label="Next reminder" value={next?.title||'Nothing scheduled'}
      caption={next&&(dueIn<=0?'Due · '+clock(next.due):'In '+duration(dueIn)+' · '+clock(next.due))}
      onClick={()=>next?openRem(next):go('Care planner')}/>
  </section>;
}

const bubbleTypes=['feed','breastfeed','pump','solids','sleep','nappy','medication','symptom','milestone','note'];
function CareRhythmStrip({p,entries,day,tick,openEntry,add,canEdit}){
  const [selectedId,setSelectedId]=useState(null);
  const toHourFrac=iso=>{
    const hh=Number(stamp(iso,{hour:'2-digit',hourCycle:'h23'}));
    const mm=Number(stamp(iso,{minute:'2-digit'}));
    return Math.min(23.85,Math.max(0.15,hh+mm/60));
  };
  const plotted=entries.filter(row=>bubbleTypes.includes(row.type));
  const isToday=day===localDay(tick);
  const nowPct=isToday?(toHourFrac(new Date(tick).toISOString())/24)*100:null;
  const active=plotted.find(r=>r.id===selectedId)||plotted[0];
  return <section className="card rhythm-strip" aria-label="Daily care rhythm">
    <div className="spread">
      <div className="rhythm-head">
        {isToday&&<span className="live-pill"><i className="live-dot" aria-hidden="true"/>Live</span>}
        <h2>24-hour care rhythm</h2>
      </div>
      <span className="contextline">{plotted.length} {plotted.length===1?'moment':'moments'} plotted</span>
    </div>
    <div className="rhythm-track" aria-hidden="true">
      <div className="rhythm-axis"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div>
      <div className="rhythm-lane">
        {nowPct!==null&&<span className="rhythm-now" style={{left:nowPct+'%'}}><b>Now</b></span>}
        {plotted.map((row,idx)=>{
          const leftPct=(toHourFrac(row.at)/24)*100;
          return <span key={row.id}
            className={'rhythm-bubble tile-'+row.type+(active?.id===row.id?' is-active':'')}
            style={{left:Math.min(95,Math.max(4,leftPct))+'%',animationDelay:(idx*35)+'ms'}}>
            <Tile type={row.type} size={13}/>
          </span>;
        })}
      </div>
    </div>
    {plotted.length>0&&<div className="rhythm-chips" role="group" aria-label="Logged care bubbles across the day">
      {plotted.slice(0,8).map(row=><button key={row.id} type="button"
        className={'rhythm-chip'+(active?.id===row.id?' is-active':'')}
        aria-label={kinds[row.type].title+' at '+clock(row.at)}
        onMouseEnter={()=>setSelectedId(row.id)}
        onFocus={()=>setSelectedId(row.id)}
        onClick={()=>openEntry(row)}>
        <Tile type={row.type} size={13}/><span>{clock(row.at)}</span>
      </button>)}
    </div>}
    {active?<button type="button" className="rhythm-inspector" onClick={()=>openEntry(active)}>
      <Tile type={active.type} size={16}/>
      <span><strong>{kinds[active.type].title}</strong> · {clock(active.at)}{active.value!=null?' · '+(active.type==='sleep'||active.type==='breastfeed'?duration(active.value):active.value+' '+kinds[active.type].unit):''}{active.detail?' · '+active.detail:''}</span>
      <ChevronRight size={15}/>
    </button>:canEdit&&<button type="button" className="rhythm-inspector" onClick={()=>add(p.kind==='pregnancy'?'note':'feed')}>
      <span>No care moments logged for this day yet. Tap to record the first one.</span>
      <Plus size={15}/>
    </button>}
  </section>;
}

function ParentBabyCheckin({p,canEdit,setModal,go}){
  const first=p.name.split(' ')[0];
  const chips=p.kind==='pregnancy'
    ?[['Resting well','note','Feeling settled and resting today.'],['Mild nausea or fatigue','symptom','Mild tiredness or nausea noted today.'],['Questions for midwife','note','Question to bring to next antenatal visit: ']]
    :[['Baby settled & calm','note',first+' looks settled, comfortable and calm.'],['Cluster feeding rhythm','note',first+' is having close, frequent comfort feeds.'],['Fussy or settling help','symptom',first+' needed extra settling and comfort today.']];
  return <section className="card checkin-card">
    <div className="spread"><h2>Baby &amp; parent pulse</h2><span className="pill">1-tap note</span></div>
    <p className="contextline">Capture a quick observation for your shared record, or take a calm breath reset anytime.</p>
    <div className="checkin-bubbles">
      {canEdit&&chips.map(([label,type,prefill])=><button key={label} type="button" className="bubble-chip"
        onClick={()=>setModal({kind:'entry',type,detail:prefill})}>{label}</button>)}
      <button type="button" className="bubble-chip is-calm" onClick={()=>go('LifeLog assistant')}>Take a calming breath</button>
    </div>
  </section>;
}

function Handoff({p,state,entries,reminders,openEntry,openRem,go,tick,refresh,toast,mutate}) {
  const [busy,setBusy]=useState(false);
  const seen=state.handoffSeen?.[p.id];
  const cutoff=seen||new Date(tick-8*3600000).toISOString();
  const changedAt=row=>row.history?.at(-1)?.at||row.recordedAt||row.at;
  const changes=entries.filter(row=>changedAt(row)>cutoff).sort((a,b)=>changedAt(b).localeCompare(changedAt(a)));
  const tasks=reminders.filter(row=>row.category==='Task'&&!row.done);
  async function run(task,message){
    setBusy(true);
    try{await task();toast(message);}catch(error){toast(error.message);}
    finally{setBusy(false);}
  }
  return <section className="card handoff">
    <div className="handoff-heading"><span><Heart size={15}/></span><h2>Care handoff</h2>
      <button aria-label="Refresh care handoff" className="iconbtn" disabled={busy} onClick={()=>run(refresh,'Care handoff updated')}><RefreshCw size={15}/></button>
    </div>
    <div className="handoff-summary"><h3>{seen?'Since you last checked':'Last 8 hours'}</h3>
      <p className="contextline">{changes.length?changes.length+' care '+(changes.length===1?'update':'updates'):'You’re caught up.'}{seen&&' · Checked '+dateLabel(seen)+' at '+clock(seen)}</p>
      <TimelineRows entries={changes.slice(0,3)} openEntry={openEntry} showDate/>
      {changes.length>3&&<button className="link" onClick={()=>go('Daily log')}>Open full timeline <ArrowRight size={14}/></button>}
      <button className="btn" disabled={busy||!changes.length} onClick={()=>run(
        ()=>mutate('handoff-seen',{profile:p.id,through:state.serverAt}),'Handoff marked as checked')}>Mark as checked</button>
    </div>
    <div className="handoff-tasks"><h3>Open tasks</h3>
      {tasks.length?tasks.slice(0,3).map(row=>{
        const claimant=state.members.find(person=>person.id===row.claimedBy);
        return <button className="plannerrow" key={row.id} onClick={()=>openRem(row)}><Tile type="milestone"/><span>
          <strong>{row.title}</strong><small>{claimant?'Claimed by '+claimant.name:'Available to claim'}</small>
        </span><ChevronRight size={14}/></button>;
      }):<p className="contextline">No open tasks.</p>}
      <button className="link" onClick={()=>go('Care planner')}>Open care planner <ArrowRight size={14}/></button>
    </div>
  </section>;
}

export function PlannerRows({rows,onOpen}) {
  const types={Feeding:'feed',Sleep:'sleep',Medication:'medication',Vaccination:'vaccine',Appointment:'appointment',Task:'milestone'};
  return rows.length?rows.map(r=><button key={r.id} className="plannerrow" onClick={()=>onOpen(r)}>
    <Tile type={types[r.category]||'note'}/><span><strong>{r.title}</strong><small>{localDay(r.due)===localDay()?'Today':dateLabel(r.due)} · {clock(r.due)}</small></span><ChevronRight size={14}/>
  </button>):<Empty>No upcoming reminders.</Empty>;
}

export default function Dashboard({p,entries,reminders,go,day,setDay,openEntry,filterLog,openRem,add,canEdit,state,setModal,tick,refresh,toast,mutate}) {
  const today=entries.filter(e=>localDay(e.at)===day);
  const lastBottle=entries.find(e=>e.type==='feed');
  const lastFeed=entries.find(e=>e.type==='feed'||e.type==='breastfeed');
  const timer=state.sleepTimers?.[p.id];
  const next=reminders.find(r=>!r.done);
  const prenatal=p.kind==='pregnancy';
  const repeat=()=>lastBottle?setModal({kind:'entry',type:'feed',repeat:true,value:lastBottle.value,
    product:lastBottle.bottle?.label||lastBottle.formula?.label,scoops:lastBottle.bottle?.scoops,
    formula:lastBottle.formula,detail:lastBottle.detail}):add('feed');
  return <>
  <div className="today-layout">
    <div className="today-main">
    <Hero p={p} entries={entries} go={go}/>
    {canEdit&&<div className="today-quick" role="group" aria-label="Quick care actions">
        {prenatal?<><button onClick={()=>add('note')}><Tile type="note"/>Add a note</button><button onClick={()=>go('Pregnancy studio')}><Tile type="kick"/>Track movement</button></>:
          <><button onClick={repeat}><Tile type="feed"/>{lastBottle?'Repeat bottle':'Log bottle'}</button><button onClick={()=>add('nappy')}><Tile type="nappy"/>Log nappy</button><button onClick={()=>go('Sleep tracker')}><Tile type="sleep"/>Time sleep</button></>}
    </div>}
    <button type="button" className="guidance-banner" onClick={()=>go(prenatal?'Pregnancy studio':'Growth & profile')}>
      <span className="guidance-ic" aria-hidden="true"><Sparkles size={16}/></span>
      <span className="guidance-copy"><strong>Age-based guidance active</strong><small>{profileInfo(p).stage} care insights tailored for {profileInfo(p).age}</small></span>
      <ChevronRight size={16} aria-hidden="true"/>
    </button>
    {!prenatal&&<Priorities {...{lastFeed,timer,next,tick,openEntry,openRem,go}}/>}
    {!prenatal&&<CareRhythmStrip p={p} entries={today} day={day} tick={tick} openEntry={openEntry} add={add} canEdit={canEdit}/>}
    {!prenatal&&<section className="today-snapshot"><div className="sectionhead"><h2>Day at a glance</h2><DatePick value={day} onChange={setDay}/></div><Stats entries={today} allEntries={entries} day={day} open={filterLog}/></section>}
    <section className="card today-activity">
      <div className="spread"><h2>Recent activity</h2><button className="link" onClick={()=>go('Daily log')}>Open timeline <ArrowRight size={14}/></button></div>
      <TimelineRows entries={today.slice(0,4)} openEntry={openEntry}/>
      {!today.length&&<Empty>No entries for this day.</Empty>}
      {canEdit&&<button className="btn today-add" onClick={()=>setModal({kind:'logpicker'})}><Plus size={16}/> Add a care entry</button>}
    </section>
    </div>
    <div className="today-followup">
    {!prenatal&&<Handoff key={p.id} {...{p,state,entries,reminders,openEntry,openRem,go,tick,refresh,toast,mutate}}/>}
    {prenatal&&<section className="card"><h2>Care planner</h2><PlannerRows rows={reminders.filter(r=>!r.done).slice(0,3)} onOpen={openRem}/></section>}
    <ParentBabyCheckin p={p} canEdit={canEdit} setModal={setModal} go={go}/>
    <section className="today-tools">
      <button onClick={()=>go('LifeLog assistant')}><Tile icon={Sparkles} colour="violet"/><span><strong>LifeLog assistant</strong><small>Ask about the latest care records</small></span><ArrowRight size={16}/></button>
      <button onClick={()=>go('Sleep sounds')}><Tile icon={MoonStar} colour="blue"/><span><strong>Sleep sounds</strong><small>White noise, rain and a lullaby</small></span><ArrowRight size={16}/></button>
      <button onClick={()=>go('Feeding lab')}><Tile icon={ScanLine} colour="mint"/><span><strong>Feeding lab</strong><small>Scan a formula label or bottle</small></span><ArrowRight size={16}/></button>
      <a className="today-tool-link" href="/LifeLog-Presentation.mp4" download="LifeLog-Presentation.mp4"><Tile icon={Download} colour="peach"/><span><strong>Download demo video</strong><small>Narrated 720p MP4 walkthrough (3.6 MB)</small></span><Download size={16}/></a>
    </section>
    <details className="today-utilities"><summary>Local time and weather</summary><LocalTimeWeather/></details>
    </div>
  </div></>;
}
