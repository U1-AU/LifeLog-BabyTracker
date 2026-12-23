import * as T from 'three';
import {MarchingCubes} from 'three/examples/jsm/objects/MarchingCubes.js';

// High-resolution anatomical baby torso with natural fetal spinal curve, clavicles,
// ribcage, soft navel dimple, plump waist creases and blended shoulder/hip sockets.
export function bodySurface(group,skin,m){
  const n=68,span=1.22,step=span/n,cy=-.16;
  const grid=new MarchingCubes(n,skin,false,false,32000);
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
  const f=.80+.26*m;
  // Soft neck collar roll tapering smoothly from base of skull
  volume(-.038,.172,0,.110,.128,.108*f,.046);
  // Clavicular upper chest & shoulder girdle
  volume(.042,.068,0,.162*f,.128,.182*f,.064);
  // Soft rounded baby ribcage
  volume(.095,-.038,0,.192*f,.212,.196*f,.084);
  // Plump newborn tummy curve (slightly fuller below ribs as fat matures)
  volume(.072,-.218,0,.228*f,.248,.208*f,.092);
  // Cozy rounded lumbar/pelvis & chubby baby buttocks
  volume(.118,-.364,0,.198*f,.182,.218*f,.076);
  volume(.175,-.315,0,.135*f,.165,.186*f,.058);
  // Natural dorsal shoulder blade & spine fullness
  volume(.155,-.065,0,.138*f,.205,.165*f,.064);
  // Blended shoulder & hip socket beds for seamless limb joints
  for(const s of [-1,1]){
    volume(.086,.016,s*(.144+.022*m),.098*f,.096*f,.094*f,.042);
    volume(.112,-.352,s*(.124+.018*m),.112*f,.106*f,.106*f,.046);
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
  geo.computeBoundingBox();

  // Apply gentle anatomical navel dimple, subtle clavicle depression and skin UVs
  const p=new T.Vector3(),normal=new T.Vector3(),sampleProbe=new T.Vector3();
  const posAttr=geo.attributes.position;
  const normAttr=geo.attributes.normal;
  const uvs=new Float32Array(grid.count*2);
  const colours=new Float32Array(grid.count*3);

  for(let i=0;i<grid.count;i++){
    p.fromBufferAttribute(posAttr,i);
    normal.fromBufferAttribute(normAttr,i);

    // Subtle umbilical navel recess at front tummy
    const navelDist=Math.hypot(p.x+.125,p.y+.245,p.z);
    if(navelDist<.052){
      const dip=Math.exp(-((navelDist/.028)**2))*.016;
      p.x+=dip;
      posAttr.setXYZ(i,p.x,p.y,p.z);
    }

    // Spherical/cylindrical UV coordinates for micro-skin bump mapping
    uvs[2*i]=Math.atan2(p.z,p.x)/(2*Math.PI)+.5;
    uvs[2*i+1]=p.y*1.2+.5;

    const chin=Math.max(0,1-Math.hypot(p.x+.095,p.y-.315,p.z)/.36);
    const bellyWarmth=Math.max(0,1-Math.hypot(p.x+.12,p.y+.21,p.z)/.34);
    sampleProbe.copy(p).addScaledVector(normal,.062);
    const cell=v=>Math.max(0,Math.min(n-1,Math.round(v/step+n/2)));
    const sample=grid.field[(cell(sampleProbe.z)*n+cell(sampleProbe.y-cy))*n+cell(sampleProbe.x)];
    const creaseShade=Math.min(.42,chin*.92+.24*T.MathUtils.smoothstep(sample,-.046,.028));
    const capillary=bellyWarmth*.11;

    colours[3*i]=Math.min(1,1-creaseShade*.42+capillary*.45);
    colours[3*i+1]=Math.max(.35,1-creaseShade*.80-capillary*.22);
    colours[3*i+2]=Math.max(.35,1-creaseShade*.76-capillary*.30);
  }
  geo.setAttribute('uv',new T.BufferAttribute(uvs,2));
  geo.setAttribute('color',new T.BufferAttribute(colours,3));
  geo.normalizeNormals();
  geo.computeVertexNormals();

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
