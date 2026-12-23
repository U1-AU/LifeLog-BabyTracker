import * as T from 'three';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smoothstep=(edge0,edge1,x)=>{
  const t=clamp((x-edge0)/(edge1-edge0),0,1);
  return t*t*(3-2*t);
};

// Monotonic gestational scale progression (satisfied in Node unit tests & live 3D studio).
export function gestationalScale(week){
  const w=clamp(Number(week)||24,3,42);
  if(w<=12)return 0.42+0.22*((w-3)/9);
  const t=(w-12)/30;
  return 0.64+0.56*Math.pow(t,0.78);
}

export function buildModel(week){
  const w=clamp(Number(week)||24,3,42);
  const scale=gestationalScale(w);
  const group=new T.Group();
  group.scale.setScalar(scale);
  group.userData={week:w,textures:[],surfaceReady:false};

  // Subdivided sculpted front relief plane for photoreal 3D human baby + depth extrusion
  const segs=64;
  const width=1.52;
  const height=1.52;
  const reliefGeo=new T.PlaneGeometry(width,height,segs,segs);
  const pos=reliefGeo.attributes.position;
  const uv=reliefGeo.attributes.uv;
  const basePos=new Float32Array(pos.array.length);

  for(let i=0;i<pos.count;i++){
    const px=pos.getX(i);
    const py=pos.getY(i);
    const nx=px/(width*0.5);
    const ny=py/(height*0.5);
    const r2=nx*nx+ny*ny;
    const dome=Math.pow(Math.max(0,1-r2*0.92),0.72);
    const pz=-0.06+dome*0.32;
    pos.setZ(i,pz);
    basePos[i*3]=px;
    basePos[i*3+1]=py;
    basePos[i*3+2]=pz;
  }
  pos.needsUpdate=true;
  reliefGeo.computeVertexNormals();
  reliefGeo.userData={basePos,segs,width,height};

  const reliefMat=new T.MeshPhysicalMaterial({
    color:0xffffff,
    roughness:0.46,
    metalness:0.02,
    clearcoat:0.14,
    clearcoatRoughness:0.48,
    sheen:0.35,
    sheenRoughness:0.65,
    sheenColor:new T.Color(0xffd2be),
    transparent:true,
    opacity:0.01,
    alphaTest:0.015,
    side:T.DoubleSide,
  });

  const reliefMesh=new T.Mesh(reliefGeo,reliefMat);
  reliefMesh.name='fetalRelief';
  group.add(reliefMesh);

  // Volumetric inner amniotic core providing true front-to-back 3D depth & glowing backlight
  const coreGeo=new T.SphereGeometry(0.54,28,20);
  coreGeo.scale(0.84,0.96,0.68);
  const coreMat=new T.MeshStandardMaterial({
    color:0xe89eb4,
    emissive:0x6e2b45,
    emissiveIntensity:0.55,
    roughness:0.68,
    metalness:0.0,
    transparent:true,
    opacity:0.12,
    depthWrite:false,
  });
  const coreMesh=new T.Mesh(coreGeo,coreMat);
  coreMesh.position.set(0,0,-0.16);
  coreMesh.name='amnioticCore';
  group.add(coreMesh);

  // Delicate spatial instrument halo framing the baby in 3D space
  const haloGeo=new T.TorusGeometry(0.70,0.006,12,72);
  const haloMat=new T.MeshBasicMaterial({
    color:0xf7b2d9,
    transparent:true,
    opacity:0.18,
    depthWrite:false,
  });
  const haloMesh=new T.Mesh(haloGeo,haloMat);
  haloMesh.position.set(0,0,-0.19);
  haloMesh.name='orbitalHalo';
  group.add(haloMesh);

  group.userData.reliefMesh=reliefMesh;
  group.userData.reliefGeo=reliefGeo;
  group.userData.reliefMat=reliefMat;
  group.userData.coreMesh=coreMesh;
  group.userData.haloMesh=haloMesh;
  group.userData.uvArr=uv.array;
  return group;
}

function sampleField(field,w,h,u,v){
  const fx=clamp(u,0,1)*(w-1);
  const fy=clamp(v,0,1)*(h-1);
  const x0=Math.floor(fx),y0=Math.floor(fy);
  const x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1);
  const tx=fx-x0,ty=fy-y0;
  const a=field[y0*w+x0],b=field[y0*w+x1];
  const c=field[y1*w+x0],d=field[y1*w+x1];
  return (a+(b-a)*tx)*(1-ty)+(c+(d-c)*tx)*ty;
}

