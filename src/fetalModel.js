import {bodySurface,handPose} from './bodySurface.js';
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
  head.position.set(-.112,.337,.043);
  head.rotation.set(.21+.075*maturity,-.55,.02,'YXZ');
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

export function buildModel(week){
  const m=T.MathUtils.clamp((week-12)/30,0,1);
  const group=new T.Group();
  const surface=color=>new T.MeshStandardMaterial({color,roughness:.56});
  const skin=surface(new T.Color(0xd88478).lerp(new T.Color(0xf2ae91),m));
  const rose=surface(0xbb655c),crease=surface(0x64333b);
  sculptHead(group,skin,rose,crease,m);
  bodySurface(group,skin,m);
  for(const s of [-1,1]){
    const {handX,handY,depth:z}=handPose(s,m);
    const ankleX=-.245-.046*m+(s>0?.111:-.03);
    const ankleY=s>0?-.494:-.412;
    for(let j=0;j<5;j++){
      oval(group,skin,[ankleX-.148+.005*j,ankleY+.028,s*((.144+.023*m)*.8+(j-2)*.023)],
        [.028-.002*j,.021-.001*j,.016-.0007*j],16);
    }
    for(let j=0;j<4;j++){
      const x=handX-.05+.024*j,y=handY+.004+.013*j;
      const length=[.043,.055,.059,.05][j];
      const tip=[x-.038,y+length,z*1.74];
      sweep(group,skin,[[x+.016,y-.023,z*1.85],[x-.012,y+.021,z*1.87],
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
