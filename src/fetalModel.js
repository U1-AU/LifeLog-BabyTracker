import {bodySurface} from './bodySurface.js';
import * as T from 'three';

// Anatomically sculpted real-looking living 3D human baby (illustrative visual, never diagnostic data).
const bell=(x,y,w,h)=>Math.exp(-((x/w)**2+(y/h)**2));

function createSkinTextures(){
  const size=128;
  const bumpData=new Uint8Array(size*size*4);
  const mottlingData=new Uint8Array(size*size*4);
  const hash=(x,y)=>{
    const n=Math.sin(x*127.1+y*311.7)*43758.5453123;
    return n-Math.floor(n);
  };
  const noise=(x,y)=>{
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
    const a=hash(ix%size,iy%size),b=hash((ix+1)%size,iy%size);
    const c=hash(ix%size,(iy+1)%size),d=hash((ix+1)%size,(iy+1)%size);
    return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy;
  };
  for(let y=0;y<size;y++){
    for(let x=0;x<size;x++){
      const idx=(y*size+x)*4;
      const micro=noise(x*.46,y*.46)*.65+noise(x*.9,y*.9)*.35;
      const mottle=noise(x*.08,y*.08)*.6+noise(x*.18,y*.18)*.4;
      const bVal=Math.round(122+micro*26);
      bumpData[idx]=bVal;bumpData[idx+1]=bVal;bumpData[idx+2]=bVal;bumpData[idx+3]=255;
      mottlingData[idx]=Math.min(255,Math.round(246+mottle*9));
      mottlingData[idx+1]=Math.min(255,Math.round(234+mottle*16));
      mottlingData[idx+2]=Math.min(255,Math.round(228+mottle*18));
      mottlingData[idx+3]=255;
    }
  }
  const wrap=(data)=>{
    const tex=new T.DataTexture(data,size,size,T.RGBAFormat);
    tex.wrapS=T.RepeatWrapping;
    tex.wrapT=T.RepeatWrapping;
    tex.needsUpdate=true;
    return tex;
  };
  const bumpMap=wrap(bumpData);
  bumpMap.repeat.set(7,7);
  const skinMap=wrap(mottlingData);
  skinMap.colorSpace=T.SRGBColorSpace;
  skinMap.repeat.set(3,3);
  return {bumpMap,skinMap};
}

function oval(parent,material,position,radii,segments=24){
  const mesh=new T.Mesh(new T.SphereGeometry(1,segments,segments),material);
  mesh.scale.set(...radii);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function sweep(parent,material,points,radii,radialSegs=16){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const n=Math.max(16,points.length*9);
  const profile=new T.CatmullRomCurve3(radii.map((r,i)=>new T.Vector3(i,r,0)));
  const geometry=new T.TubeGeometry(path,n,1,radialSegs,false);
  const pos=geometry.attributes.position;
  const v=new T.Vector3();
  for(let i=0;i<=n;i++){
    const t=path.getUtoTmapping(i/n);
    const radius=Math.max(.001,profile.getPoint(t).y);
    const center=path.getPointAt(i/n);
    for(let k=0;k<=radialSegs;k++){
      const index=i*(radialSegs+1)+k;
      v.fromBufferAttribute(pos,index).sub(center).multiplyScalar(radius).add(center);
      pos.setXYZ(index,v.x,v.y,v.z);
    }
  }
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);
  parent.add(mesh);
  return mesh;
}

function sculptEar(parent,skin,softWarm,s){
  const ear=new T.Group();
  ear.position.set(s*.855,-.155,-.015);
  ear.rotation.set(.12,s*.26,-s*.10);
  parent.add(ear);
  oval(ear,skin,[0,0,0],[.048,.138,.082],18);
  oval(ear,softWarm,[-s*.014,-.008,.018],[.028,.082,.045],14);
  sweep(ear,skin,
    [[s*.008,-.10,.028],[s*.042,-.03,.055],[s*.036,.075,.038],[0,.128,-.012],[-s*.022,.07,-.042]],
    [.025,.024,.022,.023,.016],10);
  oval(ear,skin,[s*.008,-.112,.022],[.032,.040,.038],14);
}

