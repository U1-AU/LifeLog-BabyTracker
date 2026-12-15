import {useEffect,useRef,useState} from 'react';
import {stamp} from './domain.js';

const quietDefaults={enabled:false,start:'22:00',end:'07:00'};
export function inQuietHours(at,{enabled,start,end}){
  if(!enabled||start===end)return false;
  const time=stamp(at,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  return start<end?time>=start&&time<end:time>=start||time<end;
}

function readQuietHours(){
  try{
    const value=JSON.parse(localStorage.getItem('lifelog-quiet-hours'));
    const valid=time=>typeof time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time);
    if(valid(value?.start)&&valid(value?.end))return {...value,enabled:value.enabled===true};
  }catch{}
  return quietDefaults;
}

function ring(context){
  const now=context.currentTime;
  for (const [offset,hz] of [[0,523],[.17,659]]){
    const tone=context.createOscillator();
    const gain=context.createGain();
    tone.frequency.value=hz;
    gain.gain.setValueAtTime(.001,now+offset);
    gain.gain.exponentialRampToValueAtTime(.06,now+offset+.04);
    gain.gain.exponentialRampToValueAtTime(.001,now+offset+.19);
    tone.connect(gain).connect(context.destination);
    tone.start(now+offset);
    tone.stop(now+offset+.2);
  }
}

export function useReminderAlerts(reminders,tick,me){
  const [sound,setSound]=useState(false);
  const [notifications,setNotifications]=useState(false);
  const [status,setStatus]=useState('');
  const [quiet,setQuiet]=useState(readQuietHours);
  const audio=useRef(null);
  const seen=useRef(new Set());
  const enabledAt=useRef(0);
  const visibleAlerts=useRef(new Set());
  function updateQuiet(change){setQuiet(old=>{
    const next={...old,...change};
    try{localStorage.setItem('lifelog-quiet-hours',JSON.stringify(next));}catch{}
    return next;
  });}
  function notify(test=false){
    const alert=new Notification(test?'LifeLog test alert':'LifeLog reminder',{
      body:test?'This browser can display LifeLog alerts.':'Open your private care planner for details.',
      tag:'lifelog-care',silent:true,
    });
    visibleAlerts.current.forEach(item=>item.close());
    visibleAlerts.current.add(alert);
    alert.onclose=()=>visibleAlerts.current.delete(alert);
    alert.onclick=()=>{window.focus();alert.close();};
  }
  async function testAlert(){
    if(!sound&&!notifications){setStatus('Enable a delivery method before testing.');return;}
    const outcomes=[];
    if(sound){
      try{await audio.current.resume();ring(audio.current);outcomes.push('Test chime played.');}
      catch{outcomes.push('The browser could not play the test chime.');}
    }
    if(notifications){
      try{notify(true);outcomes.push('Test browser alert requested.');}
      catch{outcomes.push('The browser rejected the test alert.');}
    }
    setStatus(outcomes.join(' '));
  }
  async function toggleSound(){
    if(sound){setSound(false);return;}
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      audio.current??=new Audio();
      await audio.current.resume();
      ring(audio.current);
      if(!notifications)enabledAt.current=Date.now();
      setSound(true);
      setStatus('Reminder sound enabled for this tab.');
    }catch{setStatus('This browser could not play the reminder sound.');}
  }
  async function toggleNotifications(){
    if(notifications){
      visibleAlerts.current.forEach(alert=>alert.close());
      visibleAlerts.current.clear();
      setNotifications(false);
      return;
    }
    try{
      if(!('Notification' in window)||await Notification.requestPermission()!=='granted'){
        setStatus('Browser alerts are unavailable or permission was declined.');
        return;
      }
      // Some browsers expose permission but support notifications only through a service worker.
      const probe=new Notification('LifeLog alerts enabled',{body:'Care reminders will use a generic message.',silent:true});
      probe.close();
      if(!sound)enabledAt.current=Date.now();
      setNotifications(true);
      setStatus('Browser alerts enabled for this tab.');
    }catch{setStatus('This browser does not support alerts from this tab.');}
  }
  useEffect(()=>{
    if(!reminders){
      audio.current?.close().catch(()=>{});
      audio.current=null;
      visibleAlerts.current.forEach(alert=>alert.close());
      visibleAlerts.current.clear();
      setSound(false);setNotifications(false);setStatus('');
      seen.current.clear();
      return;
    }
    if(!sound&&!notifications)return;
    const due=reminders.filter(item=>{
      const dueAt=Date.parse(item.due);
      const claimant=item.claimedBy===me?.id;
      const recipient=item.assigneeId===me?.id||(item.assigneeId===undefined&&item.assignee===me?.name);
      const shared=item.assigneeId===null||item.assignee==='Shared'||!item.assignee;
      return (item.claimedBy?claimant:recipient||shared)&&!item.done&&dueAt>=enabledAt.current&&dueAt<=tick&&!seen.current.has(item.id+item.due);
    });
    if(!due.length)return;
    due.forEach(item=>seen.current.add(item.id+item.due));
    if(inQuietHours(tick,quiet)||due.every(item=>inQuietHours(item.due,quiet)))return;
    if(sound&&audio.current?.state==='running')ring(audio.current);
    if(notifications){
      try{notify();}catch{setNotifications(false);setStatus('Browser alerts stopped. Your reminders remain in the care planner.');}
    }
  },[reminders,tick,sound,notifications,me,quiet]);
  return {sound,notifications,status,toggleSound,toggleNotifications,quiet,updateQuiet,testAlert};
}
