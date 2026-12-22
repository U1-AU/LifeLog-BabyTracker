import {bodySurface} from './bodySurface.js';
import * as T from 'three';

// Articulated living 3D baby model (illustrative antenatal visual, never diagnostic data).
const bell=(x,y,w,h)=>Math.exp(-((x/w)**2+(y/h)**2));
function oval(parent,material,position,radii,segments=24){
  const mesh=new T.Mesh(new T.SphereGeometry(1,segments,segments),material);
  mesh.scale.set(...radii);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function sweep(parent,material,points,radii,radialSegs=14){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const n=Math.max(12,points.length*7);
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

function sculptHead(parent,skin,rose,crease,maturity){
  const head=new T.Group();
  head.position.set(-.105,.328,.04);
  const baseRot={x:.20+.07*maturity,y:-.54,z:.02};
  head.rotation.set(baseRot.x,baseRot.y,baseRot.z,'YXZ');
  head.scale.setScalar(.332-.03*maturity);
  parent.add(head);

  const complexion=skin.clone();
  complexion.vertexColors=true;
  const skull=oval(head,complexion,[0,0,0],[1,1,1],96);
  const colours=[];
  const pos=skull.geometry.attributes.position;
  function relief(x,y){
    const side=Math.abs(x);
    return .14*bell(x,y+.26,.55,.52)
      +(.105+.058*maturity)*bell(side-.39,y+.29,.28,.24)
      -.052*bell(side-.32,y+.07,.24,.11)
      +.072*bell(side-.32,y-.07,.31,.105)
      +.086*bell(x,y+.13,.105,.23)
      +.142*bell(x,y+.265,.156,.11)
      +.065*bell(side-.119,y+.297,.068,.048)
      +.108*bell(x,y+.49,.31,.145)
      +.158*bell(x,y+.69,.32,.19);
  }
  const width=y=>.93-(.16-.08*maturity)*Math.max(0,-y);
  const front=(x,y)=>Math.sqrt(Math.max(0,1-(x/width(y))**2-y*y))+relief(x,y);
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),x=pos.getX(i)*width(y),z=pos.getZ(i);
    const blush=Math.max(0,z)*(.52*bell(Math.abs(x)-.43,y+.31,.255,.185)+.34*bell(x,y+.29,.16,.11));
    colours.push(1,1-blush*.88,1-blush*.76);
    pos.setXYZ(i,x,y,z>0?z+relief(x,y)*T.MathUtils.smoothstep(z,0,.35):z*1.05);
  }
  skull.geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  skull.geometry.computeVertexNormals();

  function feature(mat,coords,r,target=head){
    return sweep(target,mat,coords.map(([x,y,d=0])=>[x,y,front(x,y)+d]),r,12);
  }

  const eyelids=[];
  for(const s of [-1,1]){
    // Closed curved sleeping baby eyes with soft animated lid flap
    const lidGroup=new T.Group();
    head.add(lidGroup);
    feature(crease,[[.15*s,-.105],[.26*s,-.136],[.38*s,-.137],[.5*s,-.10],[.555*s,-.078]],[.001,.012,.014,.009,.001],lidGroup);
    feature(skin,[[.15*s,-.088],[.27*s,-.098],[.39*s,-.10],[.53*s,-.07]],[.001,.036,.035,.001],lidGroup);
    eyelids.push(lidGroup);
    // Soft nose crease, rosy ear & gentle cheek dimple
    feature(crease,[[.055*s,-.314],[.097*s,-.322],[.13*s,-.314]],[.001,.014,.001]);
    oval(head,rose,[s*.887,-.185,.03],[.089,.192,.131],18).rotation.x=.26;
    sweep(head,skin,[[s*.92,-.305,.06],[s*.965,-.18,.13],[s*.95,-.04,.067],[s*.94,-.07,-.055],[s*.939,-.24,-.041]],[.003,.024,.033,.024,.004],10);
    feature(rose,[[0,-.462],[s*.07,-.453],[s*.15,-.48],[s*.208,-.488]],[.024,.030,.017,.001]);
  }
  const mouthGroup=new T.Group();
  head.add(mouthGroup);
  feature(rose,[[-.19,-.488],[0,-.515],[.19,-.488]],[.001,.04,.001],mouthGroup);
  feature(crease,[[-.2,-.488],[-.09,-.486,.017],[0,-.49,.025],[.09,-.486,.017],[.2,-.488]],[.001,.009,.008,.009,.001],mouthGroup);

  return {group:head,baseRot,eyelids,mouthGroup};
}