function sculptHead(parent,skin,lipMat,lidMat,lashMat,hairMat,softWarm,maturity){
  const head=new T.Group();
  head.position.set(-.092,.322,.034);
  const baseRot={x:.18+.05*maturity,y:-.48,z:.02};
  head.rotation.set(baseRot.x,baseRot.y,baseRot.z,'YXZ');
  // Natural human infant head-to-body ratio (balanced, not oversized cranium)
  head.scale.setScalar(.294-.020*maturity);
  parent.add(head);

  const complexion=skin.clone();
  complexion.vertexColors=true;
  const skull=oval(head,complexion,[0,0,0],[1,1,1],128);
  const colours=[];
  const pos=skull.geometry.attributes.position;

  function relief(x,y){
    const side=Math.abs(x);
    return (
      // Balanced forehead & lower parietal crown with soft temple hollows
      .075*bell(x,y-.16,.68,.46)
      -.058*bell(side-.72,y-.04,.22,.28)
      +.085*bell(x,y-.06,.56,.24)
      +.045*bell(side-.30,y+.02,.21,.07)
      // Gently recessed eye sockets so closed eyelids nest naturally
      -.085*bell(side-.295,y+.095,.20,.10)
      // Plump newborn buccal cheek pads & soft cheek fullness
      +(.148+.062*maturity)*bell(side-.43,y+.30,.31,.24)
      // Dainty human baby nose bridge tapering to a soft rounded button tip
      +.082*bell(x,y+.16,.092,.17)
      +.156*bell(x,y+.295,.124,.092)
      +.068*bell(side-.102,y+.322,.060,.044)
      -.024*bell(side-.058,y+.355,.040,.024)
      // Soft philtrum groove above bow-shaped upper baby lip & rounded chin
      -.024*bell(x,y+.395,.046,.040)
      +.118*bell(x,y+.466,.182,.062)
      +.106*bell(x,y+.542,.168,.060)
      -.028*bell(x,y+.504,.20,.022)
      -.032*bell(x,y+.605,.18,.034)
      +.145*bell(x,y+.70,.28,.16)
    );
  }

  // Real infant jawline narrowing gently to soft chin, slightly softer upper crown
  const width=y=>.92-(.18-.05*maturity)*Math.max(0,-y)+.045*bell(0,y-.16,1,.30);
  const crownSq=y=>y>.42?1-.065*((y-.42)/.58)**2:1;
  const front=(x,y)=>Math.sqrt(Math.max(0,1-(x/width(y))**2-y*y))+relief(x,y);

  for(let i=0;i<pos.count;i++){
    const rawY=pos.getY(i), y=rawY*crownSq(rawY), x=pos.getX(i)*width(y), z=pos.getZ(i);
    if(z>0){
      const d=relief(x,y)*T.MathUtils.smoothstep(z,0,.35);
      pos.setXYZ(i,x,y,z+d);
    }else{
      pos.setXYZ(i,x,y,z*1.03);
    }
    const sx=Math.abs(x);
    const cheekBlush=Math.max(0,z)*bell(sx-.44,y+.31,.26,.20)*.28;
    const noseWarmth=Math.max(0,z)*bell(x,y+.295,.13,.09)*.15;
    const eyeShadow=Math.max(0,z)*bell(sx-.295,y+.095,.18,.09)*.12;
    const lipTint=Math.max(0,z)*bell(x,y+.492,.19,.068)*.30;
    const chinShade=Math.max(0,z)*bell(x,y+.595,.21,.04)*.11;
    // Soft scalp hair tint near upper back hairline (later weeks show real wispy cap + soft tone)
    const hairShade=maturity>.34?T.MathUtils.smoothstep(y-z*.32,.18,.58)*T.MathUtils.clamp((maturity-.34)/.5,0,1)*.32:0;
    const r=Math.max(.38,Math.min(1,1-.02*eyeShadow+.03*lipTint-hairShade*1.1));
    const g=Math.max(.32,1-cheekBlush*.72-noseWarmth*.62-lipTint*.84-eyeShadow*.68-chinShade*.65-hairShade*1.32);
    const b=Math.max(.30,1-cheekBlush*.66-noseWarmth*.56-lipTint*.78-eyeShadow*.58-chinShade*.62-hairShade*1.42);
    colours.push(r,g,b);
  }
  skull.geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  skull.geometry.computeVertexNormals();

  function feature(mat,coords,r,target=head){
    return sweep(target,mat,coords.map(([x,y,d=0])=>[x,y,front(x,y)+d]),r,12);
  }

  const eyelids=[];
  for(const s of [-1,1]){
    // Natural recessed sleeping eyelid cushion with soft curved lash line
    oval(head,lidMat,[.295*s,-.098,front(.295*s,-.098)-.05],[.142,.096,.098],20);
    const lidGroup=new T.Group();
    lidGroup.position.set(.295*s,-.095,front(.295*s,-.095)-.03);
    head.add(lidGroup);
    oval(lidGroup,lidMat,[0,.01,.014],[.150,.080,.080],18);
    sweep(lidGroup,lashMat,
      [[-.125*s,-.020,.062],[-.050*s,-.036,.083],[.032*s,-.036,.084],[.118*s,-.016,.058]],
      [.003,.0075,.0075,.003],10);
    // Soft pale-taupe curved newborn eyebrows
    feature(lashMat,[[.15*s,.044,.003],[.265*s,.068,.005],[.39*s,.055,.004],[.49*s,.022,.002]],[.003,.009,.008,.003]);
    eyelids.push(lidGroup);

    sculptEar(head,skin,softWarm,s);
    oval(head,lashMat,[.065*s,-.340,front(.065*s,-.340)-.008],[.022,.015,.015],10);
  }

  // Soft natural baby lips without harsh outline ridges
  const mouthGroup=new T.Group();
  head.add(mouthGroup);
  feature(lipMat,[[-.168,-.490,-.002],[-.072,-.466,.012],[0,-.474,.015],[.072,-.466,.012],[.168,-.490,-.002]],[.005,.028,.025,.028,.005],mouthGroup);
  feature(lipMat,[[-.150,-.504,-.002],[-.068,-.534,.012],[0,-.538,.014],[.068,-.534,.012],[.150,-.504,-.002]],[.005,.032,.034,.032,.005],mouthGroup);

  // Visible delicate newborn hair swirls resting on OUTER scalp contour (weeks 26–42)
  if(maturity>.38){
    const crown=new T.Group();
    head.add(crown);
    const wispLen=T.MathUtils.clamp((maturity-.38)/.55,0,1);
    const wisps=[
      [[-.12,.91,.02],[0,.95,.24],[.08,.86,.44]],
      [[-.28,.86,.08],[-.18,.88,.34],[-.08,.76,.56]],
      [[.14,.88,.06],[.26,.85,.32],[.22,.70,.56]],
      [[-.42,.74,-.12],[-.55,.70,.12],[-.52,.54,.36]],
      [[.38,.76,-.10],[.52,.72,.14],[.48,.56,.38]],
      [[0,.91,-.22],[.16,.84,-.48],[.12,.68,-.66]],
      [[-.22,.88,-.24],[-.32,.80,-.52],[-.26,.62,-.70]],
    ];
    wisps.forEach((pts)=>{
      const scaled=pts.map(([x,y,z])=>[x*1.01,y*(.97+.02*wispLen),z*1.01]);
      sweep(crown,hairMat,scaled,[.075*wispLen,.055*wispLen,.012],10);
    });
  }

  return {group:head,baseRot,eyelids,mouthGroup};
}

