import {useEffect,useRef,useState} from 'react';
import {readReminderSound,ringReminder} from './reminderSounds.js';
import {inQuietHours,isClockTime,quietDefaults,receivesReminder} from './notificationRules.js';
export {inQuietHours} from './notificationRules.js';

function readQuietHours(){
  try{
    const value=JSON.parse(localStorage.getItem('lifelog-quiet-hours'));
    if(isClockTime(value?.start)&&isClockTime(value?.end))return {...value,enabled:value.enabled===true};
  }catch{}
  return quietDefaults;
}

export function useReminderAlerts(reminders,tick,me){
  const [sound,setSound]=useState(false);
  const [soundSettings,setSoundSettings]=useState(readReminderSound);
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
  function updateSound(change){
    setSoundSettings(previous=>{
      const next={...previous,...change};
      try{localStorage.setItem('lifelog-reminder-sound',JSON.stringify(next));}catch{}
      return next;
    });
  }
  async function playTone(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)throw Error('This browser cannot play reminder tones.');
    audio.current??=new Audio();
    await audio.current.resume();
    ringReminder(audio.current,soundSettings);
  }
  async function previewTone(){
    try{
      await playTone();
      setStatus(soundSettings.volume?'Reminder tone played.':'Reminder tone volume is muted.');
    }catch{setStatus('This browser could not play the reminder tone.');}
  }
  async function notify(test=false){
    const title=test?'LifeLog test alert':'LifeLog reminder';
    const options={body:test?'This browser can display LifeLog alerts.':'Open your private care planner for details.',
      tag:'lifelog-care',silent:true};
    const worker=await navigator.serviceWorker?.getRegistration();
    if(worker?.active)return worker.showNotification(title,options);
    const alert=new Notification(title,options);
    visibleAlerts.current.forEach(item=>item.close());
    visibleAlerts.current.add(alert);
    alert.onclose=()=>visibleAlerts.current.delete(alert);
    alert.onclick=()=>{window.focus();alert.close();};
  }
  async function testAlert(){
    if(!sound&&!notifications){setStatus('Enable a delivery method before testing.');return;}
    const outcomes=[];
    if(sound){
      try{await playTone();outcomes.push(soundSettings.volume?'Test chime played.':'Reminder tone volume is muted.');}
      catch{outcomes.push('The browser could not play the test chime.');}
    }
    if(notifications){
      try{await notify(true);outcomes.push('Test browser alert requested.');}
      catch{outcomes.push('The browser rejected the test alert.');}
    }
    setStatus(outcomes.join(' '));
  }
  async function toggleSound(){
    if(sound){setSound(false);return;}
    try{
      await playTone();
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
      await notify(true);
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
      return receivesReminder(item,me)&&!item.done&&dueAt>=enabledAt.current&&dueAt<=tick&&!seen.current.has(item.id+item.due);
    });
    if(!due.length)return;
    due.forEach(item=>seen.current.add(item.id+item.due));
    if(inQuietHours(tick,quiet)||due.every(item=>inQuietHours(item.due,quiet)))return;
    if(sound&&audio.current?.state==='running')ringReminder(audio.current,soundSettings);
    if(notifications){
      notify().catch(()=>{setNotifications(false);setStatus('Browser alerts stopped. Your reminders remain in the care planner.');});
    }
  },[reminders,tick,sound,notifications,me,quiet,soundSettings]);
  return {sound,notifications,status,toggleSound,toggleNotifications,quiet,updateQuiet,testAlert,soundSettings,updateSound,previewTone};
}
