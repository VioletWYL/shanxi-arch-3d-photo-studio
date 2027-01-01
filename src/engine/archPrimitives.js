import * as THREE from 'three';

/**
 * Shared procedural textures, materials, and authentic Chinese timber architecture geometry primitives.
 * Includes concave-sweeping hip/hip-and-gable/cruciform roofs, era-scaled dougong brackets,
 * carved dragon columns, Chiwen ridge finials, plaques, and scaffolding overlays.
 */

let _cache = null;

function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getArchMaterials() {
  if (_cache) return _cache;

  const tileTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3d3e42';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const grad = ctx.createLinearGradient(x, 0, x + 16, 0);
      grad.addColorStop(0, '#2a2b2e');
      grad.addColorStop(0.45, '#53555c');
      grad.addColorStop(1, '#26272a');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 15, h);
    }
    ctx.fillStyle = 'rgba(20,20,22,0.22)';
    for (let y = 0; y < h; y += 22) {
      ctx.fillRect(0, y, w, 2);
    }
  }, 6, 4);

  const glazedGreenTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1f5e52';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const grad = ctx.createLinearGradient(x, 0, x + 16, 0);
      grad.addColorStop(0, '#134038');
      grad.addColorStop(0.5, '#358d7a');
      grad.addColorStop(1, '#143c35');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 15, h);
    }
  }, 5, 3);

  const glazedGoldTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b98324';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const grad = ctx.createLinearGradient(x, 0, x + 16, 0);
      grad.addColorStop(0, '#805712');
      grad.addColorStop(0.5, '#e2b046');
      grad.addColorStop(1, '#7c5310');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 15, h);
    }
  }, 5, 3);

  const brickTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#75706a';
    ctx.fillRect(0, 0, w, h);
    const bh = 16;
    const bw = 36;
    for (let row = 0; row < h / bh; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col < w / bw + 1; col++) {
        const shade = 104 + ((row * 17 + col * 31) % 24);
        ctx.fillStyle = `rgb(${shade + 5},${shade},${shade - 5})`;
        ctx.fillRect(col * bw + offset + 1, row * bh + 1, bw - 2, bh - 2);
      }
    }
  }, 4, 2);

  const cliffTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#6f5c4a';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) {
      const v = 90 + ((y * 19) % 34);
      ctx.fillStyle = `rgb(${v + 18},${v + 4},${v - 12})`;
      ctx.fillRect(0, y, w, 10);
      ctx.fillStyle = 'rgba(35,24,18,0.35)';
      ctx.fillRect(0, y + 10, w, 2);
    }
  }, 3, 4);

  const goldSculptTex = makeCanvasTexture(512, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#5a2d12');
    grad.addColorStop(0.5, '#9e621c');
    grad.addColorStop(1, '#4c220c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Layered golden clouds, halos & pavilion silhouettes
    for (let row = 0; row < 5; row++) {
      const y = 26 + row * 48;
      for (let col = 0; col < 10; col++) {
        const x = 24 + col * 50 + (row % 2) * 18;
        ctx.fillStyle = 'rgba(246, 198, 78, 0.85)';
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d98c24';
        ctx.fillRect(x - 10, y + 10, 20, 18);
        ctx.fillStyle = '#36a291';
        ctx.fillRect(x - 14, y - 18, 28, 5);
      }
    }
  }, 2, 1);

  const muralTex = makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b99c74';
    ctx.fillRect(0, 0, w, h);
    // Northern Qi warm cinnabar & mineral-blue procession bands
    ctx.fillStyle = '#8b2e22';
    ctx.fillRect(0, 16, w, 14);
    ctx.fillRect(0, h - 22, w, 14);
    for (let i = 0; i < 9; i++) {
      const x = 28 + i * 54;
      // Figures & horses silhouettes
      ctx.fillStyle = i % 2 === 0 ? '#a43522' : '#2f5d66';
      ctx.beginPath();
      ctx.ellipse(x, 148, 14, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8cfa6';
      ctx.beginPath();
      ctx.arc(x, 102, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d5a340';
      ctx.fillRect(x - 18, 74, 36, 6);
    }
  }, 1, 1);

  const latticeTex = makeCanvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5c1f16';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#993d28';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#d8c8a8';
    ctx.fillRect(16, 18, w - 32, h * 0.52);
    ctx.strokeStyle = '#6d261a';
    ctx.lineWidth = 3;
    for (let x = 28; x < w - 16; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, 18 + h * 0.52); ctx.stroke();
    }
    for (let y = 34; y < 18 + h * 0.52; y += 22) {
      ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke();
    }
  }, 1, 1);

  const domeMuralTex = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rad = ctx.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, w / 2);
    rad.addColorStop(0, '#1e2c44');
    rad.addColorStop(0.55, '#2b3b52');
    rad.addColorStop(1, '#7a5a3a');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
    // Milky way band & painted golden constellations
    ctx.strokeStyle = 'rgba(232, 198, 122, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 110, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 185, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 64; i++) {
      const a = (i * 137.5 * Math.PI) / 180;
      const r = 24 + ((i * 37) % 210);
      ctx.fillStyle = i % 5 === 0 ? '#f6d57a' : '#d7e6ff';
      ctx.beginPath();
      ctx.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, i % 5 === 0 ? 4.2 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Red & teal Four Deities border motifs
    ctx.strokeStyle = '#b8422b';
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, w - 36, h - 36);
  }, 1, 1);

  _cache = {
    roofTile: new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide }),
    roofGlazedGreen: new THREE.MeshStandardMaterial({ map: glazedGreenTex, roughness: 0.35, metalness: 0.18, side: THREE.DoubleSide }),
    roofGlazedGold: new THREE.MeshStandardMaterial({ map: glazedGoldTex, roughness: 0.32, metalness: 0.25, side: THREE.DoubleSide }),
    roofGlazedBlue: new THREE.MeshStandardMaterial({ color: 0x1f7b8c, roughness: 0.28, metalness: 0.22, side: THREE.DoubleSide }),
    ridgeStone: new THREE.MeshStandardMaterial({ color: 0x6f6c68, roughness: 0.78 }),
    chiwenGold: new THREE.MeshStandardMaterial({ color: 0xe3a830, roughness: 0.3, metalness: 0.3 }),
    chiwenTeal: new THREE.MeshStandardMaterial({ color: 0x2c948d, roughness: 0.26, metalness: 0.28 }),
    timberRed: new THREE.MeshStandardMaterial({ color: 0x943020, roughness: 0.72 }),
    timberDark: new THREE.MeshStandardMaterial({ color: 0x683926, roughness: 0.78 }),
    timberAged: new THREE.MeshStandardMaterial({ color: 0x7b4c35, roughness: 0.8 }),
    dougongPaint: new THREE.MeshStandardMaterial({ color: 0xb65232, roughness: 0.68 }),
    dougongGreen: new THREE.MeshStandardMaterial({ color: 0x387868, roughness: 0.68 }),
    wallPlaster: new THREE.MeshStandardMaterial({ color: 0xd4c4a8, roughness: 0.88 }),
    wallRed: new THREE.MeshStandardMaterial({ color: 0x9a3827, roughness: 0.82 }),
    wallRamEarth: new THREE.MeshStandardMaterial({ color: 0xac906d, roughness: 0.92 }),
    brickGrey: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 }),
    stoneLight: new THREE.MeshStandardMaterial({ color: 0xc5bfb3, roughness: 0.84 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x7d7870, roughness: 0.86 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xa4a09a, roughness: 0.86 }),
    cliffRock: new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.94 }),
    doorLattice: new THREE.MeshStandardMaterial({ map: latticeTex, roughness: 0.72 }),
    goldStatue: new THREE.MeshStandardMaterial({ color: 0xe3ae3c, roughness: 0.32, metalness: 0.52 }),
    goldWall: new THREE.MeshStandardMaterial({ map: goldSculptTex, roughness: 0.4, metalness: 0.34, side: THREE.DoubleSide }),
    muralWall: new THREE.MeshStandardMaterial({ map: muralTex, roughness: 0.72, side: THREE.DoubleSide }),
    domeMural: new THREE.MeshStandardMaterial({ map: domeMuralTex, roughness: 0.7, side: THREE.DoubleSide }),
    waterSpring: new THREE.MeshStandardMaterial({ color: 0x286764, roughness: 0.15, metalness: 0.35, transparent: true, opacity: 0.9 }),
    ironDark: new THREE.MeshStandardMaterial({ color: 0x343331, roughness: 0.45, metalness: 0.75 }),
    cypressFoliage: new THREE.MeshStandardMaterial({ color: 0x33543a, roughness: 0.88 }),
    scaffoldAmber: new THREE.MeshStandardMaterial({
      color: 0xe6952e,
      roughness: 0.5,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    scaffoldWire: new THREE.MeshBasicMaterial({ color: 0xf5a638, wireframe: true }),
    closedCrimson: new THREE.MeshStandardMaterial({
      color: 0xc9352b,
      roughness: 0.5,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
    noPhotoShield: new THREE.MeshStandardMaterial({
      color: 0xd9483b,
      roughness: 0.5,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
    lanternGlow: new THREE.MeshStandardMaterial({
      color: 0xffc45c,
      emissive: 0xff9829,
      emissiveIntensity: 1.35,
      roughness: 0.3,
    }),
  };

  return _cache;
}

export function makePlaqueMesh(text, width = 3.2, height = 1.25, bg = '#171513', fg = '#e6b84c') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 200;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 200);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 176);
  ctx.fillStyle = fg;
  ctx.font = 'bold 104px "Songti SC", "STSong", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 106);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.2 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.16), mat);
  mesh.castShadow = true;
  return mesh;
}

export function enableShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return obj;
}

