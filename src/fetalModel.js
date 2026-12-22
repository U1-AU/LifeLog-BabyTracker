import {bodySurface} from './bodySurface.js';
import * as T from 'three';

// Procedurally sculpted living 3D human baby (illustrative visual, never diagnostic data).
const bell=(x,y,w,h)=>Math.exp(-((x/w)**2+(y/h)**2));

function createSkinTextures(){
  const size=128;
  const bumpData=new Uint8Array(size*size*4);
  const mottlingData=new Uint8Array(size*size*4);
  // Deterministic 2D hash for natural infant skin pores, fine crease texture and soft capillary warmth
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
      const micro=noise(x*.42,y*.42)*.6+noise(x*.85,y*.85)*.4;
      const mottle=noise(x*.09,y*.09)*.65+noise(x*.2,y*.2)*.35;
      const bVal=Math.round(115+micro*40);
      bumpData[idx]=bVal;bumpData[idx+1]=bVal;bumpData[idx+2]=bVal;bumpData[idx+3]=255;
      // Subtle translucent peach-rose micro mottling typical of newborn skin
      mottlingData[idx]=Math.min(255,Math.round(244+mottle*11));
      mottlingData[idx+1]=Math.min(255,Math.round(229+mottle*20));
      mottlingData[idx+2]=Math.min(255,Math.round(224+mottle*22));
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
  bumpMap.repeat.set(6,6);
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

function sweep(parent,material,points,radii,radialSegs=14){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const n=Math.max(14,points.length*8);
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

function sculptEar(parent,skin,rose,s){
  const ear=new T.Group();
  ear.position.set(s*.845,-.165,.025);
  ear.rotation.set(.18,s*.24,-s*.12);
  parent.add(ear);
  // Soft inner ear shell (concha) & warm recessed shade
  oval(ear,skin,[0,0,0],[.055,.155,.095],18);
  oval(ear,rose,[-s*.015,-.01,.02],[.035,.095,.055],14);
  // Curved anatomical ear helix rim and attached soft earlobe
  sweep(ear,skin,
    [[s*.01,-.11,.035],[s*.048,-.04,.065],[s*.042,.085,.045],[0,.145,-.015],[-s*.025,.08,-.05]],
    [.028,.026,.024,.026,.018],10);
  oval(ear,skin,[s*.01,-.125,.028],[.034,.044,.042],14);
}

function sculptHead(parent,skin,lipMat,lidMat,lashMat,hairMat,maturity){
  const head=new T.Group();
  head.position.set(-.098,.326,.038);
  const baseRot={x:.21+.06*maturity,y:-.50,z:.02};
  head.rotation.set(baseRot.x,baseRot.y,baseRot.z,'YXZ');
  // True infant head scale balanced gently with developing body
  head.scale.setScalar(.318-.026*maturity);
  parent.add(head);

  const complexion=skin.clone();
  complexion.vertexColors=true;
  const skull=oval(head,complexion,[0,0,0],[1,1,1],128);
  const colours=[];
  const pos=skull.geometry.attributes.position;

  function relief(x,y){
    const side=Math.abs(x);
    return (
      // Soft rounded baby neurocranium & temple tapering
      .125*bell(x,y-.22,.72,.58)
      -.055*bell(side-.74,y-.02,.20,.26)
      // Forehead fullness & gentle brow bone arch
      +.11*bell(x,y-.10,.58,.28)
      +.048*bell(side-.31,y+.02,.22,.08)
      // Recessed soft eye sockets (orbital hollows for real eyelids to sit inside)
      -.088*bell(side-.30,y+.095,.21,.105)
      // Plump newborn buccal cheek pads & zygomatic warmth
      +(.155+.068*maturity)*bell(side-.44,y+.31,.30,.24)
      // Nasal bridge tapering smoothly to a soft upturned button tip + nostril alae
      +.096*bell(x,y+.16,.105,.18)
      +.172*bell(x,y+.295,.142,.102)
      +.082*bell(side-.118,y+.322,.072,.052)
      -.028*bell(side-.065,y+.355,.045,.028)
      // Philtrum indentation under nose
      -.026*bell(x,y+.395,.052,.042)
      // Plump Cupid's bow upper lip + cushioned lower lip + dimpled newborn chin
      +.128*bell(x,y+.468,.195,.068)
      +.112*bell(x,y+.548,.182,.065)
      -.032*bell(x,y+.508,.22,.025)
      -.035*bell(x,y+.61,.19,.036)
      +.158*bell(x,y+.71,.29,.165)
    );
  }

  // Organic narrow infant jaw tapering smoothly toward chin (no harsh egg contour)
  const width=y=>.91-(.20-.06*maturity)*Math.max(0,-y)+.05*bell(0,y-.18,1,.32);
  const front=(x,y)=>Math.sqrt(Math.max(0,1-(x/width(y))**2-y*y))+relief(x,y);

  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),x=pos.getX(i)*width(y),z=pos.getZ(i);
    if(z>0){
      const d=relief(x,y)*T.MathUtils.smoothstep(z,0,.35);
      pos.setXYZ(i,x,y,z+d);
    }else{
      pos.setXYZ(i,x,y,z*1.04);
    }
    const sx=Math.abs(x);
    // Natural infant facial colouration: rosy buccal cheeks, nose tip, brow warmth, orbital shadow, subtle lip tint
    const cheekBlush=Math.max(0,z)*bell(sx-.45,y+.32,.26,.20)*.34;
    const noseWarmth=Math.max(0,z)*bell(x,y+.295,.14,.10)*.20;
    const eyeShadow=Math.max(0,z)*bell(sx-.30,y+.095,.19,.095)*.14;
    const lipTint=Math.max(0,z)*bell(x,y+.495,.21,.075)*.38;
    const chinShade=Math.max(0,z)*bell(x,y+.595,.22,.04)*.14;
    const r=Math.min(1,1-.03*eyeShadow+.04*lipTint);
    const g=Math.max(.42,1-cheekBlush*.75-noseWarmth*.65-lipTint*.88-eyeShadow*.72-chinShade*.7);
    const b=Math.max(.42,1-cheekBlush*.68-noseWarmth*.58-lipTint*.82-eyeShadow*.62-chinShade*.68);
    colours.push(r,g,b);
  }
  skull.geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  skull.geometry.computeVertexNormals();

  function feature(mat,coords,r,target=head){
    return sweep(target,mat,coords.map(([x,y,d=0])=>[x,y,front(x,y)+d]),r,12);
  }

  const eyelids=[];
  for(const s of [-1,1]){
    // Recessed sculpted eyeball cushion + translucent eyelid dome + delicate soft lash fringe (NO dark slash rods!)
    oval(head,lidMat,[.305*s,-.098,front(.305*s,-.098)-.05],[.148,.102,.105],20);
    const lidGroup=new T.Group();
    lidGroup.position.set(.305*s,-.095,front(.305*s,-.095)-.03);
    head.add(lidGroup);
    // Soft closed upper eyelid swell + delicate lash shadow arc along lower rim of upper eyelid
    oval(lidGroup,lidMat,[0,.01,.015],[.158,.085,.085],18);
    sweep(lidGroup,lashMat,
      [[-.135*s,-.024,.065],[-.055*s,-.042,.088],[.035*s,-.042,.090],[.125*s,-.018,.062]],
      [.004,.010,.010,.004],10);
    // Delicate natural curved baby eyebrows
    feature(lashMat,[[.15*s,.042,.004],[.27*s,.068,.006],[.40*s,.055,.005],[.51*s,.02,.002]],[.004,.012,.010,.003]);
    eyelids.push(lidGroup);

    // Sculpted anatomical ears on left & right sides
    sculptEar(head,skin,lipMat,s);

    // Soft philtrum & rounded nostril opening accents
    oval(head,lashMat,[.072*s,-.342,front(.072*s,-.342)-.008],[.028,.018,.018],10);
  }

  // Soft bow-shaped human baby lips (animated gently during breathing)
  const mouthGroup=new T.Group();
  head.add(mouthGroup);
  feature(lipMat,[[-.185,-.492,-.002],[-.08,-.466,.014],[0,-.474,.018],[.08,-.466,.014],[.185,-.492,-.002]],[.006,.032,.028,.032,.006],mouthGroup);
  feature(lipMat,[[-.165,-.505,-.002],[-.075,-.538,.014],[0,-.542,.016],[.075,-.538,.014],[.165,-.505,-.002]],[.006,.036,.038,.036,.006],mouthGroup);

  // Delicate fine newborn scalp hair crown layers from mid-2nd trimester onward
  if(maturity>.32){
    const crown=new T.Group();
    const hairAlpha=T.MathUtils.clamp((maturity-.32)/.5,0,1);
    crown.scale.setScalar(.97+.045*hairAlpha);
    head.add(crown);
    oval(crown,hairMat,[0,.29,-.19],[.86,.72,.80],32);
    // Gentle soft baby crown wisps
    for(const a of [-.42,-.18,0,.18,.42]){
      sweep(crown,hairMat,[[a*.65,.52,-.25],[a*.78,.68,-.04],[a*.55,.58,.18]],[.08,.06,.02],8);
    }
  }

  return {group:head,baseRot,eyelids,mouthGroup};
}

