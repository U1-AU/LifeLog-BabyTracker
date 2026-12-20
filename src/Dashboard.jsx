import CareHandoff from './CareHandoff.jsx';
import React,{useEffect,useState} from 'react';
import {ArrowRight,BookOpen,ChevronRight,Cloud,CloudRain,Clock3,Download,MapPin,MoonStar,Plus,ScanLine,Sparkles,Sun} from 'lucide-react';
import {CareHeroArt,GrowthRings,ThemeEmoji} from './Identity.jsx';
import {Tile,DatePick,Empty} from './ui.jsx';
import {kinds,profileInfo,localDay,dateLabel,clock,duration,stamp,sleepMinutesOnDay} from './domain.js';
import {TimelineRows} from './Timeline.jsx';
import {formatTemp,loadLocalePrefs,REGIONS,saveLocalePrefs} from './regionConfig.js';
import {LANGUAGES,tr} from './i18n.js';
import {LiveWidgetsStrip} from './LiveWidgets.jsx';

function LocalTimeWeather({locale,setLocale}){
  const region=REGIONS[locale.country]||REGIONS.AU;
  const city=region.cities.some(c=>c.name===locale.city)?locale.city:region.defaultCity;
  const zone=region.cities.find(c=>c.name===city)?.timezone||'Australia/Melbourne';
  const [now,setNow]=useState(()=>Date.now());
  const [weather,setWeather]=useState(null);
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState('');
  useEffect(()=>{
    const id=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(id);
  },[]);
  const liveClock=new Intl.DateTimeFormat(region.locale,{timeZone:zone,hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true}).format(now);
  const liveDate=new Intl.DateTimeFormat(region.locale,{timeZone:zone,weekday:'short',day:'numeric',month:'short',timeZoneName:'short'}).format(now);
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
        <small className="contextline">{city}, {region.name} · {liveDate} · {region.currency}</small>
      </div>
    </div>
    <div className="local-weather-group">
      <label className="city-select">
        <select aria-label="Country or region" value={region.code} onChange={e=>{
          const nextReg=REGIONS[e.target.value]||REGIONS.AU;
          const next={country:nextReg.code,city:nextReg.defaultCity,lang:nextReg.defaultLang,autoTranslate:nextReg.code!=='AU'&&nextReg.defaultLang!=='en'};
          setLocale(next);saveLocalePrefs(next);setWeather(null);setErr('');
          try{localStorage.setItem('lifelog-city',nextReg.defaultCity);}catch{}
        }}>{Object.values(REGIONS).map(r=><option key={r.code} value={r.code}>{r.name} ({r.currency})</option>)}</select>
      </label>
      <label className="city-select"><MapPin size={14} aria-hidden="true"/>
        <select aria-label={region.code==='AU'?'Australian city':'Local city'} value={city} onChange={e=>{
          const next={...locale,city:e.target.value};
          setLocale(next);saveLocalePrefs(next);setWeather(null);setErr('');
          try{localStorage.setItem('lifelog-city',e.target.value);}catch{}
        }}>{region.cities.map(c=><option key={c.name} value={c.name}>{c.name}</option>)}</select>
      </label>
      <label className="city-select">
        <select aria-label="App language" value={locale.lang} onChange={e=>{
          const next={...locale,lang:e.target.value,autoTranslate:e.target.value!=='en'};
          setLocale(next);saveLocalePrefs(next);
        }}>{Object.entries(LANGUAGES).map(([code,label])=><option key={code} value={code}>{label}</option>)}</select>
      </label>
      <button type="button" className="btn" disabled={busy} onClick={()=>loadWeather(city)}>
        <CondIcon size={15}/>{busy?'Checking…':weather?tr('Refresh weather',locale.lang):tr('Check weather',locale.lang)}
      </button>
    </div>
    {weather&&<div className="local-weather-readout" role="status">
      <strong>{formatTemp(weather.temp,region.code)} · {weather.condition}</strong>
      <small>{weather.min!=null&&weather.max!=null?`Low ${formatTemp(weather.min,region.code)} / High ${formatTemp(weather.max,region.code)} · `:''}{weather.feelsLike!=null?`Feels like ${formatTemp(weather.feelsLike,region.code)} · `:''}{weather.source}</small>
    </div>}
    {err&&<p className="contextline" role="status">{err}</p>}
  </section>;
}

function Hero({p,entries,go,tick}) {
  const info=profileInfo(p);
  const prenatal=p.kind==='pregnancy';
  const weight=entries.find(e=>e.type==='weight')?.value;
  const height=entries.find(e=>e.type==='height')?.value;
  const hour=new Date(tick).getHours();
  const greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
  return <section className={'hero care-hero'+(prenatal?' care-hero-pregnancy':'')}>
    {!prenatal&&<CareHeroArt/>}
    <GrowthRings/>
    <div className="care-hero-copy">
      <p className="hero-greeting">{greeting}</p>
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
    return <button className={'metric metric-'+type} key={type} onClick={()=>open(type,day)}>
      <div className="metricHead"><Tile type={type}/><b>{label}</b></div>
      <div className="metricValue">{value} <small>{unit}</small></div>
      <small>{sub}</small>
      <span className="care-spark" aria-hidden="true">{values.map((v,i)=><i key={i} style={{height:Math.round(3+20*v/max)}}/>)}</span>
    </button>;
  })}</div>;
}

