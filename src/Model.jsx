import React,{useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {buildModel,disposeModel,stageAssetPath} from './fetalModel.js';
import FetalPreview from './FetalPreview.jsx';

const defaultView={angle:0.06,tilt:0.02,zoom:1,spin:false};
const adjustments=[['Rotate left',-.24,0],['Rotate right',.24,0],['Zoom in',0,.14],['Zoom out',0,-.14]];

function extractDepthHeightfield(image,size=72) {
  try {
    const canvas=document.createElement('canvas');
    canvas.width=size;
    canvas.height=size;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)return null;
    ctx.drawImage(image,0,0,size,size);
    const {data}=ctx.getImageData(0,0,size,size);
    let heights=new Float32Array(size*size);
    for(let i=0;i<size*size;i++){
      const r=data[i*4]/255,g=data[i*4+1]/255,b=data[i*4+2]/255;
      // Weight warmer highlights higher than the dark plum backdrop (#261428)
      const lum=0.42*r+0.36*g+0.22*b;
      const warm=Math.max(0,r-b)*0.35;
      const h=Math.max(0,Math.min(1,(lum+warm-0.14)/0.72));
      heights[i]=h;
    }
    // Smooth 2 box-blur passes for silky anatomical displacement
    const next=new Float32Array(size*size);
    for(let pass=0;pass<2;pass++){
      for(let y=0;y<size;y++){
        for(let x=0;x<size;x++){
          let sum=0,cnt=0;
          for(let dy=-1;dy<=1;dy++){
            const yy=y+dy;if(yy<0||yy>=size)continue;
            for(let dx=-1;dx<=1;dx++){
              const xx=x+dx;if(xx<0||xx>=size)continue;
              sum+=heights[yy*size+xx];cnt++;
            }
          }
          next[y*size+x]=sum/cnt;
        }
      }
      heights.set(next);
    }
    return heights;
  } catch {
    return null;
  }
}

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

    const loader=new T.TextureLoader();
    const textureCache=new Map();
    let disposed=false;
    let view={...defaultView},model=null,renderedWeek=null,renderedAsset='',raf=0,drag=null,last=0,changed=null;
    let lost=false,ready=false,width=0,height=0,spinPhase=0;

    function getStageEntry(assetUrl){
      if(textureCache.has(assetUrl))return textureCache.get(assetUrl);
      const entry={texture:null,depthData:null,depthSize:72,loaded:false};
      textureCache.set(assetUrl,entry);
      loader.load(assetUrl,tex=>{
        if(disposed){tex.dispose();return;}
        tex.colorSpace=T.SRGBColorSpace;
        tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy()||1);
        entry.texture=tex;
        entry.depthData=extractDepthHeightfield(tex.image,entry.depthSize);
        entry.loaded=true;
        if(renderedAsset===assetUrl){
          renderedWeek=null;
          draw();
        }
      },undefined,()=>{});
      return entry;
    }

    function draw(){
      if(!raf&&!lost&&!document.hidden)raf=requestAnimationFrame(render);
    }
    function render(time){
      raf=0;
      if(lost)return;
      try {
        const targetWeek=requestedWeek.current;
        const assetUrl=stageAssetPath(targetWeek);
        const stageAsset=getStageEntry(assetUrl);
        if(renderedWeek!==targetWeek){
          const next=buildModel(targetWeek,{
            texture:stageAsset.texture,
            depthData:stageAsset.depthData,
            depthSize:stageAsset.depthSize,
          });
          if(model){orbit.remove(model);disposeModel(model);}
          model=next;
          orbit.add(model);
          renderedWeek=targetWeek;
          renderedAsset=assetUrl;
          changed=time;
        }
        if(view.spin&&!drag&&last){
          const dt=Math.min(time-last,40);
          spinPhase+=dt*0.0011;
          view.angle=Math.sin(spinPhase)*0.42;
          view.tilt=Math.cos(spinPhase*0.7)*0.10;
        }
        last=time;
        const nextWidth=el.clientWidth,nextHeight=el.clientHeight;
        if(nextWidth<1||nextHeight<1)return;
        if(nextWidth!==width||nextHeight!==height){
          width=nextWidth;
          height=nextHeight;
          renderer.setSize(width,height,false);
          camera.aspect=width/height;
          camera.position.set(0,0,2.78/Math.min(1,camera.aspect/.85));
          camera.lookAt(0,0,0);
          camera.updateProjectionMatrix();
        }
        const reveal=motion.matches?1:Math.min(1,(time-changed)/220);
        const breath=motion.matches?0:Math.sin(time*0.0014);
        const sway=motion.matches?0:Math.sin(time*0.00085)*0.035;
        const yaw=T.MathUtils.clamp(view.angle+sway,-0.56,0.56);
        const pitch=T.MathUtils.clamp(view.tilt+breath*0.015,-0.36,0.36);
        orbit.rotation.set(pitch,yaw,0);
        orbit.position.y=breath*0.016;
        orbit.scale.setScalar(view.zoom*(0.97+0.03*T.MathUtils.smootherstep(reveal,0,1)));
        rimLight.position.x=2.6*Math.cos(yaw*1.4);
        renderer.render(scene,camera);
        if(canvas.dataset.week!==String(renderedWeek))canvas.dataset.week=renderedWeek;
        if(!ready){ready=true;setStatus('ready');}
        if(view.spin||reveal<1||!motion.matches)draw();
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
      drag={x:event.clientX,y:event.clientY,id:event.pointerId};
      el.setPointerCapture(event.pointerId);
    }
    function move(event){
      if(drag?.id!==event.pointerId)return;
      view.angle=T.MathUtils.clamp(view.angle+(event.clientX-drag.x)*.008,-0.56,0.56);
      if(event.pointerType==='mouse')view.tilt=T.MathUtils.clamp(view.tilt+(event.clientY-drag.y)*.006,-0.36,0.36);
      drag={x:event.clientX,y:event.clientY,id:event.pointerId};
      draw();
    }
    function up(){drag=null;}

    viewport.current={
      draw,
      adjust({angle=0,zoom=0,reset=false,spin=false}){
        if(reset)view={...defaultView};
        else if(spin)view.spin=!view.spin;
        else {
          view.angle=T.MathUtils.clamp(view.angle+angle,-0.56,0.56);
          view.zoom=T.MathUtils.clamp(view.zoom+zoom,.68,1.34);
        }
        setSpinning(view.spin);
        last=0;
        draw();
      },
    };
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
      disposed=true;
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
      for(const entry of textureCache.values())entry.texture?.dispose();
      textureCache.clear();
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
      {adjustments.map(([label,angle,zoom])=><button key={label} className="btn" onClick={()=>adjust({angle,zoom})}>{label}</button>)}
      <button className="btn" aria-pressed={spinning} onClick={()=>adjust({spin:true})}>{spinning?'Pause rotation':'Auto-rotate'}</button>
      <button className="btn" onClick={()=>adjust({reset:true})}>Reset view</button>
    </div>}
  </div>;
}