function buildArm(parent,skin,rose,nailMat,s,m){
  const f=.84+.25*m;
  const shoulderZ=s*(.148+.022*m);
  const shoulder=new T.Group();
  shoulder.position.set(.086,.016,shoulderZ);
  parent.add(shoulder);

  oval(shoulder,skin,[0,0,0],[.082*f,.080*f,.078*f],20);

  // Chubby human baby upper arm with natural taper into gentle elbow dimple
  const elbowLocal=[-.128,-.126,s*.114];
  sweep(shoulder,skin,[[0,0,0],[-.042,-.048,s*.042],[-.092,-.098,s*.086],elbowLocal],
    [.080*f,.076*f,.068*f,.060*f],16);

  const elbow=new T.Group();
  elbow.position.set(...elbowLocal);
  shoulder.add(elbow);
  oval(elbow,skin,[0,0,0],[.062*f,.060*f,.058*f],18);

  // Plump newborn forearm with characteristic soft chubby wrist-roll constriction right before the palm!
  const wristLocal=[-.192,.135,s*.042];
  sweep(elbow,skin,[
    [0,0,0],[-.065,.038,s*.024],[-.132,.092,s*.036],[-.172,.122,s*.040],wristLocal
  ],[.060*f,.066*f,.058*f,.041*f,.046*f],16);

  const hand=new T.Group();
  hand.position.set(...wristLocal);
  elbow.add(hand);

  // Human baby palm (plump thenar thumb pad + cushioned hypothenar outer palm)
  oval(hand,skin,[-.012,.024,0],[.045*f,.052*f,.036*f],18);
  oval(hand,skin,[.012,.018,s*.015],[.028*f,.032*f,.025*f],14);
  oval(hand,rose,[-.016,.024,s*-.012],[.030*f,.034*f,.020*f],14);

  // Opposable baby thumb with soft knuckle bend & pale translucent thumbnail
  const thumbGroup=new T.Group();
  thumbGroup.position.set(.020,.034,s*.018);
  hand.add(thumbGroup);
  const tTip=[-.004,.044,s*.006];
  sweep(thumbGroup,skin,[[0,0,0],[.008,.024,s*.012],tTip],[.017*f,.015*f,.013*f],10);
  oval(thumbGroup,skin,tTip,[.013*f,.013*f,.012*f],10);
  oval(thumbGroup,nailMat,[-.007,.045,s*.010],[.008*f,.010*f,.005*f],8);

  // 4 naturally curved human fingers (varying anatomical length) with subtle pink fingernails
  const fingers=[];
  const fingerLens=[.040,.048,.046,.036];
  for(let j=0;j<4;j++){
    const fg=new T.Group();
    const ox=-.030+.016*j, oy=.048+.005*(1.5-Math.abs(j-1.5));
    fg.position.set(ox,oy,s*.004*(j-1.5));
    hand.add(fg);
    const len=fingerLens[j]*f;
    // Sleepy natural fetal finger curl inward toward palm
    const p1=[-.014,len*.46,-s*.010];
    const p2=[-.030,len*.86,-s*.022];
    const tip=[-.036,len*.95,-s*.028];
    sweep(fg,skin,[[0,0,0],p1,p2,tip],[.0145*f,.0132*f,.012*f,.0105*f],10);
    oval(fg,rose,tip,[.0108*f,.0108*f,.0108*f],10);
    // Tiny glossy baby fingernail bed on dorsal surface of distal tip
    oval(fg,nailMat,[tip[0]-.004,tip[1]+.004,tip[2]+s*.005],[.0075*f,.009*f,.0045*f],8);
    fingers.push(fg);
  }

  return {shoulder,elbow,hand,thumb:thumbGroup,fingers,side:s};
}