/**
 * Create a curved sweeping Chinese roof (hip = 庑殿顶, hipGable = 歇山顶)
 * Built with segmented concave slopes + upturned corner eaves + main ridge + Chiwen finials.
 */
export function createChineseRoof({
  width,
  depth,
  height,
  eaveOverhang = 2.0,
  style = 'hip', // 'hip' | 'hipGable'
  roofMat,
  ridgeMat,
  chiwenMat,
  chiwenScale = 1.0,
  ridgeTrimMat = null,
}) {
  const mats = getArchMaterials();
  const group = new THREE.Group();

  const totalW = width + eaveOverhang * 2;
  const totalD = depth + eaveOverhang * 2;
  const ridgeLen = style === 'hip' ? Math.max(width * 0.52, totalW - totalD * 0.85) : Math.max(width * 0.72, totalW - totalD * 0.46);

  // Build smooth curved 4-sided hip/hip-gable roof mesh using parametric rings from eave (t=0) to ridge (t=1)
  const rings = 8;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Ring profile points around perimeter: 4 edges subdivided for corner upturn (翼角起翘)
  const edgeSegs = 6;
  const ptsPerRing = edgeSegs * 4;

  for (let r = 0; r <= rings; r++) {
    const t = r / rings; // 0 = eave edge, 1 = ridge
    // Concave Chinese roof curve (举折): steeper near top, graceful swoop at eave
    const yBase = height * Math.pow(t, 1.38);
    const halfW = THREE.MathUtils.lerp(totalW / 2, ridgeLen / 2, t);
    const halfD = THREE.MathUtils.lerp(totalD / 2, 0.14, t);

    // Corner upturn strongest at t=0, fades quickly upward
    const cornerLiftMax = Math.min(0.95, eaveOverhang * 0.28) * Math.pow(1 - t, 2.2);

    const ringPts = [];
    // Front edge (+Z): left (-halfW) -> right (+halfW)
    for (let i = 0; i < edgeSegs; i++) {
      const u = i / edgeSegs;
      const x = THREE.MathUtils.lerp(-halfW, halfW, u);
      const cornerFactor = Math.pow(Math.abs(u * 2 - 1), 3.0);
      ringPts.push([x, yBase + cornerLiftMax * cornerFactor, halfD, u, t]);
    }
    // Right edge (+X): front (+halfD) -> back (-halfD)
    for (let i = 0; i < edgeSegs; i++) {
      const u = i / edgeSegs;
      const z = THREE.MathUtils.lerp(halfD, -halfD, u);
      const cornerFactor = Math.pow(Math.abs(u * 2 - 1), 3.0);
      ringPts.push([halfW, yBase + cornerLiftMax * cornerFactor, z, u, t]);
    }
    // Back edge (-Z): right (+halfW) -> left (-halfW)
    for (let i = 0; i < edgeSegs; i++) {
      const u = i / edgeSegs;
      const x = THREE.MathUtils.lerp(halfW, -halfW, u);
      const cornerFactor = Math.pow(Math.abs(u * 2 - 1), 3.0);
      ringPts.push([x, yBase + cornerLiftMax * cornerFactor, -halfD, u, t]);
    }
    // Left edge (-X): back (-halfD) -> front (+halfD)
    for (let i = 0; i < edgeSegs; i++) {
      const u = i / edgeSegs;
      const z = THREE.MathUtils.lerp(-halfD, halfD, u);
      const cornerFactor = Math.pow(Math.abs(u * 2 - 1), 3.0);
      ringPts.push([-halfW, yBase + cornerLiftMax * cornerFactor, z, u, t]);
    }

    for (const p of ringPts) {
      positions.push(p[0], p[1], p[2]);
      uvs.push(p[3] * 2, p[4]);
    }
  }

  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < ptsPerRing; s++) {
      const nextS = (s + 1) % ptsPerRing;
      const a = r * ptsPerRing + s;
      const b = r * ptsPerRing + nextS;
      const c = (r + 1) * ptsPerRing + nextS;
      const d = (r + 1) * ptsPerRing + s;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();

  const roofMesh = new THREE.Mesh(geom, roofMat || mats.roofTile);
  group.add(roofMesh);

  // Dark wood eave underside soffit (椽飞望板)
  const soffit = new THREE.Mesh(
    new THREE.BoxGeometry(totalW - 0.3, 0.24, totalD - 0.3),
    mats.timberDark
  );
  soffit.position.y = -0.1;
  group.add(soffit);

  // For hip-and-gable (歇山顶), add distinct vertical triangular gable panels (山花板) on left & right sides
  if (style === 'hipGable') {
    const gableW = totalD * 0.44;
    const gableH = height * 0.56;
    const shape = new THREE.Shape();
    shape.moveTo(-gableW / 2, 0);
    shape.lineTo(gableW / 2, 0);
    shape.lineTo(0, gableH);
    shape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false });
    gableGeo.center();
    const gableX = ridgeLen / 2;
    [-1, 1].forEach((dir) => {
      const gMesh = new THREE.Mesh(gableGeo, mats.timberRed);
      gMesh.rotation.y = Math.PI / 2;
      gMesh.position.set(dir * gableX, height - gableH * 0.48, 0);
      group.add(gMesh);
    });
  }

  // Main ridge (正脊)
  const rMat = ridgeTrimMat || ridgeMat || mats.ridgeStone;
  const ridge = new THREE.Mesh(
    new THREE.BoxGeometry(ridgeLen + 0.3, 0.55 * chiwenScale, 0.42),
    rMat
  );
  ridge.position.y = height + 0.24 * chiwenScale;
  group.add(ridge);

  // Sculpted Chiwen finials (鸱吻) at both ends of main ridge
  const cMat = chiwenMat || mats.chiwenGold;
  [-1, 1].forEach((dir) => {
    const cw = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.65 * chiwenScale, 1.05 * chiwenScale, 0.48 * chiwenScale), cMat);
    base.position.y = 0.5 * chiwenScale;
    const curl = new THREE.Mesh(new THREE.BoxGeometry(0.42 * chiwenScale, 0.72 * chiwenScale, 0.42 * chiwenScale), cMat);
    curl.position.set(-dir * 0.16 * chiwenScale, 1.18 * chiwenScale, 0);
    curl.rotation.z = dir * 0.28;
    cw.add(base, curl);
    cw.position.set(dir * (ridgeLen / 2 - 0.12), height + 0.25 * chiwenScale, 0);
    group.add(cw);
  });

  // 4 hip ridges (垂脊)
  const hipEndY = Math.min(0.95, eaveOverhang * 0.28) + 0.15;
  const corners = [
    [-totalW / 2, totalD / 2, -ridgeLen / 2],
    [totalW / 2, totalD / 2, ridgeLen / 2],
    [-totalW / 2, -totalD / 2, -ridgeLen / 2],
    [totalW / 2, -totalD / 2, ridgeLen / 2],
  ];
  for (const [cx, cz, rx] of corners) {
    const start = new THREE.Vector3(rx, height + 0.15, 0);
    const end = new THREE.Vector3(cx, hipEndY, cz);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const hipBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, len), rMat);
    hipBar.position.copy(start).addScaledVector(dir, 0.5);
    hipBar.lookAt(end);
    group.add(hipBar);
  }

  return enableShadows(group);
}

