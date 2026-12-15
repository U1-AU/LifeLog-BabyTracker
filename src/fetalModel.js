import * as T from 'three';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const STAGE_RANGES = [
  [3, 4, 1],
  [5, 6, 2],
  [7, 9, 3],
  [10, 12, 4],
  [13, 16, 5],
  [17, 20, 6],
  [21, 25, 7],
  [26, 30, 8],
  [31, 35, 9],
  [36, 42, 10],
];

export function stageForWeek(week) {
  const w = clamp(Math.round(Number(week) || 24), 3, 42);
  for (const [minW, maxW, id] of STAGE_RANGES) {
    if (w >= minW && w <= maxW) return id;
  }
  return 7;
}

export function stageAssetPath(week) {
  return `/art/fetal/stage-${String(stageForWeek(week)).padStart(2, '0')}.jpg`;
}

export function scaleForWeek(week) {
  const w = clamp(Number(week) || 24, 3, 42);
  const t = (w - 3) / 39;
  // Grows smoothly across gestation (~0.85 at w24 -> ~0.97 at w32 -> 1.05 at w42)
  return 0.72 + 0.33 * Math.pow(t, 0.72);
}

function createRadialFeatherTexture(size = 128) {
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r = Math.hypot(dx, dy);
      const t = clamp((r - 0.64) / 0.33, 0, 1);
      const smooth = 1 - t * t * (3 - 2 * t);
      const val = Math.round(clamp(smooth, 0, 1) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
  tex.needsUpdate = true;
  tex.userData.owned = true;
  return tex;
}

export function buildModel(week, {texture = null, depthData = null, depthSize = 0} = {}) {
  const w = clamp(Math.round(Number(week) || 24), 3, 42);
  const group = new T.Group();
  group.name = 'fetal-stage-group';

  const seg = 72;
  const planeGeo = new T.PlaneGeometry(1.78, 1.78, seg, seg);
  const pos = planeGeo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ix = i % (seg + 1);
    const iy = Math.floor(i / (seg + 1));
    const u = ix / seg;
    const v = iy / seg;
    const nx = u * 2 - 1;
    const ny = -(v * 2 - 1);
    const rSq = nx * nx + ny * ny;
    const domeMask = rSq < 1 ? Math.pow(1 - rSq, 1.35) : 0;
    let relief = domeMask * 0.22;

    if (depthData && depthSize > 1) {
      const gx = clamp(Math.round(u * (depthSize - 1)), 0, depthSize - 1);
      const gy = clamp(Math.round(v * (depthSize - 1)), 0, depthSize - 1);
      const h = depthData[gy * depthSize + gx] || 0;
      relief = domeMask * (0.07 + h * 0.27);
    }
    pos.setZ(i, relief);
  }
  pos.needsUpdate = true;
  planeGeo.computeVertexNormals();

  const alphaMap = createRadialFeatherTexture(128);
  const reliefMat = new T.MeshStandardMaterial({
    color: texture ? 0xffffff : 0xf4c2b8,
    map: texture || null,
    alphaMap,
    transparent: true,
    roughness: 0.62,
    metalness: 0.02,
    emissive: new T.Color(0x2e1524),
    emissiveIntensity: texture ? 0.14 : 0.25,
    side: T.FrontSide,
  });

  const reliefMesh = new T.Mesh(planeGeo, reliefMat);
  reliefMesh.name = 'fetal-relief-stage';
  group.add(reliefMesh);

  // Background volumetric womb rings for 3D stereo parallax when dragging/rotating
  const ringSpecs = [
    {radius: 0.78, tube: 0.006, z: -0.22, opacity: 0.18, color: 0xf4c9eb},
    {radius: 0.96, tube: 0.005, z: -0.38, opacity: 0.11, color: 0xd9a7e4},
  ];
  for (const spec of ringSpecs) {
    const rGeo = new T.TorusGeometry(spec.radius, spec.tube, 10, 64);
    const rMat = new T.MeshBasicMaterial({
      color: spec.color,
      transparent: true,
      opacity: spec.opacity,
      depthWrite: false,
    });
    const ring = new T.Mesh(rGeo, rMat);
    ring.position.z = spec.z;
    group.add(ring);
  }

  // 36 floating 3D amniotic motes at varied depths
  const moteGeo = new T.SphereGeometry(0.014, 8, 8);
  const moteMatWarm = new T.MeshBasicMaterial({color: 0xffd9eb, transparent: true, opacity: 0.42, depthWrite: false});
  const moteMatCool = new T.MeshBasicMaterial({color: 0xd4b6f8, transparent: true, opacity: 0.30, depthWrite: false});
  const seed = w * 13 + 7;
  for (let i = 0; i < 36; i++) {
    const angle = ((i * 137.508 + seed * 19) % 360) * (Math.PI / 180);
    const dist = 0.28 + ((i * 29 + w * 7) % 62) / 100;
    const zPos = ((i * 17 + seed) % 80) / 100 - 0.42;
    const mote = new T.Mesh(moteGeo, i % 2 === 0 ? moteMatWarm : moteMatCool);
    mote.position.set(Math.cos(angle) * dist, Math.sin(angle) * dist * 0.92, zPos);
    mote.scale.setScalar(0.55 + (i % 5) * 0.22);
    group.add(mote);
  }

  group.scale.setScalar(scaleForWeek(w));
  return group;
}

export function disposeModel(group) {
  if (!group) return;
  const disposedGeos = new Set();
  const disposedMats = new Set();
  group.traverse(obj => {
    if (obj.geometry && !disposedGeos.has(obj.geometry)) {
      obj.geometry.dispose();
      disposedGeos.add(obj.geometry);
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (disposedMats.has(m)) continue;
        if (m.alphaMap?.userData?.owned) m.alphaMap.dispose();
        if (m.map?.userData?.owned) m.map.dispose();
        m.dispose();
        disposedMats.add(m);
      }
    }
  });
}