function eventWhen(entry) {
  if(!entry)return 'No entry';
  return [localDay(entry.at)===localDay()?clock(entry.at):dateLabel(entry.at),entry.by].filter(Boolean).join(' · ');
}

const prioritySymbols={feed:'feed',sleep:'night',appointment:'reminder'};

function CarePriority({type,label,value,caption,onClick,disabled=false,live=false}) {
  return <button className={'care-priority priority-'+type+(live?' is-live':'')} disabled={disabled} onClick={onClick}>
    <ThemeEmoji kind={prioritySymbols[type]}/>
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
    <div className="spread"><h2>Baby &amp; parent pulse</h2></div>
    <p className="contextline">Capture a quick observation for your shared record, or take a calm breath reset anytime.</p>
    <div className="checkin-bubbles">
      {canEdit&&chips.map(([label,type,prefill])=><button key={label} type="button" className="bubble-chip"
        onClick={()=>setModal({kind:'entry',type,detail:prefill})}>{label}</button>)}
      <button type="button" className="bubble-chip is-calm" onClick={()=>go('LifeLog assistant')}>Take a calming breath</button>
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
  const [locale,setLocale]=useState(()=>loadLocalePrefs());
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
  <div className={prenatal?'today-lead today-lead-single':'today-lead'}>
    <Hero p={p} entries={entries} go={go} tick={tick}/>
    {!prenatal&&<section className="card today-snapshot" aria-labelledby="today-snapshot-title">
      <div className="sectionhead"><h2 id="today-snapshot-title">Day at a glance</h2><DatePick value={day} onChange={setDay}/></div>
      <Stats entries={today} allEntries={entries} day={day} open={filterLog}/>
    </section>}
  </div>
  <div className="today-layout">
    <div className="today-main">
    {canEdit&&<div className="today-quick" role="group" aria-label="Quick care actions">
        {prenatal?<><button onClick={()=>add('note')}><Tile type="note"/>Add a note</button><button onClick={()=>go('Pregnancy studio')}><Tile type="kick"/>Track movement</button></>:
          <><button onClick={repeat}><Tile type="feed"/>{lastBottle?tr('Repeat bottle',locale.lang):'Log bottle'}</button><button onClick={()=>add('nappy')}><Tile type="nappy"/>{tr('Log nappy',locale.lang)}</button><button onClick={()=>go('Sleep tracker')}><Tile type="sleep"/>{tr('Time sleep',locale.lang)}</button></>}
    </div>}
    {!prenatal&&<Priorities {...{lastFeed,timer,next,tick,openEntry,openRem,go}}/>}
    <LiveWidgetsStrip {...{p,entries,reminders,state,add,repeat,go,canEdit,locale,setLocale}}/>
    {!prenatal&&<CareRhythmStrip p={p} entries={today} day={day} tick={tick} openEntry={openEntry} add={add} canEdit={canEdit}/>}
    <section className="card today-activity">
      <div className="spread"><h2>Recent activity</h2><button className="link" onClick={()=>go('Daily log')}>Open timeline <ArrowRight size={14}/></button></div>
      <TimelineRows entries={today.slice(0,4)} openEntry={openEntry}/>
      {!today.length&&<Empty>No entries for this day.</Empty>}
      {canEdit&&<button className="btn today-add" onClick={()=>setModal({kind:'logpicker'})}><Plus size={16}/> Add a care entry</button>}
    </section>
    </div>
    <div className="today-followup">
    {!prenatal&&<CareHandoff key={p.id} {...{p,state,entries,reminders,openEntry,openRem,go,tick,refresh,toast,mutate,canEdit}}/>}
    {prenatal&&<section className="card"><h2>Care planner</h2><PlannerRows rows={reminders.filter(r=>!r.done).slice(0,3)} onOpen={openRem}/></section>}
    <button type="button" className="guidance-banner" onClick={()=>go(prenatal?'Pregnancy studio':'Growth & profile')}>
      <span className="guidance-ic" aria-hidden="true"><Sparkles size={16}/></span>
      <span className="guidance-copy"><strong>Age-based guidance active</strong><small>{profileInfo(p).stage} care insights tailored for {profileInfo(p).age}</small></span>
      <ChevronRight size={16} aria-hidden="true"/>
    </button>
    <ParentBabyCheckin p={p} canEdit={canEdit} setModal={setModal} go={go}/>
    <section className="today-tools" aria-labelledby="today-tools-heading">
      <h2 id="today-tools-heading">Explore LifeLog</h2>
      <button onClick={()=>go('LifeLog assistant')}><Tile icon={Sparkles} colour="violet"/><span><strong>LifeLog assistant</strong><small>Ask about the latest care records</small></span><ArrowRight size={16}/></button>
      <button onClick={()=>go('Sleep sounds')}><Tile icon={MoonStar} colour="blue"/><span><strong>Sleep sounds</strong><small>White noise, rain and a lullaby</small></span><ArrowRight size={16}/></button>
      <button onClick={()=>go('Feeding lab')}><Tile icon={ScanLine} colour="mint"/><span><strong>Feeding lab</strong><small>Scan a formula label or bottle</small></span><ArrowRight size={16}/></button>
    </section>
    </div>
  </div></>;
}