function buildArm(parent,skin,softWarm,nailMat,s,m){
  const f=.84+.25*m;
  const shoulderZ=s*(.142+.022*m);
  const shoulder=new T.Group();
  shoulder.position.set(.084,.014,shoulderZ);
  parent.add(shoulder);

  // Seamless shoulder socket sphere tucked well into torso
  oval(shoulder,skin,[0,0,0],[.090*f,.088*f,.086*f],20);

  // Gently arched upper arm flowing smoothly into elbow (no abrupt 90-degree crease!)
  const elbowLocal=[-.118,-.114,s*.104];
  sweep(shoulder,skin,[[.012,.010,-s*.010],[-.036,-.042,s*.038],[-.084,-.092,s*.078],elbowLocal],
    [.088*f,.080*f,.072*f,.064*f],16);

  const elbow=new T.Group();
  elbow.position.set(...elbowLocal);
  shoulder.add(elbow);
  oval(elbow,skin,[0,0,0],[.064*f,.062*f,.060*f],18);

  // Rounded chubby forearm with soft wrist band crease tapering gently into palm
  const wristLocal=[-.178,.128,s*.042];
  sweep(elbow,skin,[
    [0,0,0],[-.058,.032,s*.022],[-.122,.086,s*.035],[-.160,.114,s*.039],wristLocal
  ],[.064*f,.068*f,.059*f,.042*f,.045*f],16);

  const hand=new T.Group();
  hand.position.set(...wristLocal);
  elbow.add(hand);

  // Soft cushioned human baby palm (uniform silky skin tone, faint warm center)
  oval(hand,skin,[-.010,.022,0],[.043*f,.048*f,.033*f],18);
  oval(hand,skin,[.012,.016,s*.014],[.025*f,.029*f,.022*f],14);
  oval(hand,softWarm,[-.014,.022,s*-.010],[.024*f,.028*f,.016*f],12);

  const thumbGroup=new T.Group();
  thumbGroup.position.set(.018,.032,s*.016);
  hand.add(thumbGroup);
  const tTip=[-.004,.040,s*.005];
  sweep(thumbGroup,skin,[[0,0,0],[.007,.022,s*.010],tTip],[.0155*f,.0135*f,.0115*f],10);
  oval(thumbGroup,skin,tTip,[.0115*f,.0115*f,.011*f],10);
  oval(thumbGroup,nailMat,[-.006,.042,s*.008],[.0065*f,.0075*f,.004*f],8);

  const fingers=[];
  const fingerLens=[.036,.043,.041,.033];
  for(let j=0;j<4;j++){
    const fg=new T.Group();
    const ox=-.028+.015*j, oy=.044+.004*(1.5-Math.abs(j-1.5));
    fg.position.set(ox,oy,s*.003*(j-1.5));
    hand.add(fg);
    const len=fingerLens[j]*f;
    const p1=[-.012,len*.46,-s*.009];
    const p2=[-.026,len*.86,-s*.019];
    const tip=[-.031,len*.95,-s*.024];
    sweep(fg,skin,[[0,0,0],p1,p2,tip],[.0135*f,.012*f,.011*f,.0095*f],10);
    oval(fg,skin,tip,[.0098*f,.0098*f,.0098*f],10);
    oval(fg,nailMat,[tip[0]-.003,tip[1]+.003,tip[2]+s*.004],[.0062*f,.0075*f,.0038*f],8);
    fingers.push(fg);
  }

  return {shoulder,elbow,hand,thumb:thumbGroup,fingers,side:s};
}

