import React,{useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {animateModel,buildModel,disposeModel} from './fetalModel.js';
import FetalPreview from './FetalPreview.jsx';

const defaultView={angle:0.22,tilt:0.03,zoom:1.02,spin:false};
const adjustments=[['Rotate left',-.24,0],['Rotate right',.24,0],['Zoom in',0,.14],['Zoom out',0,-.14]];
const poses=[['float','Calm float'],['kick','Playful kick'],['wave','Wave hello']];

function babyStageNote(week,pose){
  if(pose==='kick')return 'Playful womb kicks';
  if(pose==='wave')return 'Curled wave & turn';
  if(week<16)return 'Gentle early stretches';
  if(week<24)return 'Practice breaths & flutters';
  if(week<32)return 'Active stretches & dreams';
  return 'Cozy breathing & kicks';
}

export default function Model({week}) {
  const host=useRef(null);
  const viewport=useRef(null);
  const requestedWeek=useRef(week);
  const [pose,setPose]=useState('float');
  const requestedPose=useRef('float');
  const [attempt,setAttempt]=useState(0);
  const [status,setStatus]=useState('loading');
  const [spinning,setSpinning]=useState(false);

  useEffect(()=>{
    const el=host.current;
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    let renderer;
    try {
      renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'default'});
    } catch {
      setStatus('unavailable');
      return;
    }
    setStatus('loading');
    setSpinning(false);
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.08;
    el.appendChild(canvas);

    const scene=new T.Scene();
    const camera=new T.PerspectiveCamera(34,1,.1,30);
    // Warm HD-live 4D studio lighting for natural newborn skin translucency
    scene.add(new T.HemisphereLight(0xfff0e8,0x8a3a52,1.15));
    const keyLight=new T.DirectionalLight(0xfff3eb,2.35);
    keyLight.position.set(-2.2,2.8,4.6);
    scene.add(keyLight);
    const rimLight=new T.DirectionalLight(0xffad94,3.15);
    rimLight.position.set(2.8,1.3,-2.2);
    scene.add(rimLight);
    const fillLight=new T.DirectionalLight(0xffd0e6,0.82);
    fillLight.position.set(2.1,-1.3,3.3);
    scene.add(fillLight);

    // Warm translucent amniotic backdrop halo & golden stardust particles (disposed on cleanup)
    const cocoonGeo=new T.SphereGeometry(1.18,32,24);
    const cocoonMat=new T.MeshBasicMaterial({color:0xf9a8d4,transparent:true,opacity:.09,side:T.BackSide,depthWrite:false});
    const cocoonMesh=new T.Mesh(cocoonGeo,cocoonMat);
    scene.add(cocoonMesh);

    const particleCount=44;
    const pPositions=new Float32Array(particleCount*3);
    const pSeeds=new Float32Array(particleCount);
    for(let i=0;i<particleCount;i++){
      const angle=(i*2.39996)%6.283;
      const radius=.52+((i*17)%100)/140;
      pPositions[i*3]=Math.cos(angle)*radius;
      pPositions[i*3+1]=(((i*31)%100)/100-.5)*1.55;
      pPositions[i*3+2]=Math.sin(angle)*radius*.85-.15;
      pSeeds[i]=i*.73;
    }
    const pGeo=new T.BufferGeometry();
    pGeo.setAttribute('position',new T.BufferAttribute(pPositions,3));
    const pMat=new T.PointsMaterial({color:0xfde68a,size:.026,transparent:true,opacity:.68,depthWrite:false});
    const dust=new T.Points(pGeo,pMat);
    scene.add(dust);

    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const orbit=new T.Group();
    scene.add(orbit);

    let view={...defaultView},model=null,renderedWeek=null,raf=0,drag=null,last=0,changed=null;
    let lost=false,ready=false,width=0,height=0;

    let visible=true;
    const still=()=>motion.matches||document.documentElement.dataset.motion==='off';
    const pointers=new Map();
    function draw(){
      if(visible&&!raf&&!lost&&!document.hidden)raf=requestAnimationFrame(render);
    }
    function render(time){
      raf=0;
      if(lost)return;
      try {
        const targetWeek=requestedWeek.current;
        if(renderedWeek!==targetWeek){
          const next=buildModel(targetWeek);
          if(model){orbit.remove(model);disposeModel(model);}
          model=next;
          orbit.add(model);
          renderedWeek=targetWeek;
          changed=time;
        }
        if(view.spin&&!drag&&last){
          const dt=Math.min(time-last,40);
          view.angle+=dt*.00032;
        }
        last=time;
        const nextWidth=el.clientWidth,nextHeight=el.clientHeight;
        if(nextWidth<1||nextHeight<1)return;
        if(nextWidth!==width||nextHeight!==height){
          width=nextWidth;
          height=nextHeight;
          renderer.setSize(width,height,false);
          camera.aspect=width/height;
          camera.position.set(0,0,2.74/Math.min(1,camera.aspect/.88));
          camera.lookAt(0,0,0);
          camera.updateProjectionMatrix();
        }
        const reduced=still();
        const reveal=reduced?1:Math.min(1,(time-changed)/220);
        const breath=reduced?0:Math.sin(time*0.0014);
        const sway=reduced?0:Math.sin(time*0.00072)*0.045;
        const yaw=view.angle+sway;
        const pitch=T.MathUtils.clamp(view.tilt+breath*0.016,-0.36,0.36);

        animateModel(model,time,requestedPose.current,reduced);

        orbit.rotation.set(pitch,yaw,0);
        orbit.position.y=breath*0.022;
        orbit.scale.setScalar(view.zoom*(0.97+0.03*T.MathUtils.smootherstep(reveal,0,1)));
        rimLight.position.x=2.6*Math.cos(yaw*1.4);

        // Gently drift golden amniotic motes & pulse halo
        cocoonMat.opacity=reduced?.08:(.075+.03*Math.sin(time*.0024));
        if(!reduced){
          const arr=pGeo.attributes.position.array;
          for(let i=0;i<particleCount;i++){
            const seed=pSeeds[i];
            const drift=((seed+time*.000045)%1)-.5;
            arr[i*3+1]=drift*1.6;
          }
          pGeo.attributes.position.needsUpdate=true;
          dust.rotation.y=time*.00006;
        }

        renderer.render(scene,camera);
        if(canvas.dataset.week!==String(renderedWeek))canvas.dataset.week=renderedWeek;
        if(!ready){ready=true;setStatus('ready');}
        if(view.spin||reveal<1||!reduced)draw();
      } catch {
        unavailable();
      }
    }

    function unavailable(){
      lost=true;
      ready=false;
      view.spin=false;
      drag=null;
      cancelAnimationFrame(raf);
      raf=0;
      setSpinning(false);
      setStatus('unavailable');
    }
    function onContextLost(event){event.preventDefault();unavailable();}
    function onContextRestored(){
      lost=false;
      width=0;
      height=0;
      last=0;
      setStatus('loading');
      draw();
    }
    function down(event){
      if(event.button!==0)return;
      view.spin=false;
      setSpinning(false);
      pointers.set(event.pointerId,event);
      drag=event;
      el.setPointerCapture(event.pointerId);
    }
    function distance(){
      const [a,b]=pointers.values();
      return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    }
    function move(event){
      if(!pointers.has(event.pointerId))return;
      const before=pointers.size===2?distance():0;
      const prev=pointers.get(event.pointerId);
      pointers.set(event.pointerId,event);
      if(before>0)view.zoom=T.MathUtils.clamp(view.zoom*distance()/before,.68,1.65);
      else {
        view.angle+=(event.clientX-prev.clientX)*.009;
        view.tilt=T.MathUtils.clamp(view.tilt+(event.clientY-prev.clientY)*.006,-.36,.36);
      }
      draw();
    }
    function up(event){pointers.delete(event.pointerId);if(!pointers.size)drag=null;}

    viewport.current={
      draw,
      adjust({angle=0,zoom=0,reset=false,spin=false}){
        if(reset)view={...defaultView};
        else if(spin)view.spin=!view.spin;
        else {
          view.angle=view.angle+angle;
          view.zoom=T.MathUtils.clamp(view.zoom+zoom,.68,1.34);
        }
        setSpinning(view.spin);
        last=0;
        draw();
      },
    };
    const visibility=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible)draw();
    });
    visibility.observe(el);
    const preference=new MutationObserver(draw);
    preference.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
    motion.addEventListener('change',draw);
    const observer=new ResizeObserver(draw);
    observer.observe(el);
    el.addEventListener('pointerdown',down);
    el.addEventListener('pointermove',move);
    el.addEventListener('lostpointercapture',up);
    canvas.addEventListener('webglcontextlost',onContextLost);
    canvas.addEventListener('webglcontextrestored',onContextRestored);
    document.addEventListener('visibilitychange',draw);
    draw();

    return ()=>{
      visibility.disconnect();
      preference.disconnect();
      motion.removeEventListener('change',draw);
      cancelAnimationFrame(raf);
      viewport.current=null;
      observer.disconnect();
      el.removeEventListener('pointerdown',down);
      el.removeEventListener('pointermove',move);
      el.removeEventListener('lostpointercapture',up);
      canvas.removeEventListener('webglcontextlost',onContextLost);
      canvas.removeEventListener('webglcontextrestored',onContextRestored);
      document.removeEventListener('visibilitychange',draw);
      cocoonGeo.dispose();cocoonMat.dispose();
      pGeo.dispose();pMat.dispose();
      if(model)disposeModel(model);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  },[attempt]);

  useEffect(()=>{
    requestedWeek.current=week;
    viewport.current?.draw();
  },[week]);

  useEffect(()=>{
    requestedPose.current=pose;
    viewport.current?.draw();
  },[pose]);

  const preview=status==='unavailable';
  const adjust=detail=>viewport.current?.adjust(detail);
  const bpm=Math.round(158-Math.min(20,Math.max(0,(week-12)*0.75)));
  return <div className="modelwrap fetal-view">
    <div className="fetal-stage">
      <div className="modelcanvas" ref={host} data-status={status}
        role={preview?undefined:'img'} aria-label={preview?undefined:'3D development illustration for week '+week}>
        <span className="fetal-view-label">Week {week} · {week<5?'Early development':week<9?'Embryo':'Live 3D Baby'}</span>
        {!preview&&status==='ready'&&<span className="fetal-live-hud" aria-hidden="true">
          <i className="fetal-heart-dot"/>
          <span>{babyStageNote(week,pose)} · ~{bpm} bpm ref</span>
        </span>}
      </div>
      {preview&&<FetalPreview week={week} onRetry={()=>{setStatus('loading');setAttempt(value=>value+1);}}/>}
      {!preview&&status==='loading'&&<p className="fetal-loading" role="status">Loading 3D model…</p>}
    </div>
    {status==='ready'&&<div className="modelcontrols">
      <div className="fetal-pose-bar" role="group" aria-label="Baby animation mode">
        {poses.map(([id,label])=><button key={id} type="button" className={'btn fetal-pose-btn'+(pose===id?' is-selected':'')}
          aria-pressed={pose===id} onClick={()=>setPose(id)}>{label}</button>)}
      </div>
      <div className="wrap" style={{justifyContent:'center'}}>
        {adjustments.map(([label,angle,zoom])=><button key={label} className="btn" onClick={()=>adjust({angle,zoom})}>{label}</button>)}
        <button className="btn" aria-pressed={spinning} onClick={()=>adjust({spin:true})}>{spinning?'Pause rotation':'Auto-rotate'}</button>
        <button className="btn" onClick={()=>adjust({reset:true})}>Reset view</button>
      </div>
      <small className="model-hint">Interactive 3D Baby · Tap Calm float, Playful kick or Wave hello, drag to orbit</small>
    </div>}
  </div>;
}
