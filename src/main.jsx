import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowRight,Bell,CalendarDays,Check,ChevronDown,ChevronRight,ChevronsUpDown,Clock3,LockKeyhole,Menu,Moon,MoonStar,Plus,Search,Sun,X} from 'lucide-react';
import {duration,localDay,profileInfo,recent,stamp} from './domain.js';
import Dashboard from './Dashboard.jsx';
import {AsyncForm,Avatar,Modal} from './ui.jsx';
import Pages from './Pages.jsx';
import Forms from './Forms.jsx';
import {LiveNotch} from './LiveWidgets.jsx';
import './style.css';
import './care-tools.css';
import './interface.css';
import './studio-layout.css';
import './lifelog.css';
import './studios.css';
import './aurora-ui.css';
import './care-design.css';
import './workspace-design.css';
import './fieldnotes.css';
import './studio-console.css';
import './theme.css';
import './theme-layouts.css';
import './nursery.css';
import './theme-signatures.css';
import './workspace-refresh.css';
import './studio-workspaces.css';
import './lifelog-reframe.css';
import './astra-ui.css';
import './family.css';
import AssistantDock from './AssistantDock.jsx';
import {linkLocalAccount,loadAccountPlan} from './accountPlans.js';
import {loadLocalePrefs} from './regionConfig.js';
import {useReminderAlerts} from './reminderAlerts.js';
import {BrandMark,PageAtmosphere,ThemeEmoji} from './Identity.jsx';
import {mobileDestinations,navigation,pageFor,pageFromHash} from './navigation.js';
import {useWorkspace} from './useWorkspace.js';
import {DraftStatus} from './DraftStatus.jsx';
import {WorkspaceDirectory} from './WorkspaceDirectory.jsx';
const simDevice=typeof location!=='undefined'?new URLSearchParams(location.search).get('sim'):'';
function Sidebar({drawer,mobile,profile,info,page,go,setModal,state,close}){
 const selected=pageFor(page).railParent||page;
 const [expanded,setExpanded]=useState({});
 function groupOpen(label){
   const chosen=expanded[label];
   return chosen?chosen.open:true;
 }
 function renderLink({id,title,icon:Icon,railParent,preview}){
   if(railParent||(simDevice&&preview))return null;
   const active=selected===id;
   return <button key={id} type="button" aria-current={active?'page':undefined}
     className={active?'nav active':'nav'} onClick={()=>go(id)}>
     <Icon size={17} aria-hidden="true"/>
     <span>{title||id}</span>
     {active&&<ChevronRight className="rail-current-arrow" size={15} aria-hidden="true"/>}
   </button>;
 }
 return <aside id="workspace-navigation" inert={mobile&&!drawer} className={drawer?'side show':'side'}>
   {mobile&&drawer&&<button className="rail-close iconbtn" aria-label="Close workspace menu" onClick={close}><X size={18}/></button>}
   <div className="brand"><BrandMark/><div><b>LifeLog</b><small>Private Family Care</small></div></div>
   <button className="profileSelect" onClick={()=>setModal({kind:'switch'})}>
     <Avatar id={profile.avatar||(profile.kind==='pregnancy'?'moon':'bear')}/><span><strong>{profile.name}</strong><small>{info.age} · {info.stage}</small></span><ChevronsUpDown size={15}/>
   </button>
   <nav aria-label="Workspace">
     {navigation.map(({label,pages,disclosure,icon:Icon},index)=>{
       if(!disclosure)return <div className="rail-group" key={label}>{pages.map(renderLink)}</div>;
       const open=groupOpen(label,pages);
       const id='rail-group-'+index;
       return <div className="rail-settings" key={label}>
         <button type="button" className="nav rail-disclosure" aria-expanded={open} aria-controls={id}
           onClick={()=>setExpanded(previous=>({...previous,[label]:{route:page,open:!open}}))}>
           <Icon size={17} aria-hidden="true"/><span>{label}</span><ChevronDown size={15} aria-hidden="true"/>
         </button>
         <div id={id} className="rail-settings-pages" hidden={!open}>{pages.map(renderLink)}</div>
       </div>;
     })}
   </nav>
   <div className="sidebottom">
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
  const {title,id,description,action,section,mood}=route;
  if(id==='Overview')return <header className="day-heading">
    <h1>Today</h1><span>{stamp(tick,{weekday:'long',day:'numeric',month:'long'})}</span>
    {canEdit&&<button className="primary" onClick={onAdd}><Plus size={17}/>Add entry</button>}
  </header>;
  return <div className="pagehead" data-mood={mood}>
    <PageAtmosphere/>
    <div className="pagehead-copy">
      <div className="eyedate"><CalendarDays size={13}/>{id==='Overview'?stamp(tick,{weekday:'long',day:'numeric',month:'long'}):section}</div>
      <div className="page-heading-line"><ThemeEmoji kind={mood}/><h1>{title||id}</h1></div>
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
 const [id,setId]=useState(''),[page,setPage]=useState(()=>pageFromHash(location.hash)),[day,setDay]=useState(localDay()),[filter,setFilter]=useState('all'),[drawer,setDrawer]=useState(false),[modal,setModal]=useState(null);
 const workspace=useWorkspace(setModal);
 const {state,locked,error,setError,message,dark,setDark,tick,toast,refresh,mutate,enter,logout}=workspace;
 const alerts=useReminderAlerts(state?.reminders,tick,state?.me);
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
 useEffect(()=>{
   const onHash=()=>{setPage(pageFromHash(location.hash));setModal(null);setDrawer(false);};
   window.addEventListener('hashchange',onHash);
   return ()=>window.removeEventListener('hashchange',onHash);
 },[]);
 useEffect(()=>{
   const syncLang=()=>{const l=loadLocalePrefs().lang;document.documentElement.lang=l==='en'?'en-AU':l;};
   syncLang();
   window.addEventListener('lifelog-locale-changed',syncLang);
   return ()=>window.removeEventListener('lifelog-locale-changed',syncLang);
 },[]);
 const canSearch=Boolean(state?.profiles.length)&&!modal&&!drawer;
 useEffect(()=>{
   if(!canSearch)return;
   const shortcut=event=>{
     if(!(event.metaKey||event.ctrlKey)||event.key.toLowerCase()!=='k'||event.altKey)return;
     event.preventDefault();
     setModal({kind:'search'});
   };
   window.addEventListener('keydown',shortcut);
   return ()=>window.removeEventListener('keydown',shortcut);
 },[canSearch]);
 const go=n=>{setDrawer(false);setModal(null);setPage(n);location.hash=encodeURIComponent(n);window.scrollTo(0,0);if(drawer)requestAnimationFrame(()=>document.getElementById('main-content')?.focus());};
 if(!state)return <div className="gate"><div className="gate-card"><BrandMark/><h1>LifeLog</h1><p>{locked?'Sign in or create your private family account to continue':error||'Opening your family workspace…'}</p>{locked&&<><AsyncForm button="Unlock workspace" save={v=>enter(v.code)}><label>Workspace access key<input name="code" type="password" required autoComplete="off"/></label></AsyncForm>{location.protocol!=='https:'&&<div className="stack" style={{gap:8,width:'100%',maxWidth:340}}><button type="button" className="btn" onClick={()=>{linkLocalAccount(loadAccountPlan(),{provider:'apple',email:'alex.bennett@icloud.example',name:'Apple Account'});return enter().catch(e=>setError(e.message));}}>Continue with Apple</button><button type="button" className="btn" onClick={()=>{linkLocalAccount(loadAccountPlan(),{provider:'google',email:'alex.bennett@gmail.example',name:'Google Account'});return enter().catch(e=>setError(e.message));}}>Continue with Google</button><form className="stack" style={{gap:6}} onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const email=String(fd.get('email')||'').trim();if(!email)return;linkLocalAccount(loadAccountPlan(),{provider:'email',email,name:email.split('@')[0]});enter().catch(err=>setError(err.message));}}><input type="email" name="email" required placeholder="Sign up or sign in with email…"/><button type="submit" className="primary">Sign up / Sign in with Email</button></form></div>}{error&&<p role="alert">{error}</p>}</>}{!locked&&error&&<button onClick={()=>location.reload()}>Try again</button>}</div></div>;
 if(!state.profiles.length)return <div className="gate"><BrandMark/><h1>No profiles shared</h1><p>Ask the workspace owner to share an active family profile.</p><AsyncForm button="Lock workspace" save={logout}/></div>;
 const p=state.profiles.find(x=>x.id===id)||state.profiles[0],info=profileInfo(p),reminders=state.reminders.filter(r=>r.profile===p.id).sort((a,b)=>a.due.localeCompare(b.due)),canEdit=state.me.role!=='viewer',owner=state.me.role==='owner';
 const records=recent(state.entries.filter(row=>row.profile===p.id));
 const entries=records.filter(row=>!row.archived);
 const removed=records.filter(row=>row.archived);
 const selectProfile=i=>{setId(i);setModal(null);setFilter('all');setDay(localDay());setDrawer(false);};
 const add=(type='feed')=>setModal({kind:'entry',type}),openEntry=e=>setModal({kind:'detail',entry:e}),openRem=r=>setModal({kind:'remdetail',rem:r});
 const due=reminders.filter(r=>!r.done&&Date.parse(r.due)<=tick);
 const props={p,entries,removed,reminders,go,day,setDay,filter,setFilter,openEntry,openRem,canEdit,owner,add,mutate,state,setModal,toast,selectProfile,tick,alerts,refresh,preferences:workspace,filterLog:(type,d)=>{setFilter(type);setDay(d);go('Daily log');}};
 const route=pageFor(page);
 return <div className="app"><a className="skip-link" inert={mobile&&drawer} href="#main-content" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus();}}>Skip to content</a>{drawer&&<button className="scrim" tabIndex={-1} aria-label="Close menu" onClick={closeMenu}/>}
 <Sidebar drawer={drawer} mobile={mobile} profile={p} info={info} page={page} go={go} setModal={setModal} state={state} close={closeMenu}/>
 <div className="workspace" inert={mobile&&drawer}><header className="topbar">
   <button ref={menuButton} className="mobilemenu iconbtn" aria-label="Open menu" aria-controls="workspace-navigation" aria-expanded={drawer} onClick={()=>setDrawer(true)}><Menu size={21}/></button>
   <div className="mobile-brand"><BrandMark/><strong>LifeLog</strong></div>
   <div className="workspace-location" aria-hidden="true">{route.section}<ChevronRight size={13}/><b>{route.title||route.id}</b></div>
   {page!=='Overview'&&p.kind!=='pregnancy'&&<LiveNotch p={p} entries={entries} reminders={reminders} state={state} go={go}/>}
   <button className="workspace-search" type="button" aria-label="Find a screen" onClick={()=>setModal({kind:'search'})}>
     <Search size={17}/><span>Find a screen</span>
   </button>
   <button className="iconbtn" onClick={()=>setDark(!dark)} aria-label={dark?'Switch to light mode':'Switch to dark mode'}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>
   <button className="iconbtn bell" aria-label="Open reminders" onClick={()=>go('Care planner')}><Bell size={18}/>{due.length>0&&<i/>}</button>
 </header>
 {page!=='Sleep tracker'&&state.sleepTimers?.[p.id]&&<ActiveSleep timer={state.sleepTimers[p.id]} go={go}/>}
 {page!=='Feeding lab'&&state.feedTimers?.[p.id]&&<ActiveFeed timer={state.feedTimers[p.id]} go={go}/>}
 <DraftStatus workspace={workspace}/>
 <main key={page} data-mood={route.mood||'daily'} id="main-content" className={page==='Overview'?'today-page':undefined} tabIndex={-1}>
 <PageHeader route={route} tick={tick} canEdit={canEdit} onAdd={()=>
   route.action==='reminder'?setModal({kind:'reminder'}):add(p.kind==='pregnancy'?'note':'feed')}/>
 {due.length>0&&page!=='Care planner'&&page!=='Overview'&&<button className="dueAlert" onClick={()=>go('Care planner')}><Bell size={16}/>{due.length} care reminder{due.length===1?' is':'s are'} due<ArrowRight size={15}/></button>}
 {page==='Growth & profile'&&<StageRibbon stage={info.stage}/>}
 {page==='Overview'?<Dashboard {...props}/>:<Pages key={p.id+page} {...props} page={page}/>}
 <footer><span><LockKeyhole size={12}/> Private family workspace</span><span>LifeLog · Australia</span></footer></main></div>
 <AssistantDock key={p.id} {...{p,entries,reminders,page,go,openEntry,state,setModal,canEdit}}/>
 <MobileTabs page={page} go={go} inactive={mobile&&drawer} canEdit={canEdit} openLog={()=>setModal({kind:'logpicker'})} openMenu={()=>setDrawer(true)}/>
 {modal?.kind==='search'&&<Modal title="Find a screen" close={()=>setModal(null)}>
   <WorkspaceDirectory go={go} includePreviews={!simDevice} focusSearch/>
 </Modal>}
 {modal&&modal.kind!=='search'&&<Forms key={modal.kind+(modal.type||'')} {...props} modal={modal} close={()=>setModal(null)} logout={logout}/>}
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
