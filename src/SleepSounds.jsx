import React, {useEffect, useRef, useState} from 'react';
import {AudioLines, CloudRain, Heart, MoonStar, Music2, Play, Sparkles, Square, Timer, Trees, Volume2, Waves} from 'lucide-react';
import {Tile} from './ui.jsx';
import SleepStudioNav from './SleepStudioNav.jsx';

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

function createLoop(context, track) {
  const rate = context.sampleRate;
  const seconds = track === 'lullaby' ? 12 : track === 'breath' ? 19 : track === 'heartbeat' ? 4 : 6;
  const buffer = context.createBuffer(1, seconds * rate, rate);
  const samples = buffer.getChannelData(0);
  if (track === 'breath') {
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      const cyclePos = t % 19;
      const env = cyclePos < 4
        ? (cyclePos / 4)
        : cyclePos < 11
          ? 1
          : Math.max(0, 1 - (cyclePos - 11) / 8);
      const tone = Math.sin(2 * Math.PI * 174 * t) * .35 + Math.sin(2 * Math.PI * 261 * t) * .22 + Math.sin(2 * Math.PI * 348 * t) * .12;
      samples[i] = tone * (.25 + .65 * env) * .45;
    }
  } else if (track === 'lullaby') {
    const notes = [60, 64, 67, 69, 67, 64, 62, 64, 65, 69, 65, 60];
    notes.forEach((note, index) => {
      const hz = 440 * 2 ** ((note - 69) / 12);
      for (let i = 0; i < rate; i++) {
        const t = i / rate;
        const phase = 2 * Math.PI * hz * t;
        const envelope = Math.min(t * 32, 1) * Math.exp(-5 * t) * Math.min((1 - t) * 18, 1);
        samples[index * rate + i] = (Math.sin(phase) + .17 * Math.sin(phase * 2)) * envelope * .46;
      }
    });
  } else if (track === 'heartbeat') {
    let warmFloor = 0;
    const beatSamples = Math.floor(rate * (60 / 68));
    for (let i = 0; i < samples.length; i++) {
      const n = Math.random() * 2 - 1;
      warmFloor = .975 * warmFloor + .025 * n;
      const inBeat = (i % beatSamples) / rate;
      const lub = Math.exp(-Math.pow((inBeat - .09) / .035, 2)) * Math.sin(2 * Math.PI * 58 * inBeat) * .55;
      const dub = Math.exp(-Math.pow((inBeat - .27) / .028, 2)) * Math.sin(2 * Math.PI * 66 * inBeat) * .38;
      samples[i] = warmFloor * .45 + (lub + dub) * .65;
    }
  } else {
    let smooth = 0, brown = 0;
    for (let i = 0; i < samples.length; i++) {
      const noise = Math.random() * 2 - 1;
      smooth = .91 * smooth + .09 * noise;
      brown = .982 * brown + .018 * noise;
      const cycle = i / samples.length;
      if (track === 'white') {
        samples[i] = noise * .48;
      } else if (track === 'pink') {
        samples[i] = (smooth * 1.15 + noise * .14) * .46;
      } else if (track === 'brown') {
        samples[i] = brown * 4.1 * .46;
      } else if (track === 'forest') {
        const breeze = .48 + .52 * (.5 - .5 * Math.cos(2 * Math.PI * cycle * 2));
        samples[i] = (smooth * .95 + brown * 1.2) * breeze * .42;
      } else if (track === 'shush') {
        samples[i] = (brown * 3.4 + smooth * .22) * .42;
      } else if (track === 'ocean') {
        const swell = .42 + .58 * (.5 - .5 * Math.cos(2 * Math.PI * cycle));
        samples[i] = (brown * 2.2 + smooth * .48) * swell * .48;
      } else {
        const ripple = .83 + .17 * Math.sin(2 * Math.PI * cycle);
        samples[i] = (smooth * .81 + noise * .09) * ripple;
      }
    }
  }
  return buffer;
}

