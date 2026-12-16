import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowRight,Bell,CalendarDays,Check,ChevronRight,ChevronsUpDown,Clock3,LockKeyhole,Menu,Moon,MoonStar,Plus,RefreshCw,ShieldCheck,Sun,X} from 'lucide-react';
import {duration,localDay,profileInfo,recent,stamp} from './domain.js';
import Dashboard from './Dashboard.jsx';
import {AsyncForm,Avatar} from './ui.jsx';
import Pages from './Pages.jsx';
import Forms from './Forms.jsx';
import './style.css';
import './care-tools.css';
import './interface.css';
import './lifelog.css';
import './studios.css';
import './aurora-ui.css';
import {useReminderAlerts} from './reminderAlerts.js';
import {mobileDestinations,navigation,pageFor,pageFromHash} from './navigation.js';
import {clearPendingActions,enqueuePendingAction,flushPendingActions,listPendingActions} from './offlineQueue.js';
const navTones={Overview:'mint','Daily log':'violet','Growth & profile':'peach','Care planner':'blue','Health visits':'rose','Feeding lab':'mint','Sleep tracker':'violet','Sleep sounds':'blue','Baby catalogue':'mint','Connected devices':'blue','Pregnancy studio':'rose','LifeLog assistant':'violet','Health reports':'peach','Care team':'mint','iPhone & Android sim':'violet'};
const simDevice=typeof location!=='undefined'?new URLSearchParams(location.search).get('sim'):'';
function Sidebar({drawer,mobile,profile,info,page,go,setModal,state,close}){
 return <aside id="workspace-navigation" inert={mobile&&!drawer} className={drawer?'side show':'side'}>
   {mobile&&drawer&&<button className="rail-close iconbtn" aria-label="Close workspace menu" onClick={close}><X size={18}/></button>}
   <div className="brand"><img src="/icon.svg" alt=""/><div><b>LifeLog</b><small>Private Family Care</small></div></div>
   <button className="profileSelect" onClick={()=>setModal({kind:'switch'})}>
     <Avatar id={profile.avatar || (profile.kind==='pregnancy'?'moon':'bear')}/><span><strong>{profile.name}</strong><small>{info.age} · {info.stage}</small></span><ChevronsUpDown size={15}/>
   </button>
   <nav aria-label="Workspace">{navigation.filter(({label})=>!simDevice||label!=='Device previews').map(({label,pages})=><div key={label}><h3>{label}</h3>
     {pages.map(({id,icon:Icon})=><button key={id} aria-current={page===id?'page':undefined}
       className={page===id?'nav active':'nav'} onClick={()=>go(id)}>
       <span className={'nav-ic '+(navTones[id]||'violet')} aria-hidden="true"><Icon size={15}/></span>
       <span>{id}</span>{id==='LifeLog assistant'&&<span className="ai">AI</span>}{id==='iPhone & Android sim'&&<span className="ai sim-pill">LIVE</span>}
     </button>)}
   </div>)}</nav>
   <div className="sidebottom">
     <button className="privacyBox" onClick={()=>go('Privacy & access')}><span className="nav-ic mint" aria-hidden="true"><ShieldCheck size={17}/></span><span><b>Privacy &amp; access</b><small>Encrypted family records</small></span></button>
     <button className="account" onClick={()=>setModal({kind:'avatar'})}><Avatar id={state.memberAvatars?.[state.me.id]||'star'}/><span><strong>{state.me.name}</strong><small>Change your avatar</small></span><ChevronRight size={14}/></button>
   </div>
 </aside>;
}
function MobileTabs({page,go,openMenu,openLog,canEdit,inactive}) {
  const [today,timeline,planner,insights]=mobileDestinations;
  const tab=({id,label,icon:Icon})=><button onClick={()=>go(id)} aria-current={page===id?'page':undefined}><Icon size={21}/>{label}</button>;
  return <div className="mobiletabs" inert={inactive} role="group" aria-label="Quick navigation">
    {tab(today)}
    {tab(timeline)}
    {canEdit?<button className="central-log" onClick={openLog}><span><Plus size={24}/></span>Log</button>:tab(planner)}
    {tab(insights)}
    <button onClick={openMenu}><Menu size={21}/>More</button>
  </div>;
}
function PageHeader({route,tick,canEdit,onAdd}){
  const {icon:Icon,title,id,description,action}=route;
  return <div className="pagehead">
    <div className="pagehead-copy">
      <div className="eyedate"><CalendarDays size={13}/>{stamp(tick,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>
      <div className="page-heading-line"><span className="page-mark" aria-hidden="true"><Icon size={22}/></span><h1>{title||id}</h1></div>
      {description&&<p>{description}</p>}
    </div>
    {canEdit&&action&&<button className="primary headadd" onClick={onAdd}><Plus size={17}/>{action==='reminder'?'Add reminder':'Add entry'}</button>}
  </div>;
}
function StageRibbon({stage}) {
  const stages = ['Pregnancy','Newborn','Baby','Toddler','Child','Teen','Adult'];
  return <div className="stagePills" aria-label="Life stages">
    {stages.map(name=><span key={name} className="pill" aria-current={name===stage?'step':undefined}>{name}</span>)}
  </div>;
}
async function api(path,body,csrf){const r=await fetch('/api/'+path,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf||''},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Object.assign(Error(data.error),{status:r.status});return data;}
function ActiveSleep({timer,go}){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id);},[]);
 const seconds=Math.max(0,Math.floor((now-Date.parse(timer.at))/1000));
 const elapsed=seconds<60?seconds+' sec':duration(Math.floor(seconds/60));
 return <button className="global-sleep" onClick={()=>go('Sleep tracker')}><MoonStar size={16}/><span>Sleep in progress <strong>{elapsed}</strong></span><ArrowRight size={15}/></button>;
}
function ActiveFeed({timer,go}){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id);},[]);
 const seconds=Math.max(0,Math.floor((now-Date.parse(timer.at))/1000));
 const elapsed=seconds<60?seconds+' sec':duration(Math.floor(seconds/60));
 return <button className="global-sleep" onClick={()=>go('Feeding lab')}><Clock3 size={16}/><span>{timer.kind==='pump'?'Pumping':'Nursing'} ({timer.side}) <strong>{elapsed}</strong></span><ArrowRight size={15}/></button>;
}
function App(){
 const [mobile,setMobile]=useState(()=>matchMedia('(max-width: 840px)').matches);
 const menuButton=useRef(null);
 const [state,setState]=useState(null),[locked,setLocked]=useState(false),[error,setError]=useState(''),[id,setId]=useState(''),[page,setPage]=useState(()=>pageFromHash(location.hash)),[day,setDay]=useState(localDay()),[filter,setFilter]=useState('all'),[drawer,setDrawer]=useState(false),[modal,setModal]=useState(null),[message,setMessage]=useState(''),[dark,setDark]=useState(localStorage.getItem('lifelog-theme')==='dark'),[tick,setTick]=useState(Date.now()),[pendingCount,setPendingCount]=useState(()=>listPendingActions().length);
 const alerts=useReminderAlerts(state?.reminders,tick,state?.me);
 const toastT=useRef();const toast=(text,undo)=>{clearTimeout(toastT.current);setMessage({text,undo});toastT.current=setTimeout(()=>setMessage(''),undo?15000:3400);};
 const closeMenu=()=>{setDrawer(false);requestAnimationFrame(()=>menuButton.current?.focus());};
 useEffect(()=>{
   const media=matchMedia('(max-width: 840px)');
   const change=()=>{setMobile(media.matches);if(!media.matches)setDrawer(false);};
   media.addEventListener('change',change);
   return ()=>media.removeEventListener('change',change);
 },[]);
 useEffect(()=>{
   if(!mobile||!drawer)return;
   document.querySelector('.rail-close')?.focus();
   const closeOnEscape=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))closeMenu();};
   window.addEventListener('keydown',closeOnEscape);
   return ()=>window.removeEventListener('keydown',closeOnEscape);
 },[drawer,mobile]);
 const refresh=async()=>{const s=await api('state');setState(s);setLocked(false);setError('');return s;};
 const syncOffline=async(csrfToken)=>{
   const {flushed,remaining}=await flushPendingActions((path,body)=>api(path,body,csrfToken));
   setPendingCount(remaining.length);
   if(flushed>0){await refresh();toast('Synced '+flushed+' offline '+ (flushed===1?'entry':'entries')+'.');}
 };
 const enter=async(code)=>{await api(code?'login':'demo',code?{code}:{});sessionStorage.setItem('lifelog-returning','1');const s=await refresh();await syncOffline(s.csrf);};
 useEffect(()=>{refresh().then(s=>syncOffline(s.csrf)).catch(async e=>{if(e.status===401){if(location.protocol==='https:'||sessionStorage.getItem('lifelog-returning'))setLocked(true);else try{await enter();}catch(e){setError(e.message);}}else setError(e.message);});},[]);
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('lifelog-theme',dark?'dark':'light');},[dark]);
 useEffect(()=>{const onStorage=e=>{if(e.key==='lifelog-theme')setDark(e.newValue==='dark');};window.addEventListener('storage',onStorage);return()=>window.removeEventListener('storage',onStorage);},[]);
 useEffect(()=>{const t=setInterval(()=>setTick(Date.now()),5000);const h=()=>{setPage(pageFromHash(location.hash));setModal(null);setDrawer(false);};window.addEventListener('hashchange',h);return()=>{clearInterval(t);window.removeEventListener('hashchange',h);};},[]);
 useEffect(()=>{
   if(!state)return;
   const check=()=>{if(document.visibilityState==='visible')refresh().then(s=>syncOffline(s.csrf)).catch(e=>{if(e.status===401){clearPendingActions();setPendingCount(0);setState(null);setModal(null);setLocked(true);}});};
   const onOnline=()=>syncOffline(state.csrf);
   document.addEventListener('visibilitychange',check);
   window.addEventListener('online',onOnline);
   const t=setTimeout(()=>{clearPendingActions();setPendingCount(0);setState(null);setModal(null);setLocked(true);},3600000);
   return()=>{clearTimeout(t);document.removeEventListener('visibilitychange',check);window.removeEventListener('online',onOnline);};
 },[state]);
 const go=n=>{setDrawer(false);setModal(null);setPage(n);location.hash=encodeURIComponent(n);window.scrollTo(0,0);if(drawer)requestAnimationFrame(()=>document.getElementById('main-content')?.focus());};
 const mutate=async(path,body)=>{try{const result=await api(path,body,state.csrf);if(path!=='logout')await refresh();return result;}catch(e){if(!e.status&&path==='entry'){const next=enqueuePendingAction(path,body);setPendingCount(next.length);return {ok:true,queued:true};}if(e.status===401){clearPendingActions();setPendingCount(0);setState(null);setModal(null);setLocked(true);}else if(e.status===409)await refresh().catch(()=>{});throw e;}};
 if(!state)return <div className="gate"><img src="/icon.svg" width="52" alt=""/><h1>LifeLog</h1><p>{locked?'Unlock your private workspace':error||'Opening your family workspace…'}</p>{locked&&<><AsyncForm button="Unlock workspace" save={v=>enter(v.code)}><label>Workspace access key<input name="code" type="password" required autoComplete="off"/></label></AsyncForm>{location.protocol!=='https:'&&<button className="link" onClick={()=>enter().catch(e=>setError(e.message))}>Open a fresh fictional demo <ArrowRight size={15}/></button>}{error&&<p role="alert">{error}</p>}</>}{!locked&&error&&<button onClick={()=>location.reload()}>Try again</button>}</div>;
 const p=state.profiles.find(x=>x.id===id)||state.profiles[0],info=profileInfo(p),reminders=state.reminders.filter(r=>r.profile===p.id).sort((a,b)=>a.due.localeCompare(b.due)),canEdit=state.me.role!=='viewer',owner=state.me.role==='owner';
 const records=recent(state.entries.filter(row=>row.profile===p.id));
 const entries=records.filter(row=>!row.archived);
 const removed=records.filter(row=>row.archived);
 const selectProfile=i=>{setId(i);setModal(null);setFilter('all');setDay(localDay());setDrawer(false);};
 const add=(type='feed')=>setModal({kind:'entry',type}),openEntry=e=>setModal({kind:'detail',entry:e}),openRem=r=>setModal({kind:'remdetail',rem:r});
 const due=reminders.filter(r=>!r.done&&Date.parse(r.due)<=tick);
 const props={p,entries,removed,reminders,go,day,setDay,filter,setFilter,openEntry,openRem,canEdit,owner,add,mutate,state,setModal,toast,selectProfile,tick,alerts,refresh,filterLog:(type,d)=>{setFilter(type);setDay(d);go('Daily log');}};
 const route=pageFor(page);
 return <div className="app"><a className="skip-link" inert={mobile&&drawer} href="#main-content" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus();}}>Skip to content</a>{drawer&&<button className="scrim" tabIndex={-1} aria-label="Close menu" onClick={closeMenu}/>}
 <Sidebar drawer={drawer} mobile={mobile} profile={p} info={info} page={page} go={go} setModal={setModal} state={state} close={closeMenu}/>
 <div className="workspace" inert={mobile&&drawer}><header className="topbar">
   <button ref={menuButton} className="mobilemenu iconbtn" aria-label="Open menu" aria-controls="workspace-navigation" aria-expanded={drawer} onClick={()=>setDrawer(true)}><Menu size={21}/></button>
   <div className="mobile-brand"><img src="/icon.svg" alt=""/><strong>LifeLog</strong></div>
   <button className="top-profile" onClick={()=>setModal({kind:'switch'})}><Avatar id={p.avatar||(p.kind==='pregnancy'?'moon':'bear')}/><span>{p.name}</span><ChevronsUpDown size={13}/></button>
   <div className="top-shortcuts" aria-label="Quick shortcuts">
     <button type="button" className="top-pill top-pill-mint" onClick={()=>canEdit?add(p.kind==='pregnancy'?'note':'feed'):go('Daily log')}>{p.kind==='pregnancy'?'Quick note':'Quick bottle'}</button>
     <button type="button" className="top-pill top-pill-blue" onClick={()=>go('Baby catalogue')}>Chemist Warehouse</button>
     <button type="button" className="top-pill top-pill-violet" onClick={()=>go('LifeLog assistant')}>Calm AI helper</button>
   </div>
   <span className="demo"><i/> Fictional demo</span>
   <button className="iconbtn" onClick={()=>setDark(!dark)} aria-label={dark?'Switch to light mode':'Switch to dark mode'}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
   <button className="iconbtn bell" aria-label="Open reminders" onClick={()=>go('Care planner')}><Bell size={18}/>{due.length>0&&<i/>}</button>
 </header>
 {page!=='Sleep tracker'&&state.sleepTimers?.[p.id]&&<ActiveSleep timer={state.sleepTimers[p.id]} go={go}/>}
 {page!=='Feeding lab'&&state.feedTimers?.[p.id]&&<ActiveFeed timer={state.feedTimers[p.id]} go={go}/>}
 {pendingCount>0&&<div className="dueAlert" role="status"><span>Saved offline · {pendingCount} pending {pendingCount===1?'entry':'entries'}</span><button className="btn" onClick={()=>syncOffline(state.csrf)}><RefreshCw size={14}/>Sync now</button></div>}
 <main key={page} id="main-content" className={page==='Overview'?'today-page':undefined} tabIndex={-1}>
 <PageHeader route={route} tick={tick} canEdit={canEdit} onAdd={()=>
   route.action==='reminder'?setModal({kind:'reminder'}):add(p.kind==='pregnancy'?'note':'feed')}/>
 {due.length>0&&page!=='Care planner'&&page!=='Overview'&&<button className="dueAlert" onClick={()=>go('Care planner')}><Bell size={16}/>{due.length} care reminder{due.length===1?' is':'s are'} due<ArrowRight size={15}/></button>}
 {page==='Growth & profile'&&<StageRibbon stage={info.stage}/>}
 {page==='Overview'?<Dashboard {...props}/>:<Pages key={p.id+page} {...props} page={page}/>}
 <footer><span><LockKeyhole size={12}/> Private family workspace</span><span>LifeLog · Australia</span></footer></main></div>
 <MobileTabs page={page} go={go} inactive={mobile&&drawer} canEdit={canEdit} openLog={()=>setModal({kind:'logpicker'})} openMenu={()=>setDrawer(true)}/>
 {modal&&<Forms key={modal.kind+(modal.type||'')} {...props} modal={modal} close={()=>setModal(null)} logout={async()=>{clearPendingActions();setPendingCount(0);await mutate('logout',{});setState(null);setLocked(true);setModal(null);}}/>}
 {message&&<div className="toast"><span role="status"><Check size={17}/>{message.text}</span>{message.undo&&<button className="btn" onClick={async()=>{
   const undo=message.undo;
   toast('Undoing entry…');
   try{await undo();toast('Entry undone.');}catch(error){toast(error.message);}
 }}>Undo</button>}</div>}</div>;
}
createRoot(document.getElementById('root')).render(<App/>);

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    window.__lifelogInstallPrompt = event;
    window.dispatchEvent(new Event('lifelog-install-ready'));
  });
  if (!navigator.webdriver && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
}