export function applyFetalSurface(group,rgbaData,texWidth,texHeight,depthMap){
  if(!group?.userData?.reliefGeo||!group?.userData?.reliefMat)return;
  const {reliefGeo,reliefMat,uvArr}=group.userData;
  const pos=reliefGeo.attributes.position;
  const {basePos,width,height}=reliefGeo.userData;

  for(let i=0;i<pos.count;i++){
    const u=uvArr[i*2];
    const v=uvArr[i*2+1];
    const px=basePos[i*3];
    const py=basePos[i*3+1];
    const nx=px/(width*0.5);
    const ny=py/(height*0.5);
    const dome=Math.pow(Math.max(0,1-(nx*nx+ny*ny)*0.88),0.75);
    const depth=sampleField(depthMap,texWidth,texHeight,u,1-v);
    const pz=depth>0.01
      ?(-0.04+0.09*dome+0.36*Math.pow(depth,0.68))
      :(-0.10+0.06*dome);
    pos.setZ(i,pz);
    basePos[i*3+2]=pz;
  }
  pos.needsUpdate=true;
  reliefGeo.computeVertexNormals();

  const texture=new T.DataTexture(rgbaData,texWidth,texHeight,T.RGBAFormat);
  texture.colorSpace=T.SRGBColorSpace;
  texture.flipY=true;
  texture.minFilter=T.LinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=false;
  texture.needsUpdate=true;

  if(reliefMat.map)reliefMat.map.dispose();
  reliefMat.map=texture;
  reliefMat.opacity=1;
  reliefMat.needsUpdate=true;

  group.userData.textures.push(texture);
  group.userData.surfaceReady=true;
  group.userData.hydratedAt=performance.now();
}

export function animateModel(group,timeMs,mode='float',reducedMotion=false){
  if(!group?.userData?.reliefGeo)return;
  const {reliefGeo,reliefMat,coreMesh,haloMesh,uvArr,surfaceReady,hydratedAt}=group.userData;
  const pos=reliefGeo.attributes.position;
  const {basePos}=reliefGeo.userData;

  if(surfaceReady){
    const reveal=reducedMotion?1:clamp((timeMs-(hydratedAt||0))/260,0,1);
    reliefMat.opacity=smoothstep(0,1,reveal);
  }

  if(reducedMotion){
    for(let i=0;i<pos.count;i++){
      pos.setXYZ(i,basePos[i*3],basePos[i*3+1],basePos[i*3+2]);
    }
    pos.needsUpdate=true;
    group.position.set(0,0,0);
    group.rotation.set(0,0,0);
    return;
  }

  const t=timeMs*0.001;
  const isKick=mode==='kick';
  const isWave=mode==='wave';
  const breath=Math.sin(t*1.85)+0.2*Math.sin(t*3.7);
  const floatY=Math.sin(t*1.05)*0.024;
  const gentleTiltZ=isWave?0.055*Math.sin(t*2.1):Math.sin(t*0.78)*0.022;
  const gentleYaw=isWave?0.07*Math.sin(t*1.65):Math.sin(t*0.58)*0.032;
  const pitchKick=isKick?0.045*Math.sin(t*3.8):0;

  group.position.set(0,floatY+(isKick?0.015*Math.abs(Math.sin(t*3.8)):0),0);
  group.rotation.set(pitchKick,gentleYaw,gentleTiltZ);

  // Localized subtle 3D living displacement (breathing belly, gentle kick ripple, wave motion)
  for(let i=0;i<pos.count;i++){
    const bx=basePos[i*3];
    const by=basePos[i*3+1];
    const bz=basePos[i*3+2];
    const u=uvArr[i*2];
    const v=uvArr[i*2+1];

    // Breathing belly pulse around center-chest/torso
    const du=u-0.5;
    const dv=v-0.50;
    const chestMask=Math.exp(-(du*du*14+dv*dv*12));
    let dz=breath*0.024*chestMask;
    let dy=0;
    let dx=0;

    if(isKick){
      // Lower body playful kick pulse (bottom half of baby UV)
      const lowerWeight=smoothstep(0.55,0.18,v)*Math.exp(-du*du*7);
      const kickPulse=Math.pow(Math.max(0,Math.sin(t*4.1)),2);
      const kickWave=Math.sin(t*4.1+u*5.5)*0.036;
      dz+=(kickPulse*0.042+kickWave*0.45)*lowerWeight;
      dy+=Math.sin(t*4.1)*0.022*lowerWeight;
    } else if(isWave){
      // Upper-side playful turn & hand wave motion
      const sideWeight=smoothstep(0.32,0.78,v)*Math.exp(-((u-0.62)**2)*8);
      const wavePulse=Math.sin(t*4.4);
      dx+=wavePulse*0.018*sideWeight;
      dy+=Math.cos(t*4.4)*0.016*sideWeight;
      dz+=Math.sin(t*4.4+0.6)*0.024*sideWeight;
    }

    pos.setXYZ(i,bx+dx,by+dy,bz+dz);
  }
  pos.needsUpdate=true;

  if(coreMesh){
    coreMesh.material.opacity=0.10+0.03*Math.sin(t*1.85);
    coreMesh.scale.setScalar(1+0.02*breath);
  }
  if(haloMesh){
    haloMesh.rotation.z=t*0.18;
    haloMesh.rotation.x=Math.sin(t*0.6)*0.12;
  }
}

export function disposeModel(group){
  if(!group)return;
  const materials=new Set();
  const textures=new Set(group.userData?.textures||[]);
  group.traverse(node=>{
    node.geometry?.dispose();
    if(node.material){
      for(const mat of Array.isArray(node.material)?node.material:[node.material]){
        materials.add(mat);
        for(const key of ['map','normalMap','bumpMap','roughnessMap']){
          if(mat[key])textures.add(mat[key]);
        }
      }
    }
  });
  textures.forEach(tex=>tex?.dispose?.());
  materials.forEach(mat=>mat.dispose());
}
