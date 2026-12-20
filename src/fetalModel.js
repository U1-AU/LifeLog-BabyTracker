import * as T from 'three';

// Original developmental illustration. Shape parameters are artistic, never patient measurements.
const bell=(x,y,w,h)=>Math.exp(-((x/w)**2+(y/h)**2));
function oval(parent,material,position,radii,segments=32){
  const mesh=new T.Mesh(new T.SphereGeometry(1,segments,segments),material);
  mesh.scale.set(...radii);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

// Sweep a variable radius along a curved centreline using parallel transport.
function sweep(parent,material,points,radii){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const n=points.length*8;
  // Radius controls belong to the original spline knots, not equal distances.
  const profile=new T.CatmullRomCurve3(radii.map((r,i)=>new T.Vector3(i,r,0)));
  const geometry=new T.TubeGeometry(path,n,1,14,false);
  const pos=geometry.attributes.position;
  const v=new T.Vector3();
  for(let i=0;i<=n;i++){
    const t=path.getUtoTmapping(i/n);
    const radius=Math.max(.001,profile.getPoint(t).y);
    const center=path.getPointAt(i/n);
    for(let k=0;k<=14;k++){
      const index=i*15+k;
      v.fromBufferAttribute(pos,index).sub(center).multiplyScalar(radius).add(center);
      pos.setXYZ(index,v.x,v.y,v.z);
    }
  }
  geometry.computeVertexNormals();
  parent.add(new T.Mesh(geometry,material));
}

function sculptHead(parent,skin,rose,crease,maturity){
  const head=new T.Group();
  head.position.set(-.112,.337,.012);
  head.rotation.set(.21+.075*maturity,-.645,-.065,'YXZ');
  head.scale.setScalar(.33-.032*maturity);
  parent.add(head);
  const complexion=skin.clone();
  complexion.vertexColors=true;
  const skull=oval(head,complexion,[0,0,0],[1,1,1],128);
  const colours=[];
  const pos=skull.geometry.attributes.position;
  function relief(x,y){
    const side=Math.abs(x);
    return .13*bell(x,y+.26,.55,.52)
      +(.087+.055*maturity)*bell(side-.38,y+.29,.27,.24)
      -.055*bell(side-.32,y+.07,.24,.11)
      +.07*bell(side-.32,y-.07,.31,.105)
      +.085*bell(x,y+.13,.105,.23)
      +.137*bell(x,y+.265,.154,.108)
      +.064*bell(side-.119,y+.297,.068,.048)
      +.105*bell(x,y+.49,.31,.145)
      +.156*bell(x,y+.69,.32,.19);
  }
  const width=y=>.92-(.18-.08*maturity)*Math.max(0,-y);
  const front=(x,y)=>Math.sqrt(Math.max(0,1-(x/width(y))**2-y*y))+relief(x,y);
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),x=pos.getX(i)*width(y),z=pos.getZ(i);
    const blush=Math.max(0,z)*(.48*bell(Math.abs(x)-.44,y+.31,.247,.175)+.31*bell(x,y+.29,.16,.105));
    colours.push(1,1-blush,1-blush*.82);
    pos.setXYZ(i,x,y,z>0?z+relief(x,y)*T.MathUtils.smoothstep(z,0,.35):z*1.05);
  }
  skull.geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  skull.geometry.computeVertexNormals();
  function feature(mat,coords,r){
    sweep(head,mat,coords.map(([x,y,d=0])=>[x,y,front(x,y)+d]),r);
  }
  for(const s of [-1,1]){
    feature(crease,[[.15*s,-.105],[.26*s,-.135],[.38*s,-.136],[.5*s,-.099],[.555*s,-.078]],[.001,.011,.013,.008,.001]);
    feature(skin,[[.15*s,-.09],[.27*s,-.099],[.39*s,-.102],[.53*s,-.072]],[.001,.036,.035,.001]);
    feature(crease,[[.055*s,-.314],[.097*s,-.322],[.13*s,-.314]],[.001,.014,.001]);
    oval(head,rose,[s*.887,-.185,.03],[.087,.191,.129]).rotation.x=.26;
    sweep(head,skin,[[s*.92,-.305,.06],[s*.965,-.18,.13],[s*.95,-.04,.067],[s*.94,-.07,-.055],[s*.939,-.24,-.041]],[.003,.024,.033,.024,.004]);
    feature(rose,[[0,-.465],[s*.07,-.455],[s*.15,-.483],[s*.208,-.49]],[.022,.028,.016,.001]);
  }
  feature(rose,[[-.19,-.49],[0,-.515],[.19,-.49]],[.001,.038,.001]);
  feature(crease,[[-.2,-.49],[-.09,-.488,.017],[0,-.492,.025],[.09,-.488,.017],[.2,-.49]],[.001,.009,.008,.009,.001]);
}