export default function SleepSounds({go}) {
  const [layer,setLayer]=useState('');
  const [balance,setBalance]=useState(25);
  const [selected, setSelected] = useState('white');
  const [minutes, setMinutes] = useState(15);
  const [volume, setVolume] = useState(15);
  const [remaining, setRemaining] = useState(0);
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
    session.context.close().catch(() => {});
  }
  function stop(msg = 'Playback stopped.') {
    closeAudio();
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
    if (session?.gain) session.gain.gain.setTargetAtTime(volume / 100 * .2, session.context.currentTime, .04);
  }, [volume]);

  useEffect(()=>{
    const session=audio.current;
    if(!session?.layer)return;
    session.main.gain.setTargetAtTime(1-balance/100,session.context.currentTime,.04);
    session.layer.gain.setTargetAtTime(balance/100,session.context.currentTime,.04);
  },[balance]);

  async function play() {
    if (audio.current) return;
    setMessage('');
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw Error();
      const context = new Audio();
      const session = {context};
      audio.current = session;
      setPlaying(true);
      await context.resume();
      if (audio.current !== session) return;
      const source = context.createBufferSource();
      session.gain = context.createGain();
      session.gain.gain.setValueAtTime(0, context.currentTime);
      session.gain.gain.setTargetAtTime(volume / 100 * .2, context.currentTime, .06);
      source.buffer = createLoop(context, selected);
      source.loop = true;
      const analyser=context.createAnalyser();
      analyser.fftSize=1024;
      session.main=context.createGain();
      session.main.gain.value=layer?1-balance/100:1;
      const fade=context.createGain();
      source.connect(session.main).connect(session.gain).connect(fade).connect(analyser).connect(context.destination);
      const bands=new Uint8Array(analyser.frequencyBinCount);
      const dur = minutes * 60;
      const ends = Date.now() + dur * 1000;
      const start=context.currentTime;
      if(layer){
        const second=context.createBufferSource();
        second.buffer=createLoop(context,layer);
        second.loop=true;
        session.layer=context.createGain();
        session.layer.gain.value=balance/100;
        second.connect(session.layer).connect(session.gain);
        second.start();
        second.stop(start+dur);
      }
      fade.gain.setValueAtTime(1,start+dur-8);
      fade.gain.linearRampToValueAtTime(0,start+dur);
      source.start();
      source.stop(context.currentTime + dur);
      source.onended = () => { if (audio.current === session) stop('Sleep timer finished.'); };
      setRemaining(dur);
      session.timer = setInterval(() => {
        const seconds = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
        if (seconds === 0) stop('Sleep timer finished.');
        else setRemaining(seconds);
        if(!spectrum.current||matchMedia('(prefers-reduced-motion: reduce)').matches||
          document.documentElement.dataset.motion==='off')return;
        analyser.getByteFrequencyData(bands);
        Array.from(spectrum.current.children).forEach((bar,index)=>{
          const bin=Math.floor(2**(index/2));
          bar.style.setProperty('--signal', Math.max(.13,bands[bin]/255).toFixed(3));
        });
      }, 250);
    } catch {
      stop('Audio could not start in this browser.');
    }
  }

  const time = Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');
  return <div className="studio-stack sleep-studio sound-studio">
    <SleepStudioNav active="sounds" go={go}/>
    <section className={'soundhero studio-reveal sound-player '+(playing?'sound-active':'')}>
      <div className="soundcopy"><span className="studio-kicker"><MoonStar size={15}/> Sound player</span><h2>{track.title}</h2>
        <p>{track.detail}</p>
        <button className="primary" onClick={playing ? () => stop() : play}>
          {playing ? <Square size={16}/> : <Play size={16}/>}
          {playing ? 'Stop sound' : 'Play sound'}
        </button>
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
      <h2>Sound library</h2>
      {tracks.map(item => <button key={item.id} className={'profileChoice '+(item.id === selected?'track-selected':'')}
        aria-pressed={item.id === selected} onClick={() => {if(playing) stop(); if(item.id===layer)setLayer(''); setSelected(item.id);}}>
        <Tile icon={item.icon} colour={item.colour}/>
        <span><strong>{item.title}</strong><small>{item.detail}</small></span>
      </button>)}
    </section>
    <section className="card stack sound-controls">
      <h2>Playback settings</h2>
      <label>Blend with<select disabled={playing} value={layer} onChange={e=>setLayer(e.target.value)}>
        <option value="">Single sound</option>
        {tracks.filter(item=>item.id!==selected).map(item=><option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>
      {layer&&<label>Second sound · {balance}%<input type="range" className="range" min="0" max="100" value={balance} onChange={e=>setBalance(+e.target.value)}/></label>}
      <small>Sound fades out over the last eight seconds.</small>
      <div className="formgrid">
        <label><span className="control-label"><Timer size={15}/>Sleep timer</span>
          <select disabled={playing} value={minutes} onChange={e => setMinutes(+e.target.value)}>
            {[5, 10, 15, 20, 30].map(n => <option key={n} value={n}>{n} minutes</option>)}
          </select>
        </label>
        <label><span className="control-label"><Volume2 size={15}/>Volume · {volume}%</span>
          <input type="range" className="range" min="0" max="100" value={volume} onChange={e => setVolume(+e.target.value)}/>
        </label>
      </div>
      {message && <p role="status">{message}</p>}
      <p className="contextline">Keep playback quiet, place the device away from the cot, and use the timer for a short session. <a href="https://publications.aap.org/pediatrics/article/152/5/e2023063752/194468/" target="_blank" rel="noreferrer">AAP hearing guidance</a></p>
    </section>
    </div>
  </div>;
}