function buildArm(parent,skin,rose,s,m){
  const f=.84+.24*m;
  const shoulderZ=s*(.15+.022*m);
  const shoulder=new T.Group();
  shoulder.position.set(.088,.008,shoulderZ);
  parent.add(shoulder);

  // Smooth rounded deltoid cap sitting inside torso socket
  oval(shoulder,skin,[0,0,0],[.086*f,.084*f,.082*f],20);

  // Upper arm vector from shoulder -> elbow
  const elbowLocal=[-.132,-.135,s*.118];
  sweep(shoulder,skin,[[0,0,0],[-.068,-.072,s*.065],elbowLocal],[.082*f,.068*f,.060*f],14);

  const elbow=new T.Group();
  elbow.position.set(...elbowLocal);
  shoulder.add(elbow);
  oval(elbow,skin,[0,0,0],[.062*f,.060*f,.058*f],18);

  // Forearm vector from elbow -> wrist (natural fetal curl up toward face)
  const wristLocal=[-.195,.138,s*.042];
  sweep(elbow,skin,[[0,0,0],[-.108,.062,s*.032],wristLocal],[.060*f,.053*f,.044*f],14);

  const hand=new T.Group();
  hand.position.set(...wristLocal);
  elbow.add(hand);

  // Chubby plush palm
  oval(hand,skin,[-.012,.024,0],[.046*f,.056*f,.038*f],18);
  oval(hand,rose,[-.016,.024,s*-.012],[.032*f,.036*f,.022*f],14);

  // Thumb + 4 cute wiggling baby fingers
  const thumbGroup=new T.Group();
  thumbGroup.position.set(.018,.04,s*.018);
  hand.add(thumbGroup);
  sweep(thumbGroup,skin,[[0,0,0],[.008,.026,s*.012],[-.002,.046,s*.006]],[.016*f,.014*f,.012*f],10);
  oval(thumbGroup,rose,[-.002,.048,s*.006],[.013*f,.013*f,.013*f],10);

  const fingers=[];
  for(let j=0;j<4;j++){
    const fg=new T.Group();
    const ox=-.032+.017*j, oy=.052+.006*(1.5-Math.abs(j-1.5));
    fg.position.set(ox,oy,0);
    hand.add(fg);
    const len=[.038,.048,.051,.042][j]*f;
    sweep(fg,skin,[[0,0,0],[-.014,len*.52,-s*.006],[-.028,len,-s*.012]],[.015*f,.013*f,.011*f],10);
    oval(fg,rose,[-.028,len,-s*.012],[.012*f,.012*f,.012*f],10);
    fingers.push(fg);
  }

  return {shoulder,elbow,hand,thumb:thumbGroup,fingers,side:s};
}

function buildLeg(parent,skin,rose,s,m){
  const f=.84+.24*m;
  const near=s>0;
  const hipZ=s*(.13+.02*m);
  const hip=new T.Group();
  hip.position.set(.105,-.345,hipZ);
  parent.add(hip);

  oval(hip,skin,[0,0,0],[.106*f,.102*f,.098*f],20);

  const kneeLocal=[-.255-.03*m,near?.16:.21,s*.078];
  sweep(hip,skin,[[0,0,0],[-.14,.09,s*.05],kneeLocal],[.102*f,.088*f,.072*f],14);

  const knee=new T.Group();
  knee.position.set(...kneeLocal);
  hip.add(knee);
  oval(knee,skin,[0,0,0],[.074*f,.070*f,.068*f],18);

  const ankleLocal=[-.115,-.265,near?-.038:-.02];
  sweep(knee,skin,[[0,0,0],[-.06,-.14,-.018],ankleLocal],[.072*f,.062*f,.046*f],14);

  const foot=new T.Group();
  foot.position.set(...ankleLocal);
  knee.add(foot);
  // Heel and cushioned sole
  oval(foot,skin,[.012,-.018,0],[.046*f,.042*f,.044*f],16);
  sweep(foot,skin,[[.012,-.014,0],[-.058,-.008,0],[-.116,.012,0]],[.046*f,.042*f,.046*f],12);
  oval(foot,rose,[-.112,.012,0],[.042*f,.034*f,.052*f],16);

  // 5 cute baby toes per foot
  for(let j=0;j<5;j++){
    const tz=s*((j-2)*.018*f);
    const sz=(.021-.0018*j)*f;
    oval(foot,skin,[-.145+.004*j,.016,tz],[sz*1.15,sz*.85,sz*.78],12);
  }

  return {hip,knee,foot,side:s};
}

function buildCord(parent,cordMat){
  const cord=new T.Group();
  cord.position.set(-.095,-.265,.115);
  parent.add(cord);
  sweep(cord,cordMat,[
    [0,0,0],[-.08,-.07,.09],[-.15,-.18,.04],[-.07,-.29,-.07],[.08,-.38,-.13],[.22,-.46,-.06]
  ],[.024,.021,.019,.018,.017,.015],10);
  return cord;
}