// Interpolate cross-sections along the spine. The belly and back have
// different curvatures, with a narrower neck and rounded lower pelvis.
function torso(group,skin,m){
  const f=.81+.22*m;
  const sections=[
    [.29,.025,.012,.01],[.21,.064,.125,.106],[.126,.117,.159,.134],
    [.04,.135,.205,.18],[-.082,.153,.235,.19],[-.22,.139,.257,.202],
    [-.33,.141,.231,.209],[-.422,.139,.186,.175],[-.505,.132,.116,.113],[-.54,.126,.002,.002]
  ];
  const curve=new T.CatmullRomCurve3(sections.map(([y,x,r])=>new T.Vector3(x,y,r*f)));
  const depth=new T.CatmullRomCurve3(sections.map(([y,, ,r])=>new T.Vector3(0,y,r*f)));
  const vertices=[],indices=[],sides=56,rows=64;
  for(let row=0;row<=rows;row++){
    const {x,y,z:r}=curve.getPoint(row/rows);
    const width=depth.getPoint(row/rows).z;
    for(let i=0;i<sides;i++){
      const theta=i*2*Math.PI/sides;
      vertices.push(x+r*Math.cos(theta),y,width*Math.sin(theta));
      if(row===rows)continue;
      const a=row*sides+i,b=row*sides+(i+1)%sides;
      indices.push(a,b,a+sides,b,b+sides,a+sides);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  group.add(new T.Mesh(geometry,skin));
}

function curledLeg(group,skin,m,s){
  const near=s===1,f=.79+.28*m;
  const kneeX=-.235-.055*m+(near?0:-.049);
  const kneeY=(near?-.142:-.06)+.033*m;
  const z=s*(.144+.024*m);
  const ankleX=kneeX+(near?.105:.018),ankleY=near?-.494:-.412;
  sweep(group,skin,[
    [.234,-.336,z*.38],[.143,-.377,z*.8],[.03,-.356,z*1.04],
    [kneeX*.58,-.235+(near?0:.05),z*1.15],[kneeX+.032,kneeY-.023,z*1.19],
    [kneeX,kneeY,z*1.16],[kneeX-.035,kneeY-.056,z*1.09],
    [kneeX-.02,kneeY-.153,z*.995],[ankleX-.04,ankleY+.056,z*.84],[ankleX,ankleY,z*.8],
  ],[.062,.135,.136,.116,.097,.093,.08,.088,.062,.047].map(r=>r*f));
  const foot=new T.Group();
  foot.position.set(ankleX-.045,ankleY-.026,z*.8);
  foot.rotation.set(.24*s,-s*.22,near?-.39:-.6);
  foot.scale.setScalar(f);
  group.add(foot);
  oval(foot,skin,[.011,0,0],[.121,.054,.059]);
  oval(foot,skin,[-.068,.007,0],[.066,.047,.069]);
  for(let j=0;j<5;j++){
    oval(foot,skin,[-.131+.006*j,.013,s*(j-2)*.024],[.034-.003*j,.024-.002*j,.018-.001*j],16);
  }
}

export function buildModel(week){
  const m=T.MathUtils.clamp((week-12)/30,0,1);
  const group=new T.Group();
  const surface=color=>new T.MeshStandardMaterial({color,roughness:.56});
  const skin=surface(new T.Color(0xd88478).lerp(new T.Color(0xf2ae91),m));
  const rose=surface(0xbb655c),crease=surface(0x64333b);
  sculptHead(group,skin,rose,crease,m);
  torso(group,skin,m);
  const fullness=.79+.26*m;
  for(const s of [-1,1]){
    curledLeg(group,skin,m,s);
    const z=s===1?.154:-.128;
    const handX=s===1?-.31:-.389,handY=s===1?.028+.034*m:.059;
    sweep(group,skin,[[.146,.037,z*.39],[.108,.027,z*.9],[.083,-.005,z*1.23],
      [.034,-.103,z*1.52],[-.02,-.144,z*1.61],[-.093,-.116,z*1.75],
      [handX+.073,handY-.081,z*1.91],[handX+.023,handY-.021,z*1.85]],
      [.046,.089,.085,.072,.066,.069,.047,.041].map(v=>v*fullness));
    oval(group,skin,[handX,handY,z*1.85],[.081,.059,.046]).rotation.z=-.68;
    for(let j=0;j<4;j++){
      const x=handX-.05+.024*j,y=handY+.01+.017*j;
      const length=[.043,.055,.059,.05][j];
      const tip=[x-.038,y+length,z*1.74];
      sweep(group,skin,[[x+.023,y-.011,z*1.85],[x-.012,y+.021,z*1.87],
        [x-.035,y+length-.009,z*1.81],tip],[.019,.017,.015,.013]);
      oval(group,skin,tip,[.015,.015,.015],16);
    }
    oval(group,skin,[handX+.02,handY+.047,z*1.83],[.022,.048,.021]).rotation.z=.67;
  }
  group.scale.setScalar(.78+.31*m);
  return group;
}

export function disposeModel(group){
  const materials=new Set();
  group.traverse(node=>{node.geometry?.dispose();if(node.material)materials.add(node.material);});
  materials.forEach(mat=>mat.dispose());
}
