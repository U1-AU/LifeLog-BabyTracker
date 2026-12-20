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
  const [manager,setManager]=useState(null);
  const [backgroundResult,setBackgroundResult]=useState('');
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [needsReset,setNeedsReset]=useState(false);
  const [confirmedAt,setConfirmedAt]=useState(lastReceipt);
  const [permission,setPermission]=useState(()=>globalThis.Notification?.permission);
  const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const pending=useRef(null);
  const nativeManager=window.pushManager;
  const supported=window.isSecureContext&&Boolean(nativeManager||('PushManager' in window&&'serviceWorker' in navigator));
  const readiness=!window.isSecureContext?'Open this workspace over trusted HTTPS.':
    appleMobile&&!installed?'In Safari, use Share, then Add to Home Screen. Open LifeLog from its new icon.':
    !supported?'This browser does not expose Web Push.':
    permission==='denied'?'Allow notifications in your browser or device settings, then reopen this screen.':null;

  async function checkBackground(run){
    if(!run){setBackgroundResult('');return;}
    const receipt=await globalThis.caches?.match('/__lifelog_push_receipt',{cacheName:'lifelog-push-receipts'})
      .then(response=>response?.json()).catch(()=>null);
    if(receipt?.receipt===run.receipt){
      setBackgroundResult('This device displayed the scheduled test.');
      setConfirmedAt(receipt.at);
    }else if(run.state==='scheduled'){
      setBackgroundResult('Test scheduled for about one minute from now. Close LifeLog without locking the workspace.');
    }else if(run.state==='accepted'){
      setBackgroundResult('The push provider accepted the scheduled test. Check your device’s notification centre to confirm display.');
    }else{
      setBackgroundResult('The scheduled test was not accepted. Check the workspace server connection and try again.');
    }
  }

  useEffect(()=>{
    if(!csrf)return;
    let mounted=true;
    let settingsLoaded=false;
    request('push').then(async server=>{
      if(!mounted)return;
      settingsLoaded=true;
      setConfig(server);
      void checkBackground(server.testRun);
      if(!supported||!server.publicKey||(appleMobile&&!installed))return;
      let pushManager=nativeManager;
      if(!pushManager){
        await navigator.serviceWorker.register('/sw.js');
        const worker=await navigator.serviceWorker.ready;
        pushManager=worker.pushManager;
      }
      if(!mounted)return;
      setManager(pushManager);
      if(server.active&&!await pushManager.getSubscription()){
        await request('push/disable',{},csrf);
        if(!mounted)return;
        setConfig(current=>({...current,active:false}));
        setStatus('The browser subscription was removed. Enable push to reconnect.');
      }
    }).catch(error=>{
      if(!mounted)return;
      if(!settingsLoaded){setStatus('Push settings could not be loaded.');return;}
      if(error.name==='SecurityError'){
        setStatus('The browser could not verify the push worker. Check that this device trusts the private HTTPS certificate and has an enrolled identity.');
        return;
      }
      setStatus('The push worker could not be started. Reload LifeLog to retry.');
    });
    return ()=>{mounted=false;};
  },[csrf,supported,nativeManager,appleMobile,installed]);

  useEffect(()=>{
    if(!supported||!navigator.serviceWorker)return;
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
      const subscription=await manager.subscribe({
        userVisibleOnly:true,applicationServerKey:decodeApplicationKey(config.publicKey),
      });
      const {endpoint,keys}=subscription.toJSON();
      await request('push',{subscription:{endpoint,keys},quiet,mobile:location.pathname.startsWith('/mobile/')},csrf);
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
      setBackgroundResult('');
      const subscription=await manager?.getSubscription();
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

  async function backgroundTest(){
    setBusy(true);
    try{
      const run=await request('push/test',{receipt:crypto.randomUUID(),background:true},csrf);
      await checkBackground(run);
    }catch(error){setBackgroundResult(error.message);}
    finally{setBusy(false);}
  }

  async function refreshBackground(){
    try{
      const server=await request('push');
      setConfig(server);
      await checkBackground(server.testRun);
    }catch(error){setBackgroundResult(error.message);}
  }

  async function saveQuiet(quiet){
    setBusy(true);
    try{
      await request('push/quiet',{quiet},csrf);
      setStatus('Quiet hours saved for push notifications.');
    }catch(error){setStatus(error.message);}
    finally{setBusy(false);}
  }

  return {config,manager,busy,status,enable,disable,test,saveQuiet,needsReset,confirmedAt,readiness,backgroundTest,backgroundResult,refreshBackground};
}