function buildLeg(parent,skin,rose,nailMat,s,m){
  const f=.84+.25*m;
  const near=s>0;
  const hipZ=s*(.124+.018*m);
  const hip=new T.Group();
  hip.position.set(.112,-.352,hipZ);
  parent.add(hip);

  oval(hip,skin,[0,0,0],[.104*f,.100*f,.096*f],20);

  // Chubby newborn thigh with natural thigh-roll contour and rounded knee pad
  const kneeLocal=[-.248-.028*m,near?.152:.202,s*.076];
  sweep(hip,skin,[
    [0,0,0],[-.088,.055,s*.035],[-.175,.118,s*.062],[-.215,.140,s*.070],kneeLocal
  ],[.106*f,.098*f,.092*f,.076*f,.074*f],16);

  const knee=new T.Group();
  knee.position.set(...kneeLocal);
  hip.add(knee);
  oval(knee,skin,[0,0,0],[.076*f,.072*f,.070*f],18);
  oval(knee,rose,[-.02,.015,s*.032],[.036*f,.032*f,.022*f],14);

  // Chubby human baby calf swell tapering down into ankle band crease!
  const ankleLocal=[-.112,-.258,near?-.034:-.018];
  sweep(knee,skin,[
    [0,0,0],[-.038,-.085,-.012],[-.078,-.165,-.022],[-.102,-.228,-.030],ankleLocal
  ],[.074*f,.080*f,.068*f,.045*f,.049*f],16);

  const foot=new T.Group();
  foot.position.set(...ankleLocal);
  knee.add(foot);
  // Real human baby foot: rounded projecting heel (calcaneus), fleshy arch, forefoot pad
  oval(foot,skin,[.016,-.018,0],[.046*f,.042*f,.042*f],16);
  oval(foot,rose,[.018,-.020,0],[.038*f,.034*f,.036*f],14);
  sweep(foot,skin,[[.012,-.014,0],[-.052,-.010,0],[-.106,.008,0]],[.046*f,.045*f,.048*f],14);
  oval(foot,rose,[-.104,.005,0],[.042*f,.032*f,.050*f],16);

  // 5 progressive human baby toes (larger hallux big toe on inside -> smaller pinky outside) + tiny toenails
  const toeRadii=[.024,.019,.017,.015,.013];
  const toeLens=[.034,.032,.028,.024,.019];
  for(let j=0;j<5;j++){
    const idx=near?(4-j):j;
    const tr=toeRadii[idx]*f, tl=toeLens[idx]*f;
    const tz=s*((j-2)*.018*f);
    const tx=-.112-tl;
    oval(foot,skin,[tx+.014,.014,tz],[tl*.95,tr*.88,tr*.82],12);
    oval(foot,rose,[tx,.013,tz],[tr*.75,tr*.75,tr*.72],10);
    oval(foot,nailMat,[tx-.002,.019+tr*.35,tz],[tr*.55,tr*.28,tr*.52],8);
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
  // Outer glistening Wharton's jelly sleeve
  sweep(cord,jellyMat,pathPts,[.024,.022,.020,.019,.018,.016],12);
  // Subtle braided inner umbilical vessels winding gracefully through the translucent sheath
  const vPts=[],aPts=[];
  const curve=new T.CatmullRomCurve3(pathPts.map(p=>new T.Vector3(...p)));
  for(let i=0;i<=18;i++){
    const t=i/18;
    const c=curve.getPoint(t);
    const ang=t*Math.PI*6.5;
    const r=.007;
    vPts.push([c.x+Math.cos(ang)*r,c.y,c.z+Math.sin(ang)*r]);
    aPts.push([c.x-Math.cos(ang)*r,c.y,c.z-Math.sin(ang)*r]);
  }
  sweep(cord,veinMat,vPts,vPts.map(()=>.0055),6);
  sweep(cord,arteryMat,aPts,aPts.map(()=>.0045),6);
  return cord;
}

export function buildModel(week){
  const m=T.MathUtils.clamp((week-12)/30,0,1);
  const group=new T.Group();
  const {bumpMap,skinMap}=createSkinTextures();

  // Warm realistic newborn subsurface-feel skin material (compatible with Node & WebGL)
  const skinColor=new T.Color(0xd68576).lerp(new T.Color(0xf6beaa),m);
  const skin=new T.MeshPhysicalMaterial({
    color:skinColor,
    map:skinMap,
    bumpMap,
    bumpScale:.0038,
    roughness:.50,
    sheen:.52,
    sheenRoughness:.62,
    sheenColor:new T.Color(0xffdfd2),
    clearcoat:.14,
    clearcoatRoughness:.38,
  });
  const rose=new T.MeshPhysicalMaterial({
    color:new T.Color(0xc56b63).lerp(new T.Color(0xe6958b),m),
    roughness:.44,
    sheen:.42,
    sheenColor:new T.Color(0xffc9c2),
  });
  const lipMat=new T.MeshPhysicalMaterial({
    color:new T.Color(0xb65456).lerp(new T.Color(0xd46b6c),m),
    roughness:.36,
    clearcoat:.28,
    clearcoatRoughness:.25,
  });
  const lidMat=new T.MeshPhysicalMaterial({
    color:new T.Color(0xc8746c).lerp(new T.Color(0xeea694),m),
    roughness:.46,
    sheen:.45,
    sheenColor:new T.Color(0xffdfd5),
  });
  const lashMat=new T.MeshStandardMaterial({
    color:0x6e433d,
    roughness:.72,
  });
  const hairMat=new T.MeshStandardMaterial({
    color:0x4b332c,
    roughness:.85,
  });
  const nailMat=new T.MeshPhysicalMaterial({
    color:0xfbe7e2,
    roughness:.24,
    clearcoat:.55,
    clearcoatRoughness:.18,
  });
  const jellyMat=new T.MeshPhysicalMaterial({
    color:0xf4d2d8,
    roughness:.22,
    transparent:true,
    opacity:.62,
    clearcoat:.7,
    clearcoatRoughness:.15,
  });
  const veinMat=new T.MeshStandardMaterial({color:0x7b4c80,roughness:.45});
  const arteryMat=new T.MeshStandardMaterial({color:0xa84152,roughness:.45});

  const torsoRig=new T.Group();
  group.add(torsoRig);
  bodySurface(torsoRig,skin,m);
  const headRig=sculptHead(torsoRig,skin,lipMat,lidMat,lashMat,hairMat,m);
  const arms=[-1,1].map(s=>buildArm(torsoRig,skin,rose,nailMat,s,m));
  const legs=[-1,1].map(s=>buildLeg(torsoRig,skin,rose,nailMat,s,m));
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
  // Natural asymmetric infant breathing (gentle inhale, soft lingering exhale)
  const rawBreath=Math.sin(t*2.05)+0.22*Math.sin(t*4.1);
  torso.scale.set(1+rawBreath*0.015,1+rawBreath*0.009,1+rawBreath*0.020);
  torso.rotation.set(Math.sin(t*0.72)*0.022,Math.sin(t*0.52)*0.028,Math.sin(t*0.86)*0.022);

  const isKick=mode==='kick';
  const isWave=mode==='wave';
  const headNod=isWave?.10*Math.sin(t*2.1):.042*Math.sin(t*1.12);
  const headTurn=isWave?.20+.075*Math.sin(t*1.75):.068*Math.sin(t*0.68);
  const headTilt=Math.sin(t*0.9)*0.048;
  head.group.rotation.set(head.baseRot.x+headNod,head.baseRot.y+headTurn,head.baseRot.z+headTilt,'YXZ');

  // Sleepy eyelid flutter & soft baby rooting/sucking lip pulse
  const blinkWave=Math.pow(Math.max(0,Math.sin(t*0.62)),14);
  head.eyelids.forEach(lid=>{
    lid.scale.y=1-blinkWave*0.14;
  });
  const suckWave=Math.pow(Math.max(0,Math.sin(t*1.1)),4);
  head.mouthGroup.scale.set(1+suckWave*0.035,1+suckWave*0.05,1+suckWave*0.04);

  // Arms: curled lovingly near face with subtle finger grasping, or waving hello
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

  // Legs: gentle swimming/pedal stretch or playful human baby womb kicks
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
