import {useEffect,useRef,useState} from 'react';
import {request} from './useWorkspace.js';

function decodeApplicationKey(key){
  const base64=key.replace(/-/g,'+').replace(/_/g,'/');
  return Uint8Array.from(atob(base64),char=>char.charCodeAt(0));
}

const receiptKey='lifelog-last-push-check';

function lastReceipt(){
  try{
    const at=localStorage.getItem(receiptKey);
    return at&&Number.isFinite(Date.parse(at))?at:null;
  }catch{return null;}
}

export function usePushAlerts(csrf){
  const [config,setConfig]=useState(null);
  const [registration,setRegistration]=useState(null);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [needsReset,setNeedsReset]=useState(false);
  const [confirmedAt,setConfirmedAt]=useState(lastReceipt);
  const [permission,setPermission]=useState(()=>globalThis.Notification?.permission);
  const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const pending=useRef(null);
  const supported=window.isSecureContext&&'PushManager' in window&&'serviceWorker' in navigator;
  const readiness=!window.isSecureContext?'Open this workspace over trusted HTTPS.':
    appleMobile&&!installed?'In Safari, use Share, then Add to Home Screen. Open LifeLog from its new icon.':
    !supported?'This browser does not expose Web Push.':
    permission==='denied'?'Allow notifications in your browser or device settings, then reopen this screen.':null;

  useEffect(()=>{
    if(!csrf)return;
    let mounted=true;
    request('push').then(async server=>{
      if(!mounted)return;
      setConfig(server);
      if(!supported||!server.publicKey)return;
      await navigator.serviceWorker.register('/sw.js');
      const worker=await navigator.serviceWorker.ready;
      if(!mounted)return;
      setRegistration(worker);
      if(server.active&&!await worker.pushManager.getSubscription()){
        await request('push/disable',{},csrf);
        if(!mounted)return;
        setConfig(current=>({...current,active:false}));
        setStatus('The browser subscription was removed. Enable push to reconnect.');
      }
    }).catch(()=>{if(mounted)setStatus('Push settings could not be loaded.');});
    return ()=>{mounted=false;};
  },[csrf,supported]);

  useEffect(()=>{
    if(!supported)return;
    const workerUrl=new URL('/sw.js',location.href).href;
    const receive=event=>{
      if(event.source?.scriptURL!==workerUrl||!pending.current||
         event.data?.type!=='lifelog-push-received'||event.data.receipt!==pending.current.id)return;
      clearTimeout(pending.current.timer);
      pending.current=null;
      const at=new Date().toISOString();
      setConfirmedAt(at);
      try{localStorage.setItem(receiptKey,at);}catch{}
      setStatus('Test notification received on this device.');
    };
    navigator.serviceWorker.addEventListener('message',receive);
    return ()=>{
      navigator.serviceWorker.removeEventListener('message',receive);
      clearTimeout(pending.current?.timer);
      pending.current=null;
    };
  },[supported,csrf]);

  async function enable(quiet){
    setBusy(true);
    try{
      const subscription=await registration.pushManager.subscribe({
        userVisibleOnly:true,applicationServerKey:decodeApplicationKey(config.publicKey),
      });
      const {endpoint,keys}=subscription.toJSON();
      await request('push',{subscription:{endpoint,keys},quiet},csrf);
      setConfig(current=>({...current,active:true}));
      setNeedsReset(false);
      setStatus('Push notifications enabled for this session.');
    }catch(error){
      if(error.name==='InvalidStateError'){
        setNeedsReset(true);
        setStatus('The browser has an old push subscription. Reset the link, then enable push again.');
      }else setStatus(error.name==='NotAllowedError'?'Notification permission was declined. Check your device’s notification settings.':error.message);
    }finally{setBusy(false);setPermission(globalThis.Notification?.permission);}
  }

  async function disable(){
    setBusy(true);
    try{
      await request('push/disable',{},csrf);
      setConfig(current=>({...current,active:false}));
      setStatus('Push notifications are off.');
      const subscription=await registration.pushManager.getSubscription();
      if(subscription)await subscription.unsubscribe();
      setNeedsReset(false);
    }catch(error){setStatus(error.message);}
    finally{setBusy(false);}
  }

  async function test(){
    const id=crypto.randomUUID();
    clearTimeout(pending.current?.timer);
    pending.current={id,timer:null};
    setBusy(true);
    setStatus('Sending a test push…');
    try{
      await request('push/test',{receipt:id},csrf);
      if(pending.current?.id!==id)return;
      setStatus('The push service accepted the test. Waiting for this device to confirm receipt…');
      pending.current.timer=setTimeout(()=>{
        pending.current=null;
        setStatus('No receipt yet. Check your device’s notification settings and try again.');
      },15000);
    }catch(error){
      pending.current=null;
      if(error.status===410)setConfig(current=>({...current,active:false}));
      setStatus(error.message);
    }finally{setBusy(false);}
  }

  async function saveQuiet(quiet){
    setBusy(true);
    try{
      await request('push/quiet',{quiet},csrf);
      setStatus('Quiet hours saved for push notifications.');
    }catch(error){setStatus(error.message);}
    finally{setBusy(false);}
  }

  return {config,registration,supported,busy,status,enable,disable,test,saveQuiet,needsReset,confirmedAt,readiness};
}