function buildLeg(parent,skin,softWarm,nailMat,s,m){
  const f=.84+.25*m;
  const near=s>0;
  const hipZ=s*(.122+.018*m);
  const hip=new T.Group();
  hip.position.set(.110,-.350,hipZ);
  parent.add(hip);

  oval(hip,skin,[0,0,0],[.106*f,.102*f,.098*f],20);

  // Smooth plump thigh + soft knee roll
  const kneeLocal=[-.242-.026*m,near?.148:.198,s*.074];
  sweep(hip,skin,[
    [0,0,0],[-.086,.052,s*.034],[-.172,.115,s*.060],[-.210,.138,s*.068],kneeLocal
  ],[.108*f,.100*f,.094*f,.077*f,.074*f],16);

  const knee=new T.Group();
  knee.position.set(...kneeLocal);
  hip.add(knee);
  oval(knee,skin,[0,0,0],[.075*f,.072*f,.070*f],18);

  // Plump baby calf tapering neatly into soft ankle cuff
  const ankleLocal=[-.108,-.252,near?-.032:-.018];
  sweep(knee,skin,[
    [0,0,0],[-.036,-.082,-.010],[-.076,-.162,-.020],[-.098,-.222,-.028],ankleLocal
  ],[.074*f,.080*f,.068*f,.046*f,.048*f],16);

  const foot=new T.Group();
  foot.position.set(...ankleLocal);
  knee.add(foot);
  // Real human baby foot: all skin-toned plantar arch, rounded heel, flat broad forefoot (NO red bump!)
  oval(foot,skin,[.014,-.018,0],[.044*f,.038*f,.038*f],16);
  sweep(foot,skin,[[.010,-.016,0],[-.046,-.014,0],[-.096,-.004,0]],[.044*f,.041*f,.042*f],14);
  oval(foot,skin,[-.094,-.004,0],[.036*f,.022*f,.042*f],16);
  oval(foot,softWarm,[-.045,-.024,0],[.044*f,.014*f,.034*f],12);

  // 5 tidy progressive skin-toned baby toes tucked gently at the front of the foot
  const toeRadii=[.018,.0145,.013,.0115,.010];
  const toeLens=[.026,.024,.021,.018,.014];
  for(let j=0;j<5;j++){
    const idx=near?(4-j):j;
    const tr=toeRadii[idx]*f, tl=toeLens[idx]*f;
    const tz=s*((j-2)*.0155*f);
    const tx=-.102-tl*.78;
    oval(foot,skin,[tx+.010,-.002,tz],[tl*.95,tr*.82,tr*.78],12);
    oval(foot,skin,[tx,-.003,tz],[tr*.76,tr*.72,tr*.70],10);
    oval(foot,nailMat,[tx-.002,.002+tr*.32,tz],[tr*.48,tr*.20,tr*.45],8);
  }

  return {hip,knee,foot,side:s};
}

