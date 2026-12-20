import React, {useEffect, useRef, useState} from 'react';
import {AudioLines, CloudRain, Heart, MoonStar, Music2, Play, Sparkles, Square, Timer, Trees, Volume2, Waves} from 'lucide-react';
import {Tile} from './ui.jsx';
import SleepStudioNav from './SleepStudioNav.jsx';

import {connectTrack,volumeGain} from './sleepAudio.js';

const tracks = [
  {id:'white', title:'White noise', detail:'A steady, even hush', icon:AudioLines, colour:'violet'},
  {id:'pink', title:'Pink noise', detail:'Balanced warm hush for settling', icon:AudioLines, colour:'peach'},
  {id:'brown', title:'Brown noise', detail:'Deep velvety low rumble for deep calm', icon:Waves, colour:'violet'},
  {id:'shush', title:'Warm womb shush', detail:'Deep blanket-soft low hush', icon:MoonStar, colour:'rose'},
  {id:'rain', title:'Gentle rain', detail:'Soft rainfall with a rolling texture', icon:CloudRain, colour:'blue'},
  {id:'ocean', title:'Ocean swells', detail:'Slow, rhythmic coastal waves', icon:Waves, colour:'mint'},
  {id:'forest', title:'Night breeze', detail:'Soft rustling leaves in calm night air', icon:Trees, colour:'mint'},
  {id:'heartbeat', title:'Womb heartbeat', detail:'Soft 68 BPM muted comforting pulse', icon:Heart, colour:'rose'},
  {id:'breath', title:'Anti-anxiety 4-7-8 calm', detail:'Slow grounding harmonic swell for parents', icon:Sparkles, colour:'violet'},
  {id:'lullaby', title:'Moonlight lullaby', detail:'An original, softly played melody', icon:Music2, colour:'peach'},
];