/**
 * Create a single detailed Dougong bracket cluster (斗栱)
 * Scale controls historical era proportion (e.g. 1.5 for Foguang/Zhenguo 7-puzuo vs 0.85 for Ming/Qing).
 */
export function createDougongCluster(scale = 1.0, hasAng = true) {
  const mats = getArchMaterials();
  const g = new THREE.Group();
  // Capital block (栌斗)
  const ludou = new THREE.Mesh(new THREE.BoxGeometry(0.56 * scale, 0.34 * scale, 0.56 * scale), mats.dougongPaint);
  ludou.position.y = 0.17 * scale;
  g.add(ludou);

  // Lower bracket arms (华栱 + 泥道栱)
  const arm1 = new THREE.Mesh(new THREE.BoxGeometry(1.15 * scale, 0.26 * scale, 0.34 * scale), mats.dougongPaint);
  arm1.position.y = 0.48 * scale;
  const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.34 * scale, 0.28 * scale, 1.35 * scale), mats.dougongPaint);
  arm2.position.y = 0.58 * scale;
  g.add(arm1, arm2);

  // Upper wider spread tier (令栱 + 撩檐枋)
  const top1 = new THREE.Mesh(new THREE.BoxGeometry(1.55 * scale, 0.30 * scale, 0.42 * scale), mats.timberDark);
  top1.position.y = 0.88 * scale;
  const top2 = new THREE.Mesh(new THREE.BoxGeometry(0.42 * scale, 0.28 * scale, 1.85 * scale), mats.dougongPaint);
  top2.position.y = 0.96 * scale;
  g.add(top1, top2);

  if (hasAng) {
    // Sloping downward lever arm (下昂) signature of Tang / Five Dynasties / Song
    const ang = new THREE.Mesh(new THREE.BoxGeometry(0.22 * scale, 0.22 * scale, 1.9 * scale), mats.timberRed);
    ang.position.set(0, 0.82 * scale, 0.32 * scale);
    ang.rotation.x = 0.28;
    g.add(ang);
  }
  return g;
}

