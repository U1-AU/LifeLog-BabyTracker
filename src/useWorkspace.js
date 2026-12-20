import {useCallback,useEffect,useRef,useState} from 'react';
import {useAppearance} from './useAppearance.js';
import {createOfflineQueue,removeLegacyDrafts} from './offlineQueue.js';

export async function request(path, body, csrf) {
  let response;
  try {
    response = await fetch('/api/'+path, body===undefined ? {cache:'no-store'} : {
      method:'POST',
      headers:{'Content-Type':'application/json','X-CSRF-Token':csrf||''},
      body:JSON.stringify(body),
    });
  } catch {
    throw Object.assign(Error('The workspace could not be reached.'),{offline:true});
  }
  const data=await response.json().catch(()=>null);
  if (!response.ok) throw Object.assign(Error(data?.error||'Request failed.'),{status:response.status});
  if (!data) throw Error('The workspace returned an invalid response.');
  return data;
}

function rememberedSession() {
  try {return sessionStorage.getItem('lifelog-returning');}
  catch {return null;}
}

function rememberSession() {
  try {sessionStorage.setItem('lifelog-returning','1');}
  catch {}
}

export function useWorkspace(closeModal) {
  const [state,setState]=useState(null);
  const [locked,setLocked]=useState(false);
  const [error,setError]=useState('');
  const appearance=useAppearance();
  const [message,setMessage]=useState(null);
  const [tick,setTick]=useState(Date.now());
  const [queue]=useState(createOfflineQueue);
  const [pendingCount,setPendingCount]=useState(0);
  const [syncError,setSyncError]=useState('');
  const [legacyDrafts,setLegacyDrafts]=useState(false);
  const toastTimer=useRef();
  const syncInProgress=useRef();
  const generation=useRef(0);

  const toast=useCallback((text,undo)=>{
    clearTimeout(toastTimer.current);
    setMessage({text,undo});
    toastTimer.current=setTimeout(()=>setMessage(null),undo?15000:3400);
  },[]);

  const lock=useCallback(()=>{
    generation.current++;
    queue.bind(undefined);
    setPendingCount(0);
    setSyncError('');
    setState(null);
    setLocked(true);
    setError('');
    setMessage(null);
    closeModal(null);
  },[queue,closeModal]);

  const refresh=useCallback(async()=>{
    const started=generation.current;
    const fresh=await request('state');
    if(started!==generation.current) throw Error('Workspace session changed.');
    queue.bind(fresh.me.id);
    setPendingCount(queue.list().length);
    setState(fresh);
    setLocked(false);
    setError('');
    rememberSession();
    return fresh;
  },[queue]);

  const syncOffline=useCallback((csrf)=>{
    if(syncInProgress.current) return syncInProgress.current;
    if(!queue.list().length) return Promise.resolve();
    const started=generation.current;
    syncInProgress.current=(async()=>{
      const {flushed,error:failure}=await queue.flush(body=>request('entry',body,csrf));
      if(started!==generation.current) return;
      setPendingCount(queue.list().length);
      if(failure?.status===401){lock();return;}
      setSyncError(failure
        ? failure.offline?'Connection unavailable. Keep LifeLog open until you can sync.'
          : 'Sync paused. '+failure.message
        : '');
      if(flushed){
        await refresh().catch(()=>{});
        if(started===generation.current) toast('Synced '+flushed+' offline '+(flushed===1?'entry.':'entries.'));
      }
    })().finally(()=>{syncInProgress.current=undefined;});
    return syncInProgress.current;
  },[lock,queue,refresh,toast]);

  const enter=useCallback(async(code)=>{
    await request(code?'login':'demo',code?{code}:{});
    const fresh=await refresh();
    await syncOffline(fresh.csrf);
  },[refresh,syncOffline]);

  useEffect(()=>{
    setLegacyDrafts(removeLegacyDrafts());
    refresh().catch(async failure=>{
      if(failure.status!==401){setError(failure.message);return;}
      if(!navigator.webdriver||location.protocol==='https:'||rememberedSession()){setLocked(true);return;}
      try{await enter();}catch(problem){setError(problem.message);}
    });
    return ()=>clearTimeout(toastTimer.current);
  },[enter,refresh]);

  useEffect(()=>{
    const timer=setInterval(()=>setTick(Date.now()),5000);
    return ()=>clearInterval(timer);
  },[]);

  useEffect(()=>{
    if(!state) return;
    const onVisible=()=>{
      if(document.visibilityState!=='visible') return;
      refresh().then(fresh=>syncOffline(fresh.csrf)).catch(failure=>{
        if(failure.status===401) lock();
      });
    };
    const onOnline=()=>syncOffline(state.csrf);
    document.addEventListener('visibilitychange',onVisible);
    window.addEventListener('online',onOnline);
    const timeout=setTimeout(lock,3600000);
    return ()=>{
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange',onVisible);
      window.removeEventListener('online',onOnline);
    };
  },[state,refresh,syncOffline,lock]);

  useEffect(()=>{
    if(!pendingCount) return;
    const warn=event=>{event.preventDefault();event.returnValue='';};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[pendingCount]);

  async function mutate(path,body){
    const started=generation.current;
    const payload=path==='entry'?{...body,requestId:body.requestId||crypto.randomUUID()}:body;
    let result;
    try{
      result=await request(path,payload,state.csrf);
    }catch(failure){
      if(failure.offline&&path==='entry'){
        if(started!==generation.current) throw Error('The workspace session changed.');
        setPendingCount(queue.enqueue(payload).length);
        return {ok:true,queued:true};
      }
      if(failure.status===401)lock();
      else if(failure.status===409)await refresh().catch(()=>{});
      throw failure;
    }
    if(path!=='logout'){
      try{await refresh();}
      catch(failure){
        if(failure.status===401)lock();
        else toast('Change saved. The screen will refresh when LifeLog reconnects.');
      }
    }
    return result;
  }

  async function logout(){
    if(queue.list().length) throw Error('Sync the pending care entries before locking. If they cannot be synced, discard the drafts first.');
    try{await request('logout',{},state.csrf);}
    catch(failure){if(failure.status!==401)throw failure;}
    lock();
  }

  function discardDrafts(){
    queue.bind(undefined);
    queue.bind(state.me.id);
    setPendingCount(0);
    setSyncError('');
  }

  return {state,locked,error,setError,...appearance,message,tick,toast,refresh,mutate,enter,
    pendingCount,syncError,syncOffline,logout,discardDrafts,legacyDrafts,
    dismissLegacyDrafts:()=>setLegacyDrafts(false)};
}