export default function SleepSounds({go}) {
  const [layer,setLayer]=useState('');
  const [balance,setBalance]=useState(25);
  const [selected, setSelected] = useState('white');
  const [minutes, setMinutes] = useState(15);
  const [volume, setVolume] = useState(15);
  const [remaining, setRemaining] = useState(0);
  const [starting,setStarting]=useState(false);
  const [playing, setPlaying] = useState(false);
  const [message, setMessage] = useState('');
  const audio = useRef(null);
  const spectrum = useRef(null);
  const track = tracks.find(item => item.id === selected);
  function closeAudio() {
    const session = audio.current;
    if (!session) return;
    audio.current = null;
    clearInterval(session.timer);
    clearTimeout(session.timeout);
    session.context.onstatechange=null;
    session.context.close().catch(() => {});
  }
  function stop(msg = 'Playback stopped.') {
    closeAudio();
    setStarting(false);
    setPlaying(false);
    setRemaining(0);
    setMessage(msg);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden && audio.current) stop('Playback stopped when LifeLog went into the background.');
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      closeAudio();
    };
  }, []);
  useEffect(() => {
    const session = audio.current;
    if (session?.gain) session.gain.gain.setTargetAtTime(volumeGain(volume), session.context.currentTime, .04);
  }, [volume]);

  useEffect(()=>{
    const session=audio.current;
    if(!session?.layer)return;
    session.main.gain.setTargetAtTime(1-balance/100,session.context.currentTime,.04);
    session.layer.gain.setTargetAtTime(balance/100,session.context.currentTime,.04);
  },[balance]);

  async function play(id=selected,blend=layer,dur=minutes*60) {
    if(audio.current)return;
    setMessage('');
    setStarting(true);
    let session;
    const failed='Could not start audio. Check the browser’s sound permission, then tap Play sound again.';
    try {
      const Audio=window.AudioContext||window.webkitAudioContext;
      const context=new Audio();
      session={context};
      audio.current=session;
      session.timeout=setTimeout(()=>{if(audio.current===session)stop(failed);},4000);
      // Start the graph within the original tap, including on WebKit.
      const resume=context.resume();
      const analyser=context.createAnalyser();
      analyser.fftSize=1024;
      const fade=context.createGain();
      session.gain=context.createGain();
      session.gain.gain.value=0;
      session.gain.connect(fade);
      fade.connect(analyser);
      analyser.connect(context.destination);
      const main=connectTrack(context,id,session.gain,blend?1-balance/100:1);
      const extra=blend?connectTrack(context,blend,session.gain,balance/100):null;
      session.main=main.gain;
      session.layer=extra?.gain;
      const start=context.currentTime;
      session.gain.gain.setTargetAtTime(volumeGain(volume),start,.08);
      fade.gain.setValueAtTime(1,start+Math.max(0,dur-8));
      fade.gain.linearRampToValueAtTime(0,start+dur);
      for(const part of [main,extra].filter(Boolean)){
        part.source.start(start);
        part.source.stop(start+dur);
      }
      main.source.onended=()=>{if(audio.current===session)stop('Sleep timer finished.');};
      await resume;
      if(audio.current!==session)return;
      if(context.state!=='running')throw Error();
      context.onstatechange=()=>{
        if(audio.current===session&&context.state!=='running')stop('Audio interrupted. Tap Play sound to restart.');
      };
      const bands=new Uint8Array(analyser.frequencyBinCount);
      const wave=new Float32Array(analyser.fftSize);
      let started=false;
      session.timer=setInterval(()=>{
        if(audio.current!==session)return;
        const seconds=Math.max(0,Math.ceil(start+dur-context.currentTime));
        if(!seconds){stop('Sleep timer finished.');return;}
        if(!started){
          analyser.getFloatTimeDomainData(wave);
          if(!wave.some(v=>Math.abs(v)>.00001))return;
          started=true;
          clearTimeout(session.timeout);
          setStarting(false);
          setPlaying(true);
        }
        setRemaining(seconds);
        if(!spectrum.current||matchMedia('(prefers-reduced-motion: reduce)').matches||
          document.documentElement.dataset.motion==='off')return;
        analyser.getByteFrequencyData(bands);
        Array.from(spectrum.current.children).forEach((bar,index)=>{
          const bin=Math.floor(2**(index/2));
          bar.style.setProperty('--signal',Math.max(.13,bands[bin]/255).toFixed(3));
        });
      },100);
    } catch {
      if(!session||audio.current===session)stop(failed);
    }
  }

  function choose(id,immediate=false){
    if(selected===id&&playing)return;
    if(!volume&&(playing||immediate)){
      setMessage('Raise the volume before switching tracks.');
      return;
    }
    const blend=id===layer?'':layer;
    setLayer(blend);
    setSelected(id);
    if(playing){
      closeAudio();
      setPlaying(false);
      play(id,blend,remaining);
    }else if(immediate)play(id,blend);
  }

  const time = Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');
  return <div className="studio-stack sleep-studio sound-studio">
    <SleepStudioNav active="sounds" go={go}/>
    <section className={'soundhero studio-reveal sound-player '+(playing?'sound-active':'')}>
      <div className="soundcopy"><span className="studio-kicker"><MoonStar size={15}/> Sound player</span><h2>{track.title}</h2>
        <p>{track.detail}</p>
        <button className="primary" disabled={!playing&&!starting&&!volume} onClick={playing||starting ? () => stop() : ()=>play()}>
          {playing ? <Square size={16}/> : <Play size={16}/>}
          {starting?'Cancel start':playing?'Stop sound':'Play sound'}
        </button>
        {!volume&&<p>Muted · Raise the volume to hear audio.</p>}
        {starting&&<p>Checking audio…</p>}
        {message&&<p role="status">{message}</p>}
        {playing && <span className="soundtime" aria-label="Time remaining">{time}</span>}
        {playing&&<div className="sound-progress" aria-hidden="true"><span style={{width:(remaining/(minutes*60)*100)+'%'}}/></div>}
      </div>
      <div className={'soundwave sound-spectrum '+(playing?'playing':'')} ref={spectrum} key={playing?'playing':'stopped'} aria-hidden="true">
        {[19, 31, 51, 37, 69, 88, 56, 76, 39, 55, 30, 17].map((height, index) =>
          <span key={index} style={{height, animationDelay: (index % 5) * -.15 + 's'}} />)}
      </div>
    </section>
    <div className="sound-settings-layout">
    <section className="card sound-library" aria-label="Choose a sound">
      <h2>Sound library</h2><small>{playing?'Choose a sound to switch while playing.':'Tap ▶ beside a sound to play it now.'}</small>
      {tracks.map(item => <div className="sound-row" key={item.id}>
        <button className={'profileChoice '+(item.id === selected?'track-selected':'')}
        aria-pressed={item.id === selected} disabled={starting} onClick={()=>choose(item.id)}>
        <Tile icon={item.icon} colour={item.colour}/>
        <span><strong>{item.title}</strong><small>{item.detail}</small></span>
        </button>
        {playing&&item.id===selected
          ? <button className="btn" aria-label={'Stop '+item.title} onClick={()=>stop()}><Square size={16}/></button>
          : <button className="btn" disabled={starting||!volume} aria-label={'Play '+item.title} onClick={()=>choose(item.id,true)}><Play size={17}/></button>}
      </div>)}
    </section>
    <section className="card stack sound-controls">
      <h2>Playback settings</h2>
      <label>Blend with<select disabled={playing||starting} value={layer} onChange={e=>setLayer(e.target.value)}>
        <option value="">Single sound</option>
        {tracks.filter(item=>item.id!==selected).map(item=><option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>
      {layer&&<label>Second sound · {balance}%<input disabled={starting} type="range" className="range" min="0" max="100" value={balance} onChange={e=>setBalance(+e.target.value)}/></label>}
      <small>Sound fades out over the last eight seconds.</small>
      <div className="formgrid">
        <label><span className="control-label"><Timer size={15}/>Sleep timer</span>
          <select disabled={playing||starting} value={minutes} onChange={e => setMinutes(+e.target.value)}>
            {[5, 10, 15, 20, 30].map(n => <option key={n} value={n}>{n} minutes</option>)}
          </select>
        </label>
        <label><span className="control-label"><Volume2 size={15}/>Volume · {volume}%</span>
          <input disabled={starting} type="range" className="range" min="0" max="100" value={volume} onChange={e => setVolume(+e.target.value)}/>
        </label>
      </div>

      <p className="contextline">Keep playback quiet, place the device away from the cot, and use the timer for a short session. <a href="https://publications.aap.org/pediatrics/article/152/5/e2023063752/194468/" target="_blank" rel="noreferrer">AAP hearing guidance</a></p>
    </section>
    </div>
  </div>;
}