export function buildModel(week){
  const m=T.MathUtils.clamp((week-12)/30,0,1);
  const group=new T.Group();
  const surface=(color,roughness=.46)=>new T.MeshStandardMaterial({color,roughness});
  const skin=surface(new T.Color(0xde8b7e).lerp(new T.Color(0xf6b79c),m),.44);
  const rose=surface(0xc86e65,.40);
  const crease=surface(0x6b323d,.56);
  const cordMat=surface(0xd6858b,.42);

  const torsoRig=new T.Group();
  group.add(torsoRig);
  bodySurface(torsoRig,skin,m);
  const headRig=sculptHead(torsoRig,skin,rose,crease,m);
  const arms=[-1,1].map(s=>buildArm(torsoRig,skin,rose,s,m));
  const legs=[-1,1].map(s=>buildLeg(torsoRig,skin,rose,s,m));
  const cord=buildCord(torsoRig,cordMat);

  group.scale.setScalar(.74+.36*m);
  group.userData.rig={torso:torsoRig,head:headRig,arms,legs,cord};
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
  const breath=Math.sin(t*2.1);
  // Subtle organic chest breathing & buoyant amniotic curl
  torso.scale.set(1+breath*0.018,1+breath*0.010,1+breath*0.022);
  torso.rotation.set(Math.sin(t*0.75)*0.025,Math.sin(t*0.55)*0.03,Math.sin(t*0.9)*0.025);

  const isKick=mode==='kick';
  const isWave=mode==='wave';
  const headNod=isWave?.12*Math.sin(t*2.2):.045*Math.sin(t*1.15);
  const headTurn=isWave?.22+.08*Math.sin(t*1.8):.07*Math.sin(t*0.72);
  const headTilt=Math.sin(t*0.95)*.055;
  head.group.rotation.set(head.baseRot.x+headNod,head.baseRot.y+headTurn,head.baseRot.z+headTilt,'YXZ');

  // Subtle sleepy eyelid flutter every ~5 seconds + gentle lip breath
  const blinkWave=Math.pow(Math.max(0,Math.sin(t*0.65)),16);
  head.eyelids.forEach(lid=>{
    lid.scale.y=1-blinkWave*0.18;
  });
  head.mouthGroup.scale.set(1+breath*0.04,1-breath*0.03,1);

  // Arms: calm curl & finger wiggle, or joyful right-hand wave
  arms.forEach(a=>{
    const near=a.side>0;
    const waveBoost=isWave&&near?1:0;
    const calmWiggle=Math.sin(t*1.6+(near?0:1.7));
    a.shoulder.rotation.set(
      (near?1:-1)*(0.06*calmWiggle)+(waveBoost?-0.22+0.12*Math.sin(t*4.5):0),
      0,
      0.08*calmWiggle+(waveBoost?0.42+0.22*Math.sin(t*4.5):isKick?-0.08*Math.sin(t*3.2):0)
    );
    a.elbow.rotation.set(
      waveBoost?-0.18*Math.sin(t*4.5):0,
      0,
      (0.11+0.05*Math.sin(t*2.1+(near?.4:2.2)))*(waveBoost?1.4:1)+(waveBoost?-0.28:0)
    );
    a.hand.rotation.set(0.08*Math.sin(t*2.6),waveBoost?0.35*Math.sin(t*6.2):0,0.09*Math.sin(t*3.1));
    a.thumb.rotation.z=0.14*Math.sin(t*2.9);
    a.fingers.forEach((f,j)=>{
      f.rotation.z=(0.12+0.08*j)*Math.sin(t*(waveBoost?5.5:2.3)+j*0.55);
    });
  });

  // Legs: gentle floating womb pedal or playful baby kicks!
  legs.forEach(l=>{
    const phase=l.side>0?0:Math.PI;
    const speed=isKick?4.8:1.45;
    const amp=isKick?1:0.32;
    const cycle=Math.sin(t*speed+phase);
    l.hip.rotation.set(
      l.side*0.05*cycle,
      0,
      0.16*amp+0.24*amp*cycle
    );
    l.knee.rotation.set(
      0,
      0,
      -0.28*amp-0.36*amp*Math.sin(t*speed+phase-0.65)
    );
    l.foot.rotation.set(
      0,
      0,
      0.18*amp*Math.sin(t*speed+phase+0.4)
    );
  });

  // Graceful umbilical cord drift
  cord.rotation.set(0.06*Math.sin(t*1.1),0.08*Math.cos(t*0.9),0.05*Math.sin(t*1.4));
}

export function disposeModel(group){
  const materials=new Set();
  group.traverse(node=>{
    node.geometry?.dispose();
    if(node.material){
      for(const mat of Array.isArray(node.material)?node.material:[node.material])materials.add(mat);
    }
  });
  materials.forEach(mat=>mat.dispose());
}
