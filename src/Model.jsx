import React,{useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {buildModel,disposeModel} from './fetalModel.js';
import FetalPreview from './FetalPreview.jsx';

const defaultView={angle:0.06,tilt:0.02,zoom:1,spin:false};
const adjustments=[['Rotate left',-.24,0],['Rotate right',.24,0],['Zoom in',0,.14],['Zoom out',0,-.14]];

export default function Model({week}) {
  const host=useRef(null);
  const viewport=useRef(null);
  const requestedWeek=useRef(week);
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
    renderer.toneMappingExposure=1.06;
    el.appendChild(canvas);

    const scene=new T.Scene();
    const camera=new T.PerspectiveCamera(34,1,.1,30);
    scene.add(new T.HemisphereLight(0xfff4ec,0x522845,1.45));
    const keyLight=new T.DirectionalLight(0xffe8da,2.1);
    keyLight.position.set(-2.2,2.8,4.6);
    scene.add(keyLight);
    const rimLight=new T.DirectionalLight(0xffa6be,1.8);
    rimLight.position.set(2.8,1.2,-2.2);
    scene.add(rimLight);
    const fillLight=new T.DirectionalLight(0xf3d7f0,0.95);
    fillLight.position.set(2.2,-1.4,3.2);
    scene.add(fillLight);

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
        const reveal=still()?1:Math.min(1,(time-changed)/220);
        const breath=still()?0:Math.sin(time*0.0014);
        const sway=still()?0:Math.sin(time*0.00085)*0.035;
        const yaw=view.angle+sway;
        const pitch=T.MathUtils.clamp(view.tilt+breath*0.015,-0.36,0.36);
        orbit.rotation.set(pitch,yaw,0);
        orbit.position.y=breath*0.016;
        orbit.scale.setScalar(view.zoom*(0.97+0.03*T.MathUtils.smootherstep(reveal,0,1)));
        rimLight.position.x=2.6*Math.cos(yaw*1.4);
        renderer.render(scene,camera);
        if(canvas.dataset.week!==String(renderedWeek))canvas.dataset.week=renderedWeek;
        if(!ready){ready=true;setStatus('ready');}
        if(view.spin||reveal<1||!still())draw();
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

  const preview=status==='unavailable';
  const adjust=detail=>viewport.current?.adjust(detail);
  return <div className="modelwrap fetal-view">
    <div className="fetal-stage">
      <div className="modelcanvas" ref={host} data-status={status}
        role={preview?undefined:'img'} aria-label={preview?undefined:'3D development illustration for week '+week}>
        <span className="fetal-view-label">Week {week} · {week<5?'Early development':week<9?'Embryo':'Fetal development'}</span>
      </div>
      {preview&&<FetalPreview week={week} onRetry={()=>{setStatus('loading');setAttempt(value=>value+1);}}/>}
      {!preview&&status==='loading'&&<p className="fetal-loading" role="status">Loading 3D model…</p>}
    </div>
    {status==='ready'&&<div className="modelcontrols">
      <small className="model-hint">Illustrative sculpture · Drag to rotate, pinch to zoom</small>
      {adjustments.map(([label,angle,zoom])=><button key={label} className="btn" onClick={()=>adjust({angle,zoom})}>{label}</button>)}
      <button className="btn" aria-pressed={spinning} onClick={()=>adjust({spin:true})}>{spinning?'Pause rotation':'Auto-rotate'}</button>
      <button className="btn" onClick={()=>adjust({reset:true})}>Reset view</button>
    </div>}
  </div>;
}
