import {useEffect,useRef,useState} from 'react';

export default function useStoryNarration(cues,onPage,shouldAdvance){
  const audio=useRef(null);
  const activePage=useRef(null);
  const pendingSeek=useRef(null);
  const request=useRef(0);
  const [state,setState]=useState('idle');
  const [message,setMessage]=useState('');

  function stop(){
    request.current+=1;
    activePage.current=null;
    pendingSeek.current=null;
    audio.current?.pause();
    setState('idle');
    setMessage('');
  }

  useEffect(()=>{
    const player=audio.current;
    const stopWhenHidden=()=>{if(document.hidden)stop();};
    document.addEventListener('visibilitychange',stopWhenHidden);
    return ()=>{
      request.current+=1;
      document.removeEventListener('visibilitychange',stopWhenHidden);
      player?.pause();
    };
  },[]);

  function reportError(){
    stop();
    setMessage('Narration could not play. Tap Read aloud to try again.');
  }

  function seek(page){
    activePage.current=page;
    pendingSeek.current=cues[page];
    if(audio.current.readyState>0)applySeek();
  }

  function applySeek(){
    if(pendingSeek.current===null)return;
    audio.current.currentTime=pendingSeek.current;
    pendingSeek.current=null;
  }

  function resume(){
    const turn=++request.current;
    setMessage('');
    setState('playing');
    // Call play from the control's gesture, even before metadata arrives.
    audio.current.play().catch(()=>{
      if(turn===request.current)reportError();
    });
  }

  function play(page){
    seek(page);
    resume();
  }

  function togglePause(){
    if(state==='paused'){
      resume();
    }else{
      request.current+=1;
      audio.current.pause();
      setState('paused');
    }
  }

  function syncPage(){
    const player=audio.current;
    const page=activePage.current;
    if(player.paused||player.seeking||pendingSeek.current!==null||page===null||
      page+1>=cues.length||player.currentTime<cues[page+1])return;
    if(!shouldAdvance()){
      stop();
      return;
    }
    let next=page+1;
    while(next+1<cues.length&&player.currentTime>=cues[next+1])next+=1;
    activePage.current=next;
    onPage(next);
  }

  return {state,message,play,seek,stop,togglePause,audioProps:{
    ref:audio,preload:'none',onLoadedMetadata:applySeek,onTimeUpdate:syncPage,
    onEnded:stop,onError:()=>{if(activePage.current!==null)reportError();},
  }};
}
