import * as THREE from 'three';

/**
 * Anti-Moire Band-Limited Procedural PBR Material Engine (v2.1)
 * Key anti-aliasing engineering:
 *  - Smooth sinusoidal tile flutes (zero 1px hard edges -> eliminates Nyquist harmonic moire!)
 *  - Physically calibrated real-world UV repeat scale + gentle normalStrength (<= 1.1)
 *  - Satin glazed clearcoat roughness (0.28) to prevent high-frequency specular sparkle aliasing
 *  - Maximum hardware anisotropic filtering (up to 16x) + trilinear mipmaps on every texture
 */

let _matCache = null;

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generate paired band-limited Albedo + NormalMap + RoughnessMap textures
 */
function buildPBRTextureSet(size, repeatX, repeatY, paintFn, normalStrength = 1.0, maxAniso = 16) {
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const colCtx = colCanvas.getContext('2d');

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  paintFn(colCtx, hCtx, rCtx, size);

  // Convert smooth heightfield into gentle tangent-space Normal Map via Sobel operator
  const hData = hCtx.getImageData(0, 0, size, size).data;
  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d');
  const nImg = nCtx.createImageData(size, size);
  const nd = nImg.data;

  const sampleH = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return hData[(wy * size + wx) * 4] / 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * normalStrength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * normalStrength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      nd[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      nd[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      nd[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      nd[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const setup = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(16, maxAniso);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: setup(colCanvas, true),
    normalMap: setup(nCanvas, false),
    roughnessMap: setup(rCanvas, false),
  };
}

function makeSimpleTex(w, h, drawFn, repX = 1, repY = 1, maxAniso = 16) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(16, maxAniso);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Paint smooth band-limited sinusoidal Chinese roof tiles (ZERO sharp step-edge aliasing!)
 */
function paintSmoothRoofTiles(c, h, r, s, baseRGB, hiRGB, darkRGB, baseRough = 195, flutes = 8) {
  const cImg = c.createImageData(s, s);
  const hImg = h.createImageData(s, s);
  const rImg = r.createImageData(s, s);
  const cd = cImg.data;
  const hd = hImg.data;
  const rd = rImg.data;

  for (let y = 0; y < s; y++) {
    // Gentle horizontal tile overlap wave (band-limited cosine, NOT hard 1px black bar!)
    const rowWave = 0.5 + 0.5 * Math.cos((y / s) * Math.PI * 2 * 6);
    const rowShade = 0.92 + 0.08 * rowWave;

    for (let x = 0; x < s; x++) {
      // Smooth sinusoidal cylindrical tile crest (zero high-frequency harmonics!)
      const phase = (x / s) * Math.PI * 2 * flutes;
      const flute = 0.5 + 0.5 * Math.sin(phase); // 0..1 smooth
      // Subtle low-frequency weathering variation
      const weather =
        0.5 +
        0.28 * Math.sin((x / s) * Math.PI * 2 + (y / s) * Math.PI * 2) +
        0.22 * Math.cos((x / s) * Math.PI * 4 - (y / s) * Math.PI * 2);

      const mixHi = flute * 0.65 + weather * 0.15;
      const mixDark = (1 - flute) * 0.55;

      const rr = (baseRGB[0] * (1 - mixHi * 0.45) + hiRGB[0] * (mixHi * 0.45)) * (1 - mixDark * 0.25) * rowShade;
      const gg = (baseRGB[1] * (1 - mixHi * 0.45) + hiRGB[1] * (mixHi * 0.45)) * (1 - mixDark * 0.25) * rowShade;
      const bb = (baseRGB[2] * (1 - mixHi * 0.45) + hiRGB[2] * (mixHi * 0.45)) * (1 - mixDark * 0.25) * rowShade;

      const idx = (y * s + x) * 4;
      cd[idx] = Math.max(0, Math.min(255, rr | 0));
      cd[idx + 1] = Math.max(0, Math.min(255, gg | 0));
      cd[idx + 2] = Math.max(0, Math.min(255, bb | 0));
      cd[idx + 3] = 255;

      const hv = Math.round(90 + flute * 115 + rowWave * 22);
      hd[idx] = hd[idx + 1] = hd[idx + 2] = hv;
      hd[idx + 3] = 255;

      const rv = Math.max(40, Math.min(250, Math.round(baseRough + (1 - flute) * 28 - weather * 18)));
      rd[idx] = rd[idx + 1] = rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }
  c.putImageData(cImg, 0, 0);
  h.putImageData(hImg, 0, 0);
  r.putImageData(rImg, 0, 0);
}

export function getPBRMaterials(maxAniso = 16) {
  if (_matCache) return _matCache;

  // 1. Anti-Moire Smooth Cylindrical Chinese Clay Roof Tiles (筒板瓦)
  const tilePBR = buildPBRTextureSet(
    512,
    2,
    2,
    (c, h, r, s) => paintSmoothRoofTiles(c, h, r, s, [68, 72, 78], [108, 113, 122], [38, 40, 45], 208, 8),
    0.82,
    maxAniso
  );

  // 2. Anti-Moire Satin Vitreous Glazed Ceramic Tiles (孔雀绿 / 帝王黄 / 孔雀蓝琉璃瓦)
  const glazedGreenPBR = buildPBRTextureSet(
    512,
    2,
    2,
    (c, h, r, s) => paintSmoothRoofTiles(c, h, r, s, [30, 114, 98], [62, 166, 145], [16, 62, 54], 88, 8),
    0.72,
    maxAniso
  );
  const glazedGoldPBR = buildPBRTextureSet(
    512,
    2,
    2,
    (c, h, r, s) => paintSmoothRoofTiles(c, h, r, s, [186, 128, 30], [238, 188, 76], [116, 76, 14], 84, 8),
    0.72,
    maxAniso
  );
  const glazedBluePBR = buildPBRTextureSet(
    512,
    2,
    2,
    (c, h, r, s) => paintSmoothRoofTiles(c, h, r, s, [28, 108, 134], [62, 162, 188], [15, 58, 76], 86, 8),
    0.72,
    maxAniso
  );

  // 3. Weathered Aged Shanxi Timber Lacquer (低频柔和古木漆纹，零摩尔纹)
  const makeTimberPBR = (baseR, baseG, baseB, contrast = 18) =>
    buildPBRTextureSet(
      256,
      1,
      1,
      (c, h, r, s) => {
        c.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
        c.fillRect(0, 0, s, s);
        h.fillStyle = '#808080';
        h.fillRect(0, 0, s, s);
        r.fillStyle = '#b8b8b8';
        r.fillRect(0, 0, s, s);

        for (let x = 0; x < s; x += 4) {
          const wave = Math.sin((x / s) * Math.PI * 10) * 0.5 + (hash2D(x * 0.2, 2.1) - 0.5);
          const v = wave * contrast;
          const dr = Math.max(0, Math.min(255, baseR + v)) | 0;
          const dg = Math.max(0, Math.min(255, baseG + v * 0.72)) | 0;
          const db = Math.max(0, Math.min(255, baseB + v * 0.62)) | 0;
          c.fillStyle = `rgb(${dr},${dg},${db})`;
          c.fillRect(x, 0, 4, s);

          const hv = Math.max(70, Math.min(185, 128 + v * 1.4)) | 0;
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.fillRect(x, 0, 4, s);
        }
        const aoGrad = c.createLinearGradient(0, 0, 0, s);
        aoGrad.addColorStop(0, 'rgba(18, 8, 5, 0.22)');
        aoGrad.addColorStop(0.2, 'rgba(18, 8, 5, 0)');
        aoGrad.addColorStop(0.8, 'rgba(18, 8, 5, 0)');
        aoGrad.addColorStop(1, 'rgba(18, 8, 5, 0.24)');
        c.fillStyle = aoGrad;
        c.fillRect(0, 0, s, s);
      },
      0.85,
      maxAniso
    );

  const timberRedPBR = makeTimberPBR(124, 43, 30, 18);
  const timberDougongPBR = makeTimberPBR(140, 62, 38, 20);
  const timberDarkPBR = makeTimberPBR(76, 46, 33, 14);

  // 4. Soft Anti-Aliased Shanxi Grey Brick Masonry (青砖台基 — 柔和浅浆缝，无斜向摩尔纹!)
  const brickPBR = buildPBRTextureSet(
    512,
    2.5,
    1.5,
    (c, h, r, s) => {
      c.fillStyle = '#6b6761';
      c.fillRect(0, 0, s, s);
      h.fillStyle = '#666666';
      h.fillRect(0, 0, s, s);
      r.fillStyle = '#dcdcdc';
      r.fillRect(0, 0, s, s);

      const rows = 10;
      const cols = 5;
      const bh = s / rows;
      const bw = s / cols;
      for (let row = 0; row < rows; row++) {
        const off = (row % 2) * (bw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const n = hash2D(col * 3.1 + row * 7.7, row * 1.9);
          const tone = 110 + Math.round(n * 22);
          // Soft inset padding (6px) avoids razor-sharp mortar aliasing!
          c.fillStyle = `rgb(${tone + 4}, ${tone + 1}, ${tone - 3})`;
          c.fillRect(col * bw + off + 3, row * bh + 3, bw - 6, bh - 6);

          const hv = 152 + Math.round(n * 30);
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.fillRect(col * bw + off + 3, row * bh + 3, bw - 6, bh - 6);
        }
      }
      // Subtle warm loess dust wash
      for (let k = 0; k < 120; k++) {
        const x = hash2D(k, 2.7) * s;
        const y = hash2D(k, 8.3) * s;
        c.fillStyle = 'rgba(205, 195, 178, 0.07)';
        c.beginPath();
        c.arc(x, y, 12 + hash2D(k, 5.1) * 28, 0, Math.PI * 2);
        c.fill();
      }
    },
    0.85,
    maxAniso
  );

  // 5. Anti-Moire Warm Loess & Large Limestone Courtyard Ground (大尺度柔和石板+黄土漫斑，彻底零摩尔纹!)
  const groundPBR = buildPBRTextureSet(
    512,
    9,
    9,
    (c, h, r, s) => {
      c.fillStyle = '#7c7468';
      c.fillRect(0, 0, s, s);
      h.fillStyle = '#787878';
      h.fillRect(0, 0, s, s);
      r.fillStyle = '#e0e0e0';
      r.fillRect(0, 0, s, s);

      // Large low-contrast stone courtyard slabs (only 4x4 per tile -> large 4m slabs, zero horizon moire!)
      const grid = 4;
      const cell = s / grid;
      for (let gy = 0; gy < grid; gy++) {
        const off = (gy % 2) * (cell * 0.5);
        for (let gx = -1; gx <= grid; gx++) {
          const n = hash2D(gx * 5.3, gy * 9.1);
          const base = 122 + Math.round(n * 16);
          c.fillStyle = `rgb(${base + 8}, ${base + 3}, ${base - 4})`;
          c.fillRect(gx * cell + off + 4, gy * cell + 4, cell - 8, cell - 8);

          const hv = 134 + Math.round(n * 24);
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.fillRect(gx * cell + off + 4, gy * cell + 4, cell - 8, cell - 8);
        }
      }
      // Broad organic dusty stone mottling to break up any geometric periodicity
      for (let k = 0; k < 90; k++) {
        const x = hash2D(k, 1.4) * s;
        const y = hash2D(k, 6.8) * s;
        const rad = 24 + hash2D(k, 3.2) * 52;
        c.fillStyle = k % 2 === 0 ? 'rgba(165, 152, 134, 0.09)' : 'rgba(72, 65, 56, 0.08)';
        c.beginPath();
        c.arc(x, y, rad, 0, Math.PI * 2);
        c.fill();
      }
    },
    0.55,
    maxAniso
  );

  // 6. Soft Stratified Sandstone Cliff PBR (浑源翠屏峰岩层 — 低频大层理，无高频噪纹)
  const cliffPBR = buildPBRTextureSet(
    512,
    1.8,
    2.2,
    (c, h, r, s) => {
      c.fillStyle = '#7b6a59';
      c.fillRect(0, 0, s, s);
      h.fillStyle = '#808080';
      h.fillRect(0, 0, s, s);
      r.fillStyle = '#e5e5e5';
      r.fillRect(0, 0, s, s);

      for (let y = 0; y < s; y += 20) {
        const n = hash2D(y * 0.2, 3.3);
        const v = 98 + Math.round(n * 34);
        const g = c.createLinearGradient(0, y, 0, y + 20);
        g.addColorStop(0, `rgb(${v + 20}, ${v + 8}, ${v - 6})`);
        g.addColorStop(0.85, `rgb(${v + 12}, ${v + 2}, ${v - 10})`);
        g.addColorStop(1, `rgb(${v - 14}, ${v - 18}, ${v - 22})`);
        c.fillStyle = g;
        c.fillRect(0, y, s, 20);

        const hv = 105 + Math.round(n * 90);
        h.fillStyle = `rgb(${hv},${hv},${hv})`;
        h.fillRect(0, y, s, 18);
      }
    },
    1.2,
    maxAniso
  );

  // 7. Carved Traditional Chinese Lattice Doors (隔扇门 / 菱花窗格)
  const latticeTex = makeSimpleTex(
    256,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#5a2117';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#8b3523';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.beginPath();
      ctx.moveTo(w / 2, 8);
      ctx.lineTo(w / 2, h - 8);
      ctx.stroke();

      const drawLeaf = (ox) => {
        const lw = w / 2 - 20;
        const topH = h * 0.54;
        ctx.fillStyle = '#dfd1b4';
        ctx.fillRect(ox, 20, lw, topH);
        ctx.strokeStyle = '#5e2318';
        ctx.lineWidth = 4;
        for (let gx = ox + 22; gx < ox + lw; gx += 24) {
          ctx.beginPath(); ctx.moveTo(gx, 20); ctx.lineTo(gx, 20 + topH); ctx.stroke();
        }
        for (let gy = 48; gy < 20 + topH; gy += 32) {
          ctx.beginPath(); ctx.moveTo(ox, gy); ctx.lineTo(ox + lw, gy); ctx.stroke();
        }
        ctx.fillStyle = '#6c281c';
        ctx.fillRect(ox, 20 + topH + 18, lw, h - topH - 56);
        ctx.strokeStyle = '#9c4b32';
        ctx.lineWidth = 3;
        ctx.strokeRect(ox + 8, 20 + topH + 26, lw - 16, h - topH - 72);
      };
      drawLeaf(14);
      drawLeaf(w / 2 + 6);
    },
    1,
    1,
    maxAniso
  );

  // 8. Gilded Suspended Sculpture Wall
  const goldSculptTex = makeSimpleTex(
    512,
    256,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#47210c');
      grad.addColorStop(0.5, '#8c5316');
      grad.addColorStop(1, '#3b1908');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 5; row++) {
        const y = 26 + row * 48;
        for (let col = 0; col < 10; col++) {
          const x = 24 + col * 50 + (row % 2) * 18;
          ctx.fillStyle = 'rgba(248, 204, 86, 0.9)';
          ctx.beginPath();
          ctx.arc(x, y, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#d48720';
          ctx.fillRect(x - 10, y + 10, 20, 18);
          ctx.fillStyle = '#2d9b89';
          ctx.fillRect(x - 14, y - 18, 28, 5);
        }
      }
    },
    2,
    1,
    maxAniso
  );

  // 9. Northern Qi Procession Mural & Celestial Star Dome
  const muralTex = makeSimpleTex(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#bda078';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#8b2e22';
      ctx.fillRect(0, 16, w, 14);
      ctx.fillRect(0, h - 22, w, 14);
      for (let i = 0; i < 9; i++) {
        const x = 28 + i * 54;
        ctx.fillStyle = i % 2 === 0 ? '#a43522' : '#2d5c66';
        ctx.beginPath();
        ctx.ellipse(x, 148, 14, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ebd3ab';
        ctx.beginPath();
        ctx.arc(x, 102, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d8a642';
        ctx.fillRect(x - 18, 74, 36, 6);
      }
    },
    1,
    1,
    maxAniso
  );

  const domeMuralTex = makeSimpleTex(
    512,
    512,
    (ctx, w, h) => {
      const rad = ctx.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, w / 2);
      rad.addColorStop(0, '#18253c');
      rad.addColorStop(0.55, '#263850');
      rad.addColorStop(1, '#7a593a');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(235, 200, 120, 0.58)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 108, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 186, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 72; i++) {
        const a = (i * 137.5 * Math.PI) / 180;
        const rr = 22 + ((i * 37) % 210);
        ctx.fillStyle = i % 5 === 0 ? '#f7d87c' : '#d8e7ff';
        ctx.beginPath();
        ctx.arc(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr, i % 5 === 0 ? 4.4 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#b8422b';
      ctx.lineWidth = 14;
      ctx.strokeRect(18, 18, w - 36, h - 36);
    },
    1,
    1,
    maxAniso
  );

  _matCache = {
    groundStone: new THREE.MeshStandardMaterial({
      map: groundPBR.map,
      normalMap: groundPBR.normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: groundPBR.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
    }),
    roofTile: new THREE.MeshStandardMaterial({
      map: tilePBR.map,
      normalMap: tilePBR.normalMap,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap: tilePBR.roughnessMap,
      roughness: 0.84,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }),
    roofGlazedGreen: new THREE.MeshPhysicalMaterial({
      map: glazedGreenPBR.map,
      normalMap: glazedGreenPBR.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.34,
      metalness: 0.1,
      clearcoat: 0.72,
      clearcoatRoughness: 0.28,
      side: THREE.DoubleSide,
    }),
    roofGlazedGold: new THREE.MeshPhysicalMaterial({
      map: glazedGoldPBR.map,
      normalMap: glazedGoldPBR.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.32,
      metalness: 0.16,
      clearcoat: 0.75,
      clearcoatRoughness: 0.26,
      side: THREE.DoubleSide,
    }),
    roofGlazedBlue: new THREE.MeshPhysicalMaterial({
      map: glazedBluePBR.map,
      normalMap: glazedBluePBR.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.32,
      metalness: 0.12,
      clearcoat: 0.75,
      clearcoatRoughness: 0.26,
      side: THREE.DoubleSide,
    }),
    ridgeStone: new THREE.MeshStandardMaterial({ color: 0x5c5a57, roughness: 0.78, metalness: 0.05 }),
    chiwenGold: new THREE.MeshPhysicalMaterial({
      color: 0xdca02a,
      roughness: 0.26,
      metalness: 0.32,
      clearcoat: 0.75,
      clearcoatRoughness: 0.22,
    }),
    chiwenTeal: new THREE.MeshPhysicalMaterial({
      color: 0x248b84,
      roughness: 0.24,
      metalness: 0.2,
      clearcoat: 0.8,
      clearcoatRoughness: 0.2,
    }),
    timberRed: new THREE.MeshStandardMaterial({
      map: timberRedPBR.map,
      normalMap: timberRedPBR.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: timberRedPBR.roughnessMap,
      roughness: 0.76,
      metalness: 0.04,
    }),
    timberDark: new THREE.MeshStandardMaterial({
      map: timberDarkPBR.map,
      normalMap: timberDarkPBR.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.84,
      metalness: 0.04,
    }),
    timberAged: new THREE.MeshStandardMaterial({
      map: timberDarkPBR.map,
      normalMap: timberDarkPBR.normalMap,
      color: 0x9b7960,
      roughness: 0.86,
    }),
    dougongPaint: new THREE.MeshStandardMaterial({
      map: timberDougongPBR.map,
      normalMap: timberDougongPBR.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: timberDougongPBR.roughnessMap,
      roughness: 0.72,
      metalness: 0.04,
    }),
    dougongGreen: new THREE.MeshStandardMaterial({ color: 0x2e6456, roughness: 0.68, metalness: 0.05 }),
    wallPlaster: new THREE.MeshStandardMaterial({ color: 0xd2c3a9, roughness: 0.93 }),
    wallRed: new THREE.MeshStandardMaterial({
      map: timberRedPBR.map,
      normalMap: timberRedPBR.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.84,
    }),
    wallRamEarth: new THREE.MeshStandardMaterial({
      color: 0xa48967,
      normalMap: cliffPBR.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.95,
    }),
    brickGrey: new THREE.MeshStandardMaterial({
      map: brickPBR.map,
      normalMap: brickPBR.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughnessMap: brickPBR.roughnessMap,
      roughness: 0.9,
      metalness: 0.02,
    }),
    stoneLight: new THREE.MeshStandardMaterial({ color: 0xc5bdb3, roughness: 0.84 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x76716a, roughness: 0.88 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xa29e98, roughness: 0.85, metalness: 0.02 }),
    cliffRock: new THREE.MeshStandardMaterial({
      map: cliffPBR.map,
      normalMap: cliffPBR.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: cliffPBR.roughnessMap,
      roughness: 0.95,
    }),
    doorLattice: new THREE.MeshStandardMaterial({ map: latticeTex, roughness: 0.72, metalness: 0.04 }),
    goldStatue: new THREE.MeshPhysicalMaterial({
      color: 0xe6b242,
      roughness: 0.28,
      metalness: 0.75,
      clearcoat: 0.35,
    }),
    goldWall: new THREE.MeshStandardMaterial({
      map: goldSculptTex,
      roughness: 0.38,
      metalness: 0.45,
      side: THREE.DoubleSide,
    }),
    muralWall: new THREE.MeshStandardMaterial({ map: muralTex, roughness: 0.75, side: THREE.DoubleSide }),
    domeMural: new THREE.MeshStandardMaterial({ map: domeMuralTex, roughness: 0.68, side: THREE.DoubleSide }),
    waterSpring: new THREE.MeshPhysicalMaterial({
      color: 0x1e5755,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.9,
    }),
    ironDark: new THREE.MeshStandardMaterial({ color: 0x353433, roughness: 0.38, metalness: 0.82 }),
    cypressFoliage: new THREE.MeshStandardMaterial({ color: 0x2c4732, roughness: 0.92 }),
    cypressFoliageLight: new THREE.MeshStandardMaterial({ color: 0x3b5c40, roughness: 0.88 }),
    scaffoldAmber: new THREE.MeshStandardMaterial({
      color: 0xe6952e,
      roughness: 0.5,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
    scaffoldWire: new THREE.MeshBasicMaterial({ color: 0xf5a638, wireframe: true }),
    closedCrimson: new THREE.MeshStandardMaterial({
      color: 0xc9352b,
      roughness: 0.5,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    noPhotoShield: new THREE.MeshStandardMaterial({
      color: 0xd9483b,
      roughness: 0.5,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
    lanternGlow: new THREE.MeshStandardMaterial({
      color: 0xffcc66,
      emissive: 0xff9422,
      emissiveIntensity: 1.65,
      roughness: 0.25,
    }),
  };

  return _matCache;
}