function buildCord(parent,jellyMat,veinMat,arteryMat){
  const cord=new T.Group();
  cord.position.set(-.098,-.258,.082);
  parent.add(cord);
  const pathPts=[
    [0,0,0],[-.075,-.065,.085],[-.145,-.175,.035],[-.068,-.285,-.068],[.082,-.375,-.125],[.22,-.455,-.055]
  ];
  sweep(cord,jellyMat,pathPts,[.023,.021,.019,.018,.017,.015],12);
  const vPts=[],aPts=[];
  const curve=new T.CatmullRomCurve3(pathPts.map(p=>new T.Vector3(...p)));
  for(let i=0;i<=18;i++){
    const t=i/18;
    const c=curve.getPoint(t);
    const ang=t*Math.PI*6.5;
    const r=.0065;
    vPts.push([c.x+Math.cos(ang)*r,c.y,c.z+Math.sin(ang)*r]);
    aPts.push([c.x-Math.cos(ang)*r,c.y,c.z-Math.sin(ang)*r]);
  }
  sweep(cord,veinMat,vPts,vPts.map(()=>.005),6);
  sweep(cord,arteryMat,aPts,aPts.map(()=>.0042),6);
  return cord;
}

export function buildModel(week){
  const m=T.MathUtils.clamp((week-12)/30,0,1);
  const group=new T.Group();
  const {bumpMap,skinMap}=createSkinTextures();

  // Velvety natural newborn skin with gentle matte warmth (never shiny toy plastic)
  const skinColor=new T.Color(0xda8c7c).lerp(new T.Color(0xf6c3b0),m);
  const skin=new T.MeshPhysicalMaterial({
    color:skinColor,
    map:skinMap,
    bumpMap,
    bumpScale:.0032,
    roughness:.58,
    sheen:.56,
    sheenRoughness:.68,
    sheenColor:new T.Color(0xffe1d4),
    clearcoat:.05,
    clearcoatRoughness:.52,
  });
  const softWarm=new T.MeshPhysicalMaterial({
    color:new T.Color(0xcf7b70).lerp(new T.Color(0xeba899),m),
    roughness:.55,
    sheen:.42,
    sheenColor:new T.Color(0xffd2ca),
  });
  const lipMat=new T.MeshPhysicalMaterial({
    color:new T.Color(0xc06a69).lerp(new T.Color(0xdc8280),m),
    roughness:.44,
    clearcoat:.14,
    clearcoatRoughness:.35,
  });
  const lidMat=new T.MeshPhysicalMaterial({
    color:new T.Color(0xc97b71).lerp(new T.Color(0xefad9b),m),
    roughness:.54,
    sheen:.45,
    sheenColor:new T.Color(0xffe2d8),
  });
  const lashMat=new T.MeshStandardMaterial({
    color:0x66413a,
    roughness:.76,
  });
  const hairMat=new T.MeshPhysicalMaterial({
    color:0x573b32,
    roughness:.78,
    sheen:.35,
    sheenColor:new T.Color(0x8c6454),
  });
  const nailMat=new T.MeshPhysicalMaterial({
    color:0xf9e5df,
    roughness:.30,
    clearcoat:.42,
    clearcoatRoughness:.22,
  });
  const jellyMat=new T.MeshPhysicalMaterial({
    color:0xf2ced4,
    roughness:.24,
    transparent:true,
    opacity:.62,
    clearcoat:.65,
    clearcoatRoughness:.18,
  });
  const veinMat=new T.MeshStandardMaterial({color:0x7b4c80,roughness:.48});
  const arteryMat=new T.MeshStandardMaterial({color:0xa84152,roughness:.48});

  const torsoRig=new T.Group();
  group.add(torsoRig);
  bodySurface(torsoRig,skin,m);
  const headRig=sculptHead(torsoRig,skin,lipMat,lidMat,lashMat,hairMat,softWarm,m);
  const arms=[-1,1].map(s=>buildArm(torsoRig,skin,softWarm,nailMat,s,m));
  const legs=[-1,1].map(s=>buildLeg(torsoRig,skin,softWarm,nailMat,s,m));
  const cord=buildCord(torsoRig,jellyMat,veinMat,arteryMat);

  group.scale.setScalar(.74+.36*m);
  group.userData.rig={torso:torsoRig,head:headRig,arms,legs,cord};
  group.userData.textures=[bumpMap,skinMap];
  return group;
}