/**
 * Create a carved dragon column (盘龙柱 for Jinci / Guandi Temple)
 */
export function createDragonColumn(height, radius, isStone = false) {
  const mats = getArchMaterials();
  const g = new THREE.Group();
  const colMat = isStone ? mats.stoneLight : mats.timberRed;
  const dragMat = isStone ? mats.stoneDark : mats.goldStatue;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius, height, 14), colMat);
  shaft.position.y = height / 2;
  g.add(shaft);

  // Continuous smooth helical sculpted dragon body wrapping column
  const pts = [];
  const steps = 34;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 3.8;
    const r = radius + 0.13 + Math.sin(t * Math.PI) * 0.04;
    const y = 0.55 + t * (height - 1.1);
    pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.13, 8, false);
  const dragonBody = new THREE.Mesh(tubeGeo, dragMat);
  g.add(dragonBody);

  // Sculpted protruding dragon head near upper-front of column
  const headPos = pts[Math.floor(steps * 0.72)];
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.44), dragMat);
  head.position.copy(headPos).add(new THREE.Vector3(0, 0.05, 0.18));
  g.add(head);

  return g;
}

/**
 * Create a stylized ancient Shanxi cypress tree (古柏)
 */
export function createCypressTree(height = 7.5) {
  const mats = getArchMaterials();
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, height * 0.48, 8), mats.timberAged);
  trunk.position.y = height * 0.24;
  g.add(trunk);

  const layers = 4;
  for (let i = 0; i < layers; i++) {
    const t = i / layers;
    const r = (1.9 - t * 1.1) * (height / 7.5);
    const cone = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mats.cypressFoliage);
    cone.position.y = height * (0.48 + t * 0.15);
    cone.scale.set(1.1, 0.72, 1.1);
    g.add(cone);
  }
  return enableShadows(g);
}

