import * as T from 'three';

// Original clay study. Shape parameters are artistic, never patient measurements.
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
  const n=points.length*6;
  const geometry=new T.TubeGeometry(path,n,1,14,false);
  const pos=geometry.attributes.position;
  const v=new T.Vector3();
  for(let i=0;i<=n;i++){
    const t=i/n*(radii.length-1),j=Math.min(radii.length-2,Math.floor(t));
    const radius=T.MathUtils.smoothstep(t-j,0,1)*(radii[j+1]-radii[j])+radii[j];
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
  head.position.set(-.125,.355,.012);
  head.rotation.set(.22,-.61,.13,'YXZ');
  head.scale.setScalar(.338-.045*maturity);
  parent.add(head);
  const skull=oval(head,skin,[0,0,0],[1,1,1],112);
  const pos=skull.geometry.attributes.position;
  function relief(x,y){
    const side=Math.abs(x);
    return .13*bell(x,y+.26,.55,.52)
      +.14*bell(side-.36,y+.29,.24,.21)
      -.055*bell(side-.32,y+.07,.24,.11)
      +.07*bell(side-.32,y-.07,.31,.105)
      +.085*bell(x,y+.13,.105,.23)
      +.16*bell(x,y+.265,.137,.088)
      +.064*bell(side-.119,y+.297,.068,.048)
      +.105*bell(x,y+.49,.31,.145)
      +.19*bell(x,y+.71,.28,.16);
  }
  const width=y=>.955-.19*Math.max(0,-y);
  const front=(x,y)=>Math.sqrt(Math.max(0,1-(x/width(y))**2-y*y))+relief(x,y);
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),x=pos.getX(i)*width(y),z=pos.getZ(i);
    pos.setXYZ(i,x,y,z>0?z+relief(x,y)*T.MathUtils.smoothstep(z,0,.35):z*1.05);
  }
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

export function buildModel(week){
  const m=T.MathUtils.clamp((week-12)/30,0,1);
  const group=new T.Group();
  const clay=color=>new T.MeshStandardMaterial({color,roughness:.68});
  const skin=clay(0xe7a48c),rose=clay(0xc67569),crease=clay(0x793d44);
  sculptHead(group,skin,rose,crease,m);
  const fullness=.78+.29*m;
  sweep(group,skin,[[.02,.32,0],[.13,.145,0],[.196,.02,0],[.218,-.16,0],[.19,-.33,0],[.118,-.45,0],[.08,-.535,0]],
    [.096,.127,.19*fullness,.225*fullness,.216*fullness,.163*fullness,.001]);
  for(const s of [-1,1]){
    const z=s*.154;
    const lift=s===1?0:.08;
    const knee=-.231-.065*m;
    sweep(group,skin,[[.235,-.307,z*.66],[.084,-.393,z],[-.096,-.302,z*1.16],[knee,-.15+lift,z],[knee-.055,-.217+lift,z],[knee-.023,-.362+lift,z],[knee+.077,-.54+lift,z*.71]],
      [.079,.138,.123,.095,.081,.087,.051].map(v=>v*fullness));
    const foot=oval(group,skin,[knee-.006,-.561+lift,z*.71],[.136,.059,.069]);
    foot.rotation.z=.16;
    for(let j=0;j<5;j++)oval(group,skin,[knee-.133+.007*j,-.569+lift,z*.71+s*(j-2)*.023],[.032-.002*j,.021-.001*j,.016],12);
    const handX=s===1?-.365:-.39,handY=s===1?.055:.043;
    sweep(group,skin,[[.18,.039,z*.55],[.102,.012,z*1.1],[.048,-.109,z*1.54],[-.032,-.163,z*1.64],[-.138,-.09,z*1.75],[handX+.025,handY-.021,z*1.85]],
      [.063,.081,.069,.064,.07,.042].map(v=>v*fullness));
    oval(group,skin,[handX,handY,z*1.85],[.081,.059,.046]).rotation.z=-.68;
    for(let j=0;j<4;j++){
      const x=handX-.05+.024*j,y=handY+.01+.017*j;
      const length=[.043,.055,.059,.05][j];
      const tip=[x-.038,y+length,z*1.70];
      sweep(group,skin,[[x+.023,y-.011,z*1.85],[x-.012,y+.021,z*1.87],
        [x-.035,y+length-.009,z*1.81],tip],[.019,.017,.015,.013]);
      oval(group,skin,tip,[.013,.013,.013],12);
    }
    oval(group,skin,[handX+.02,handY+.047,z*1.83],[.022,.048,.021]).rotation.z=.67;
  }
  group.scale.setScalar(.75+.32*m);
  return group;
}

export function disposeModel(group){
  const materials=new Set();
  group.traverse(node=>{node.geometry?.dispose();if(node.material)materials.add(node.material);});
  materials.forEach(mat=>mat.dispose());
}
