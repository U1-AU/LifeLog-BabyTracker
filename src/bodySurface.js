import * as T from 'three';
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js';

// Build one skin over a curled skeleton. Grid coordinates cover the body only.
// Blend the roots of each limb into the trunk, keeping nearby folds distinct.
export function bodySurface(group,skin,m){
  const n=88,span=1.24,step=span/n,cy=-.16;
  const grid=new MarchingCubes(n,skin,false,false,52000);
  grid.isolation=0;
  grid.field.fill(-1);
  function volume(x,y,z,rx,ry=rx,rz=rx,blend=.012){
    const cx=x/step+n/2,oy=(y-cy)/step+n/2,cz=z/step+n/2;
    const scale=Math.min(rx,ry,rz);
    const bounds=r=>Math.ceil(r*(1+.048/scale)/step);
    const dx=bounds(rx),dy=bounds(ry),dz=bounds(rz);
    for(let k=Math.max(0,Math.floor(cz-dz));k<=Math.min(n-1,cz+dz);k++){
      const zz=((k-cz)*step/rz)**2;
      for(let j=Math.max(0,Math.floor(oy-dy));j<=Math.min(n-1,oy+dy);j++){
        const yz=zz+((j-oy)*step/ry)**2;
        const offset=(k*n+j)*n;
        for(let i=Math.max(0,Math.floor(cx-dx));i<=Math.min(n-1,cx+dx);i++){
          const d=(1-Math.sqrt(yz+((i-cx)*step/rx)**2))*scale;
          const old=grid.field[offset+i];
          const h=Math.max(0,blend-Math.abs(d-old));
          grid.field[offset+i]=Math.max(d,old)+h*h/(4*blend);
        }
      }
    }
  }
  function limb(points,radii,root){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const profile=new T.CatmullRomCurve3(radii.map((r,i)=>new T.Vector3(i,r,0)));
    for(let i=0;i<=44;i++){
      const t=curve.getUtoTmapping(i/44);
      const {x,y,z}=curve.getPoint(t);
      const r=profile.getPoint(t).y;
      volume(x,y,z,r,r,r,.008+root*Math.max(0,1-i/15));
    }
  }
  const f=.8+.23*m;
  volume(.045,.14,0,.146,.17,.13*f);
  volume(.131,-.036,0,.202*f,.237,.187*f,.084);
  volume(.127,-.218,0,.243*f,.263,.205*f,.09);
  volume(.133,-.361,0,.19*f,.175,.21*f,.064);
  for(const s of [-1,1]){
    const near=s>0,z=s*(.144+.023*m);
    const x=-.245-.046*m-(near?0:.048),y=(near?-.164:-.084)+.029*m;
    const ax=x+(near?.111:.018),ay=near?-.494:-.412;
    limb([[.16,-.375,z*.65],[.04,-.362,z],[x*.56,-.262+(near?0:.05),z*1.13],
      [x,y,z*1.16],[x-.032,y-.093,z*1.06],[ax-.064,ay+.092,z*.89],[ax,ay,z*.8]],
      [.123,.128,.111,.087,.078,.073,.047].map(r=>r*f),.038);
    limb([[ax+.02,ay-.026,z*.8],[ax-.051,ay-.018,z*.8],[ax-.116,ay+.013,z*.8]],
      [.054,.048,.05].map(r=>r*f),.016);
    volume(ax-.111,ay+.012,z*.8,.051*f,.045*f,.067*f);
    const {handX,handY,depth:d}=handPose(s,m);
    limb([[.125,.007,d*.65],[.076,-.019,d*1.24],[.031,-.111,d*1.57],
      [-.029,-.143,d*1.69],[-.126,-.102,d*1.85],[handX+.063,handY-.051,d*1.92],[handX,handY,d*1.85]],
      [.086,.085,.073,.064,.068,.041,.044].map(r=>r*f),.029);
    volume(handX,handY,d*1.85,.067,.053,.044,.016);
  }
  grid.update();
  const geo=new T.BufferGeometry();
  for(const attr of ['position','normal']){
    const data=grid.geometry.attributes[attr].array.slice(0,grid.count*3);
    geo.setAttribute(attr,new T.BufferAttribute(data,3));
  }
  grid.geometry.dispose();
  geo.scale(span/2,span/2,span/2);
  geo.translate(0,cy,0);
  geo.normalizeNormals();
  // Use nearby surface density to darken creases and contact under the chin.
  const colours=new Float32Array(grid.count*3);
  const p=new T.Vector3(),normal=new T.Vector3();
  for(let i=0;i<grid.count;i++){
    p.fromBufferAttribute(geo.attributes.position,i);
    normal.fromBufferAttribute(geo.attributes.normal,i);
    const chin=Math.max(0,1-Math.hypot(p.x+.112,p.y-.337,p.z)/.41);
    p.addScaledVector(normal,.066);
    const cell=v=>Math.max(0,Math.min(n-1,Math.round(v/step+n/2)));
    const sample=grid.field[(cell(p.z)*n+cell(p.y-cy))*n+cell(p.x)];
    const shade=Math.min(.53,chin*1.2+.29*T.MathUtils.smoothstep(sample,-.046,.028));
    colours[3*i]=1-shade*.68;
    colours[3*i+1]=1-shade;
    colours[3*i+2]=1-shade;
  }
  geo.setAttribute('color',new T.BufferAttribute(colours,3));
  const material=skin.clone();
  material.vertexColors=true;
  group.add(new T.Mesh(geo,material));
}

export function handPose(s,m){
  return s===1?{handX:-.285,handY:.018+.022*m,depth:.165}:{handX:-.381,handY:.048,depth:-.128};
}