/**
 * Create a translucent 2027 conservation scaffolding / closure box with warning wireframe
 */
export function createScaffoldMarker(w, h, d, isClosed = false) {
  const mats = getArchMaterials();
  const g = new THREE.Group();
  const fill = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), isClosed ? mats.closedCrimson : mats.scaffoldAmber);
  const wire = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, d + 0.06), mats.scaffoldWire);
  g.add(fill, wire);
  return g;
}

/**
 * Build a complete configurable Chinese timber hall (podium + columns + walls + doors + era-accurate dougong + roof + optional interior altar)
 */
export function buildConfigurableHall({
  width = 16,
  depth = 10,
  colH = 4.5,
  roofH = 4.2,
  podiumH = 1.4,
  eave = 2.4,
  bays = 5,
  roofStyle = 'hipGable',
  doubleEave = false,
  dougongScale = 1.0,
  hasIntercolumnarDougong = true,
  hasAng = true,
  roofMat = null,
  chiwenMat = null,
  chiwenScale = 1.0,
  ridgeTrimMat = null,
  dragonFrontCols = false,
  dragonStone = false,
  plaqueText = '',
  interiorType = 'none', // 'none' | 'tangAltar' | 'goldXiaoxitian' | 'songStatues' | 'noPhotoMural'
  scaffoldBox = null,
  stairsWidth = 4.2,
  podiumExtendFront = 3.2,
}) {
  const mats = getArchMaterials();
  const group = new THREE.Group();

  // 1. Stone / Brick Podium (月台/高台)
  const podW = width + 3.6;
  const podD = depth + 2.4 + podiumExtendFront;
  const podium = new THREE.Mesh(new THREE.BoxGeometry(podW, podiumH, podD), mats.brickGrey);
  podium.position.set(0, podiumH / 2, podiumExtendFront / 2);
  group.add(podium);

  // Stone coping slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(podW + 0.35, 0.22, podD + 0.35), mats.stoneLight);
  slab.position.set(0, podiumH + 0.04, podiumExtendFront / 2);
  group.add(slab);

  // Front stone stairs (丹陛踏道)
  const stepCount = Math.max(4, Math.round(podiumH * 3.5));
  const stairDepth = podiumH * 1.45;
  for (let i = 0; i < stepCount; i++) {
    const sh = podiumH * (1 - i / stepCount);
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(stairsWidth, sh, stairDepth / stepCount + 0.08),
      mats.stoneLight
    );
    step.position.set(
      0,
      sh / 2,
      podiumExtendFront + depth / 2 + 1.2 + (i + 0.5) * (stairDepth / stepCount)
    );
    group.add(step);
  }

  const baseY = podiumH + 0.12;
  const colRadius = Math.max(0.22, colH * 0.058);

  // 2. Front & Back Perimeter Columns (with authentic bay spacing)
  const bayW = width / bays;
  const colPositionsX = [];
  for (let i = 0; i <= bays; i++) {
    colPositionsX.push(-width / 2 + i * bayW);
  }

  // Front eaves columns
  for (let i = 0; i < colPositionsX.length; i++) {
    const cx = colPositionsX[i];
    // Slight corner entasis / upward rise (生起)
    const rise = Math.pow(Math.abs(i - bays / 2) / (bays / 2), 2) * 0.18;
    const h = colH + rise;
    let col;
    if (dragonFrontCols && i > 0 && i < colPositionsX.length - 1) {
      col = createDragonColumn(h, colRadius * 1.1, dragonStone);
    } else {
      col = new THREE.Mesh(new THREE.CylinderGeometry(colRadius * 0.92, colRadius, h, 12), mats.timberRed);
      col.position.y = h / 2;
    }
    const wrapper = new THREE.Group();
    wrapper.add(col);
    wrapper.position.set(cx, baseY, depth / 2);
    group.add(wrapper);

    // Column stone base (柱础)
    const baseStone = new THREE.Mesh(new THREE.CylinderGeometry(colRadius * 1.35, colRadius * 1.55, 0.25, 10), mats.stoneLight);
    baseStone.position.set(cx, baseY + 0.12, depth / 2);
    group.add(baseStone);
  }

  // Back & side perimeter columns
  for (const cx of colPositionsX) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(colRadius * 0.92, colRadius, colH, 10), mats.timberRed);
    col.position.set(cx, baseY + colH / 2, -depth / 2);
    group.add(col);
  }
  const sideCols = Math.max(2, Math.round(depth / 4.2));
  for (let j = 1; j < sideCols; j++) {
    const cz = -depth / 2 + (j / sideCols) * depth;
    [-width / 2, width / 2].forEach((sx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(colRadius * 0.92, colRadius, colH, 10), mats.timberRed);
      col.position.set(sx, baseY + colH / 2, cz);
      group.add(col);
    });
  }

  // Horizontal architrave beam (阑额 / 普拍枋)
  const lintelF = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.42, 0.42), mats.timberRed);
  lintelF.position.set(0, baseY + colH - 0.15, depth / 2);
  const lintelB = lintelF.clone();
  lintelB.position.z = -depth / 2;
  group.add(lintelF, lintelB);

  // 3. Enclosure Walls (back + sides + recessed front wall with doors)
  const wallT = 0.45;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, colH, wallT), mats.wallPlaster);
  backWall.position.set(0, baseY + colH / 2, -depth / 2 + 0.12);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, colH, depth - 0.4), mats.wallPlaster);
  leftWall.position.set(-width / 2 + 0.12, baseY + colH / 2, 0);
  const rightWall = leftWall.clone();
  rightWall.position.x = width / 2 - 0.12;
  group.add(backWall, leftWall, rightWall);

  // Front lattice doors & side front panels (recessed slightly behind front corridor)
  const frontWallZ = depth / 2 - (dragonFrontCols ? 1.8 : 0.45);
  const frontGroup = new THREE.Group();
  frontGroup.userData.cutawayHide = interiorType !== 'none';
  for (let b = 0; b < bays; b++) {
    const bx = -width / 2 + (b + 0.5) * bayW;
    const isCenter = Math.abs(b - (bays - 1) / 2) <= (bays >= 7 ? 1.1 : 0.6);
    if (isCenter) {
      // Open doorway or lattice door
      if (interiorType === 'goldXiaoxitian') {
        // Leave central doorway open so camera looks directly into gilded suspended statues!
        const topHeader = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.3, colH * 0.28, 0.28), mats.timberRed);
        topHeader.position.set(bx, baseY + colH * 0.86, frontWallZ);
        frontGroup.add(topHeader);
      } else {
        const door = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.35, colH * 0.88, 0.22), mats.doorLattice);
        door.position.set(bx, baseY + colH * 0.44, frontWallZ);
        frontGroup.add(door);
      }
    } else {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.2, colH * 0.96, 0.36), mats.wallRed);
      panel.position.set(bx, baseY + colH * 0.48, frontWallZ);
      frontGroup.add(panel);
    }
  }
  group.add(frontGroup);

  // 4. Era-accurate Dougong Bracket Tier (斗栱层)
  const dgY = baseY + colH;
  const dgGroup = new THREE.Group();
  for (let i = 0; i < colPositionsX.length; i++) {
    const dgF = createDougongCluster(dougongScale, hasAng);
    dgF.position.set(colPositionsX[i], dgY, depth / 2);
    dgGroup.add(dgF);
    const dgB = createDougongCluster(dougongScale, hasAng);
    dgB.position.set(colPositionsX[i], dgY, -depth / 2);
    dgB.rotation.y = Math.PI;
    dgGroup.add(dgB);

    // Intercolumnar brackets (补间铺作) — omitted on 782 Nanchan Temple!
    if (hasIntercolumnarDougong && i < colPositionsX.length - 1) {
      const midX = (colPositionsX[i] + colPositionsX[i + 1]) / 2;
      const dgMidF = createDougongCluster(dougongScale * 0.94, hasAng);
      dgMidF.position.set(midX, dgY, depth / 2);
      dgGroup.add(dgMidF);
      const dgMidB = createDougongCluster(dougongScale * 0.94, hasAng);
      dgMidB.position.set(midX, dgY, -depth / 2);
      dgMidB.rotation.y = Math.PI;
      dgGroup.add(dgMidB);
    }
  }
  group.add(dgGroup);

  // 5. Roof System (Single-eave or Double-eave 重檐)
  const roofBaseY = dgY + 1.02 * dougongScale;
  const roofContainer = new THREE.Group();
  roofContainer.userData.cutawayHide = interiorType !== 'none';

  if (doubleEave) {
    // Lower veranda eave skirt (下檐)
    const lowerRoof = createChineseRoof({
      width: width + 0.5,
      depth: depth + 0.5,
      height: roofH * 0.36,
      eaveOverhang: eave,
      style: 'hip',
      roofMat: roofMat || mats.roofTile,
      ridgeTrimMat,
      chiwenMat,
      chiwenScale: 0.01, // no chiwen on lower skirt
    });
    lowerRoof.position.y = roofBaseY;
    roofContainer.add(lowerRoof);

    // Upper clerestory wall + upper brackets (上层平坐/柱廊)
    const upperW = width * 0.78;
    const upperD = depth * 0.72;
    const upperH = colH * 0.44;
    const upperBox = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, upperD), mats.timberRed);
    upperBox.position.y = roofBaseY + roofH * 0.25 + upperH / 2;
    roofContainer.add(upperBox);

    // Upper brackets
    for (let i = 0; i <= Math.max(3, bays - 2); i++) {
      const ux = -upperW / 2 + (i / Math.max(3, bays - 2)) * upperW;
      const udg = createDougongCluster(dougongScale * 0.85, hasAng);
      udg.position.set(ux, roofBaseY + roofH * 0.25 + upperH, upperD / 2);
      roofContainer.add(udg);
    }

    // Upper main roof (上檐)
    const upperRoof = createChineseRoof({
      width: upperW,
      depth: upperD,
      height: roofH * 0.68,
      eaveOverhang: eave * 0.82,
      style: roofStyle,
      roofMat: roofMat || mats.roofTile,
      ridgeTrimMat,
      chiwenMat,
      chiwenScale,
    });
    upperRoof.position.y = roofBaseY + roofH * 0.25 + upperH + 0.82 * dougongScale;
    roofContainer.add(upperRoof);
  } else {
    const mainRoof = createChineseRoof({
      width,
      depth,
      height: roofH,
      eaveOverhang: eave,
      style: roofStyle,
      roofMat: roofMat || mats.roofTile,
      ridgeTrimMat,
      chiwenMat,
      chiwenScale,
    });
    mainRoof.position.y = roofBaseY;
    roofContainer.add(mainRoof);
  }
  group.add(roofContainer);

  // Plaque (匾额)
  if (plaqueText) {
    const pw = Math.min(4.0, Math.max(2.4, plaqueText.length * 0.95));
    const plaque = makePlaqueMesh(plaqueText, pw, 1.15);
    plaque.position.set(0, baseY + colH - 0.55, depth / 2 + 0.35);
    group.add(plaque);
  }

  // 6. Optional Interior Heritage Content (revealed in cutaway or open doorway!)
  if (interiorType === 'tangAltar') {
    const altar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.58, 1.1, depth * 0.36), mats.stoneLight);
    altar.position.set(0, baseY + 0.55, -depth * 0.1);
    group.add(altar);
    // Seated Buddha & Bodhisattva triad
    const count = bays >= 7 ? 7 : 5;
    for (let i = 0; i < count; i++) {
      const sx = -width * 0.24 + (i / (count - 1)) * width * 0.48;
      const isMain = Math.abs(i - (count - 1) / 2) < 1.2;
      const sh = isMain ? 2.4 : 1.75;
      const stat = new THREE.Mesh(new THREE.ConeGeometry(0.48, sh, 10), mats.goldStatue);
      stat.position.set(sx, baseY + 1.1 + sh / 2, -depth * 0.1);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), mats.goldStatue);
      head.position.set(sx, baseY + 1.1 + sh + 0.12, -depth * 0.1);
      group.add(stat, head);
    }
    // Translucent no-photo zone banner
    const shield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.85, colH * 0.78, depth * 0.75), mats.noPhotoShield);
    shield.position.set(0, baseY + colH * 0.42, 0);
    group.add(shield);
  } else if (interiorType === 'goldXiaoxitian') {
    // Full-wall gilded suspended sculpture walls + 5 main seated Buddhas + upper floating pavilions!
    const backGold = new THREE.Mesh(new THREE.PlaneGeometry(width - 1.0, colH + 0.4), mats.goldWall);
    backGold.position.set(0, baseY + colH / 2, -depth / 2 + 0.5);
    const leftGold = new THREE.Mesh(new THREE.PlaneGeometry(depth - 1.0, colH + 0.4), mats.goldWall);
    leftGold.rotation.y = Math.PI / 2;
    leftGold.position.set(-width / 2 + 0.5, baseY + colH / 2, 0);
    const rightGold = new THREE.Mesh(new THREE.PlaneGeometry(depth - 1.0, colH + 0.4), mats.goldWall);
    rightGold.rotation.y = -Math.PI / 2;
    rightGold.position.set(width / 2 - 0.5, baseY + colH / 2, 0);
    group.add(backGold, leftGold, rightGold);

    // Warm interior golden bounce light so viewfinder inside doorway shines vividly!
    const innerLight = new THREE.PointLight(0xffcb66, 38, 18, 1.5);
    innerLight.position.set(0, baseY + colH * 0.75, 0.5);
    group.add(innerLight);

    // 5 main gilded seated Buddhas on lotus thrones
    for (let i = 0; i < 5; i++) {
      const bx = -5.6 + i * 2.8;
      const lotus = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.68, 1.0, 12), mats.goldStatue);
      lotus.position.set(bx, baseY + 0.5, -2.5);
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.2, 12), mats.goldStatue);
      body.position.set(bx, baseY + 2.1, -2.5);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 18), mats.goldStatue);
      halo.position.set(bx, baseY + 3.1, -2.75);
      group.add(lotus, body, halo);
    }

    // Floating multi-tier miniature heavenly pavilions (天宫楼阁悬塑) along upper walls
    for (let i = 0; i < 7; i++) {
      const px = -6.5 + i * 2.15;
      const miniPav = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 0.9), mats.goldStatue);
      miniPav.position.set(px, baseY + colH - 0.75, -depth / 2 + 1.15);
      const miniRoof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.55, 4), mats.roofGlazedGreen);
      miniRoof.rotation.y = Math.PI / 4;
      miniRoof.position.set(px, baseY + colH + 0.05, -depth / 2 + 1.15);
      group.add(miniPav, miniRoof);
    }
    // Side wall hanging pavilions
    [-1, 1].forEach((side) => {
      for (let j = 0; j < 4; j++) {
        const pz = -3.2 + j * 2.1;
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 1.35), mats.goldStatue);
        sp.position.set(side * (width / 2 - 1.1), baseY + colH - 0.85, pz);
        group.add(sp);
      }
    });
  } else if (interiorType === 'songStatues') {
    // 43 Song maidens + Mother Goddess around interior U-shape
    const mainThrone = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 2.2), mats.goldStatue);
    mainThrone.position.set(0, baseY + 1.4, -depth * 0.25);
    group.add(mainThrone);
    for (let i = 0; i < 16; i++) {
      const angle = (i / 15) * Math.PI - Math.PI / 2;
      const sx = Math.sin(angle) * (width * 0.34);
      const sz = -Math.cos(angle) * (depth * 0.24);
      const maiden = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.75, 8), mats.timberRed);
      maiden.position.set(sx, baseY + 0.88, sz);
      group.add(maiden);
    }
  } else if (interiorType === 'noPhotoMural') {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, colH * 0.82, depth * 0.82), mats.noPhotoShield);
    shield.position.set(0, baseY + colH * 0.42, 0);
    group.add(shield);
  }

  // 7. Optional 2027 Scaffolding Marker
  if (scaffoldBox) {
    const sc = createScaffoldMarker(scaffoldBox.w, scaffoldBox.h, scaffoldBox.d, !!scaffoldBox.closed);
    sc.position.set(scaffoldBox.x, baseY + scaffoldBox.y, scaffoldBox.z);
    group.add(sc);
  }

  return enableShadows(group);
}
