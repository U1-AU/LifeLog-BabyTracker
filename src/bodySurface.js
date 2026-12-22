import * as T from 'three';
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js';

// Sculpt a seamless baby torso, neck collar, shoulder sockets and rounded hips.
// Articulated head, arms, legs and umbilical cord attach cleanly around these sockets.
export function bodySurface(group,skin,m){
  const n=84,span=1.2,step=span/n,cy=-.16;
  const grid=new MarchingCubes(n,skin,false,false,48000);
  grid.isolation=0;
  grid.field.fill(-1);
  function volume(x,y,z,rx,ry=rx,rz=rx,blend=.015){
    const cx=x/step+n/2,oy=(y-cy)/step+n/2,cz=z/step+n/2;
    const scale=Math.min(rx,ry,rz);
    const bounds=r=>Math.ceil(r*(1+.052/scale)/step);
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
  const f=.82+.24*m;
  // Neck & upper chest cushion
  volume(-.04,.16,0,.122,.145,.118*f,.05);
  // Warm ribcage & upper trunk
  volume(.095,-.025,0,.205*f,.235,.195*f,.088);
  // Soft rounded baby tummy
  volume(.088,-.215,0,.245*f,.258,.212*f,.095);
  // Cozy rounded pelvis & hip base
  volume(.115,-.362,0,.198*f,.178,.215*f,.072);
  // Subtle curved lower back cushion & shoulder socket flares
  for(const s of [-1,1]){
    volume(.095,.01,s*(.145+.02*m),.105*f,.102*f,.096*f,.045);
    volume(.12,-.35,s*(.125+.018*m),.115*f,.108*f,.108*f,.048);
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

  // Soft subsurface-style blush in neck folds and baby creases
  const colours=new Float32Array(grid.count*3);
  const p=new T.Vector3(),normal=new T.Vector3();
  for(let i=0;i<grid.count;i++){
    p.fromBufferAttribute(geo.attributes.position,i);
    normal.fromBufferAttribute(geo.attributes.normal,i);
    const chin=Math.max(0,1-Math.hypot(p.x+.105,p.y-.315,p.z)/.39);
    p.addScaledVector(normal,.064);
    const cell=v=>Math.max(0,Math.min(n-1,Math.round(v/step+n/2)));
    const sample=grid.field[(cell(p.z)*n+cell(p.y-cy))*n+cell(p.x)];
    const shade=Math.min(.44,chin*.95+.24*T.MathUtils.smoothstep(sample,-.046,.028));
    colours[3*i]=1-shade*.52;
    colours[3*i+1]=1-shade*.88;
    colours[3*i+2]=1-shade*.84;
  }
  geo.setAttribute('color',new T.BufferAttribute(colours,3));
  const material=skin.clone();
  material.vertexColors=true;
  const torso=new T.Mesh(geo,material);
  torso.name='torsoMesh';
  group.add(torso);
  return torso;
}

export function handPose(s,m){
  return s===1?{handX:-.275,handY:.02+.022*m,depth:.162}:{handX:-.365,handY:.048,depth:-.128};
}