export function animateModel(group,timeMs,mode='float',reducedMotion=false){
  const rig=group?.userData?.rig;
  if(!rig)return;
  const {torso,head,arms,legs,cord}=rig;
  if(reducedMotion){
    torso.scale.set(1,1,1);
    torso.rotation.set(0,0,0);
    head.group.rotation.set(head.baseRot.x,head.baseRot.y,head.baseRot.z,'YXZ');
    head.eyelids.forEach(l=>l.scale.set(1,1,1));
    head.mouthGroup.scale.set(1,1,1);
    arms.forEach(a=>{
      a.shoulder.rotation.set(0,0,0);
      a.elbow.rotation.set(0,0,0);
      a.hand.rotation.set(0,0,0);
      a.thumb.rotation.set(0,0,0);
      a.fingers.forEach(f=>f.rotation.set(0,0,0));
    });
    legs.forEach(l=>{
      l.hip.rotation.set(0,0,0);
      l.knee.rotation.set(0,0,0);
      l.foot.rotation.set(0,0,0);
    });
    cord.rotation.set(0,0,0);
    return;
  }

  const t=timeMs*0.001;
  const rawBreath=Math.sin(t*2.05)+0.22*Math.sin(t*4.1);
  torso.scale.set(1+rawBreath*0.015,1+rawBreath*0.009,1+rawBreath*0.020);
  torso.rotation.set(Math.sin(t*0.72)*0.022,Math.sin(t*0.52)*0.028,Math.sin(t*0.86)*0.022);

  const isKick=mode==='kick';
  const isWave=mode==='wave';
  const headNod=isWave?.10*Math.sin(t*2.1):.042*Math.sin(t*1.12);
  const headTurn=isWave?.20+.075*Math.sin(t*1.75):.068*Math.sin(t*0.68);
  const headTilt=Math.sin(t*0.9)*0.048;
  head.group.rotation.set(head.baseRot.x+headNod,head.baseRot.y+headTurn,head.baseRot.z+headTilt,'YXZ');

  const blinkWave=Math.pow(Math.max(0,Math.sin(t*0.62)),14);
  head.eyelids.forEach(lid=>{
    lid.scale.y=1-blinkWave*0.14;
  });
  const suckWave=Math.pow(Math.max(0,Math.sin(t*1.1)),4);
  head.mouthGroup.scale.set(1+suckWave*0.035,1+suckWave*0.05,1+suckWave*0.04);

  arms.forEach(a=>{
    const near=a.side>0;
    const waveBoost=isWave&&near?1:0;
    const calmWiggle=Math.sin(t*1.5+(near?0:1.8));
    a.shoulder.rotation.set(
      (near?1:-1)*(0.05*calmWiggle)+(waveBoost?-0.20+0.11*Math.sin(t*4.2):0),
      0,
      0.07*calmWiggle+(waveBoost?0.38+0.20*Math.sin(t*4.2):isKick?-0.07*Math.sin(t*3.0):0)
    );
    a.elbow.rotation.set(
      waveBoost?-0.16*Math.sin(t*4.2):0,
      0,
      (0.09+0.045*Math.sin(t*1.9+(near?.4:2.2)))*(waveBoost?1.35:1)+(waveBoost?-0.24:0)
    );
    a.hand.rotation.set(0.07*Math.sin(t*2.4),waveBoost?0.32*Math.sin(t*5.8):0,0.08*Math.sin(t*2.9));
    a.thumb.rotation.z=0.12*Math.sin(t*2.7);
    a.fingers.forEach((f,j)=>{
      f.rotation.z=(0.11+0.07*j)*Math.sin(t*(waveBoost?5.2:2.1)+j*0.52);
    });
  });

  legs.forEach(l=>{
    const phase=l.side>0?0:Math.PI;
    const speed=isKick?4.4:1.35;
    const amp=isKick?.92:0.28;
    const cycle=Math.sin(t*speed+phase);
    l.hip.rotation.set(l.side*0.04*cycle,0,0.14*amp+0.22*amp*cycle);
    l.knee.rotation.set(0,0,-0.24*amp-0.32*amp*Math.sin(t*speed+phase-0.62));
    l.foot.rotation.set(0,0,0.16*amp*Math.sin(t*speed+phase+0.4));
  });

  cord.rotation.set(0.05*Math.sin(t*1.05),0.07*Math.cos(t*0.88),0.04*Math.sin(t*1.32));
}

export function disposeModel(group){
  const materials=new Set();
  const textures=new Set(group?.userData?.textures||[]);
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
