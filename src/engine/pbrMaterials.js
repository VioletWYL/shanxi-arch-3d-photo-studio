import * as THREE from 'three';

/**
 * Procedural PBR Material Engine (Albedo + Sobel Normal Map + Roughness Map + Clearcoat)
 * Gives weathered Shanxi timber, ribbed cylindrical clay roof tiles, vitreous glazed ceramics,
 * mortared brickwork, courtyard flagstones, and hammered gold leaf realistic physical shading!
 */

let _matCache = null;

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generate paired Albedo + NormalMap + RoughnessMap textures from a procedural height & color painter
 */
function buildPBRTextureSet(size, repeatX, repeatY, paintFn, normalStrength = 2.6) {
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

  // Convert height canvas into crisp tangent-space Normal Map via Sobel gradient operator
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
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: setup(colCanvas, true),
    normalMap: setup(nCanvas, false),
    roughnessMap: setup(rCanvas, false),
  };
}

function makeSimpleTex(w, h, drawFn, repX = 1, repY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getPBRMaterials() {
  if (_matCache) return _matCache;

  // 1. Ribbed Cylindrical Chinese Clay Roof Tiles (筒板瓦 + 风化包浆 + 瓦缝阴影)
  const tilePBR = buildPBRTextureSet(
    512,
    8,
    5,
    (c, h, r, s) => {
      c.fillStyle = '#34363a';
      c.fillRect(0, 0, s, s);
      h.fillStyle = '#404040';
      h.fillRect(0, 0, s, s);
      r.fillStyle = '#c8c8c8';
      r.fillRect(0, 0, s, s);

      const ribs = 16;
      const rw = s / ribs;
      for (let i = 0; i < ribs; i++) {
        const x = i * rw;
        // Cylindrical tile crest (筒瓦)
        const cg = c.createLinearGradient(x, 0, x + rw, 0);
        cg.addColorStop(0, '#222428');
        cg.addColorStop(0.25, '#3b3e44');
        cg.addColorStop(0.5, '#595d65');
        cg.addColorStop(0.75, '#383a40');
        cg.addColorStop(1, '#1e2024');
        c.fillStyle = cg;
        c.fillRect(x, 0, rw, s);

        const hg = h.createLinearGradient(x, 0, x + rw, 0);
        hg.addColorStop(0, '#181818');
        hg.addColorStop(0.3, '#9a9a9a');
        hg.addColorStop(0.5, '#f2f2f2');
        hg.addColorStop(0.7, '#9a9a9a');
        hg.addColorStop(1, '#181818');
        h.fillStyle = hg;
        h.fillRect(x, 0, rw, s);
      }

      // Horizontal overlapping tile rows + subtle winter dust/weathering
      const rowH = 32;
      for (let y = 0; y < s; y += rowH) {
        c.fillStyle = 'rgba(15, 16, 18, 0.42)';
        c.fillRect(0, y, s, 4);
        c.fillStyle = 'rgba(170, 175, 184, 0.12)';
        c.fillRect(0, y + 4, s, 2);

        h.fillStyle = '#0c0c0c';
        h.fillRect(0, y, s, 3);
      }
      // Subtle weathered patina speckles
      for (let k = 0; k < 280; k++) {
        const px = hash2D(k, 1.3) * s;
        const py = hash2D(k, 7.1) * s;
        const rad = 4 + hash2D(k, 3.7) * 14;
        c.fillStyle = k % 3 === 0 ? 'rgba(130,124,112,0.08)' : 'rgba(20,22,25,0.10)';
        c.beginPath();
        c.arc(px, py, rad, 0, Math.PI * 2);
        c.fill();
        r.fillStyle = k % 2 === 0 ? 'rgba(235,235,235,0.22)' : 'rgba(140,140,140,0.22)';
        r.beginPath();
        r.arc(px, py, rad, 0, Math.PI * 2);
        r.fill();
      }
    },
    3.6
  );

  // 2. Vitreous Glazed Ceramic Tiles (孔雀绿 & 帝王黄琉璃瓦)
  const makeGlazedTilePBR = (darkHex, midHex, hiHex) =>
    buildPBRTextureSet(
      256,
      6,
      4,
      (c, h, r, s) => {
        const ribs = 12;
        const rw = s / ribs;
        for (let i = 0; i < ribs; i++) {
          const x = i * rw;
          const cg = c.createLinearGradient(x, 0, x + rw, 0);
          cg.addColorStop(0, darkHex);
          cg.addColorStop(0.5, hiHex);
          cg.addColorStop(0.8, midHex);
          cg.addColorStop(1, darkHex);
          c.fillStyle = cg;
          c.fillRect(x, 0, rw, s);

          const hg = h.createLinearGradient(x, 0, x + rw, 0);
          hg.addColorStop(0, '#141414');
          hg.addColorStop(0.5, '#f5f5f5');
          hg.addColorStop(1, '#141414');
          h.fillStyle = hg;
          h.fillRect(x, 0, rw, s);
        }
        r.fillStyle = '#383838'; // Glossy glazed porcelain
        r.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 26) {
          c.fillStyle = 'rgba(0,0,0,0.28)';
          c.fillRect(0, y, s, 3);
          h.fillStyle = '#080808';
          h.fillRect(0, y, s, 3);
        }
      },
      3.4
    );

  const glazedGreenPBR = makeGlazedTilePBR('#0e3d33', '#1c6d5c', '#38a68e');
  const glazedGoldPBR = makeGlazedTilePBR('#734a0a', '#ba7f18', '#f2bd48');
  const glazedBluePBR = makeGlazedTilePBR('#0d3b4d', '#1c6d85', '#3ca6be');

  // 3. Weathered Aged Shanxi Timber Lacquer (古建沧桑氧化朱红暗木漆 + 细腻木纹法线)
  const makeTimberPBR = (baseR, baseG, baseB, grainContrast = 24) =>
    buildPBRTextureSet(
      256,
      2,
      2,
      (c, h, r, s) => {
        c.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
        c.fillRect(0, 0, s, s);
        h.fillStyle = '#808080';
        h.fillRect(0, 0, s, s);
        r.fillStyle = '#b4b4b4';
        r.fillRect(0, 0, s, s);

        // Longitudinal antique wood fibers & subtle cracks
        for (let x = 0; x < s; x += 2) {
          const v = (hash2D(x * 0.35, 2.1) - 0.5) * grainContrast;
          const dr = Math.max(0, Math.min(255, baseR + v));
          const dg = Math.max(0, Math.min(255, baseG + v * 0.7));
          const db = Math.max(0, Math.min(255, baseB + v * 0.6));
          c.fillStyle = `rgb(${dr | 0},${dg | 0},${db | 0})`;
          c.fillRect(x, 0, 2, s);

          const hv = Math.max(0, Math.min(255, 128 + v * 2.4)) | 0;
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.fillRect(x, 0, 2, s);
        }
        // Subtle aged weather streaks & subtle crevice darkening at bottom/top
        const aoGrad = c.createLinearGradient(0, 0, 0, s);
        aoGrad.addColorStop(0, 'rgba(18, 8, 5, 0.25)');
        aoGrad.addColorStop(0.18, 'rgba(18, 8, 5, 0)');
        aoGrad.addColorStop(0.82, 'rgba(18, 8, 5, 0)');
        aoGrad.addColorStop(1, 'rgba(18, 8, 5, 0.28)');
        c.fillStyle = aoGrad;
        c.fillRect(0, 0, s, s);

        for (let k = 0; k < 45; k++) {
          const px = hash2D(k, 9.2) * s;
          const py = hash2D(k, 4.4) * s;
          c.fillStyle = 'rgba(210, 185, 150, 0.06)';
          c.fillRect(px, py, 3, 28 + hash2D(k, 5.5) * 40);
          r.fillStyle = 'rgba(245, 245, 245, 0.25)';
          r.fillRect(px, py, 4, 30);
        }
      },
      1.9
    );

  const timberRedPBR = makeTimberPBR(124, 43, 30, 26); // Authentic aged oxidized cinnabar lacquer!
  const timberDougongPBR = makeTimberPBR(138, 61, 38, 30); // Warm weathered Tang/Song bracket wood
  const timberDarkPBR = makeTimberPBR(78, 46, 33, 22); // Deep aged cypress rafters & beam shadows

  // 4. Shanxi Grey Brick Masonry PBR (青砖台基与城墙 + 深灰浆缝法线)
  const brickPBR = buildPBRTextureSet(
    512,
    5,
    3,
    (c, h, r, s) => {
      c.fillStyle = '#4c4945';
      c.fillRect(0, 0, s, s);
      h.fillStyle = '#202020';
      h.fillRect(0, 0, s, s);
      r.fillStyle = '#e0e0e0';
      r.fillRect(0, 0, s, s);

      const rows = 16;
      const cols = 8;
      const bh = s / rows;
      const bw = s / cols;
      for (let row = 0; row < rows; row++) {
        const off = (row % 2) * (bw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const n = hash2D(col * 3.1 + row * 7.7, row * 1.9);
          const tone = 92 + Math.round(n * 34);
          c.fillStyle = `rgb(${tone + 4}, ${tone + 1}, ${tone - 3})`;
          c.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);

          const hv = 175 + Math.round(n * 45);
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);

          const rv = 195 + Math.round(n * 45);
          r.fillStyle = `rgb(${rv},${rv},${rv})`;
          r.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
        }
      }
      // Subtle winter frost/loess dust at brick courses
      for (let k = 0; k < 180; k++) {
        const x = hash2D(k, 2.7) * s;
        const y = hash2D(k, 8.3) * s;
        c.fillStyle = 'rgba(205, 195, 178, 0.08)';
        c.beginPath();
        c.arc(x, y, 6 + hash2D(k, 5.1) * 18, 0, Math.PI * 2);
        c.fill();
      }
    },
    3.2
  );

  // 5. Flagged Stone Courtyard Ground PBR (古寺青石板庭院铺地 + 缝隙积尘)
  const groundPBR = buildPBRTextureSet(
    512,
    26,
    26,
    (c, h, r, s) => {
      c.fillStyle = '#3c3731';
      c.fillRect(0, 0, s, s);
      h.fillStyle = '#181818';
      h.fillRect(0, 0, s, s);
      r.fillStyle = '#dadada';
      r.fillRect(0, 0, s, s);

      const grid = 6;
      const cell = s / grid;
      for (let gy = 0; gy < grid; gy++) {
        const off = (gy % 2) * (cell * 0.5);
        for (let gx = -1; gx <= grid; gx++) {
          const n = hash2D(gx * 5.3, gy * 9.1);
          const base = 76 + Math.round(n * 24);
          c.fillStyle = `rgb(${base + 8}, ${base + 3}, ${base - 4})`;
          c.fillRect(gx * cell + off + 3, gy * cell + 3, cell - 6, cell - 6);

          const hv = 165 + Math.round(n * 45);
          h.fillStyle = `rgb(${hv},${hv},${hv})`;
          h.fillRect(gx * cell + off + 3, gy * cell + 3, cell - 6, cell - 6);

          const rv = 185 + Math.round(n * 50);
          r.fillStyle = `rgb(${rv},${rv},${rv})`;
          r.fillRect(gx * cell + off + 3, gy * cell + 3, cell - 6, cell - 6);
        }
      }
    },
    2.5
  );

  // 6. Stratified Sandstone Cliff PBR (浑源翠屏峰层状峭壁岩石)
  const cliffPBR = buildPBRTextureSet(
    512,
    3,
    4,
    (c, h, r, s) => {
      c.fillStyle = '#6c5a49';
      c.fillRect(0, 0, s, s);
      h.fillStyle = '#808080';
      h.fillRect(0, 0, s, s);
      r.fillStyle = '#e5e5e5';
      r.fillRect(0, 0, s, s);

      for (let y = 0; y < s; y += 8) {
        const n = hash2D(y * 0.4, 3.3);
        const v = 84 + Math.round(n * 48);
        c.fillStyle = `rgb(${v + 24}, ${v + 8}, ${v - 8})`;
        c.fillRect(0, y, s, 7);
        c.fillStyle = 'rgba(28, 20, 14, 0.45)';
        c.fillRect(0, y + 6, s, 2);

        const hv = 90 + Math.round(n * 140);
        h.fillStyle = `rgb(${hv},${hv},${hv})`;
        h.fillRect(0, y, s, 6);
        h.fillStyle = '#181818';
        h.fillRect(0, y + 6, s, 2);
      }
      // Vertical tectonic fractures
      for (let k = 0; k < 42; k++) {
        const x = hash2D(k, 6.2) * s;
        const y = hash2D(k, 1.9) * s;
        const len = 40 + hash2D(k, 8.8) * 140;
        c.fillStyle = 'rgba(30, 22, 16, 0.35)';
        c.fillRect(x, y, 3, len);
        h.fillStyle = '#101010';
        h.fillRect(x, y, 3, len);
      }
    },
    4.2
  );

  // 7. Carved Traditional Chinese Lattice Doors (隔扇门 / 菱花窗格)
  const latticeTex = makeSimpleTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#5a2117';
    ctx.fillRect(0, 0, w, h);
    // Double leaf door frame
    ctx.strokeStyle = '#8b3523';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.beginPath();
    ctx.moveTo(w / 2, 8);
    ctx.lineTo(w / 2, h - 8);
    ctx.stroke();

    // Upper translucent window panels (格心) with fine Tang/Song lattice
    const drawLeaf = (ox) => {
      const lw = w / 2 - 20;
      const topH = h * 0.54;
      ctx.fillStyle = '#dfd1b4';
      ctx.fillRect(ox, 20, lw, topH);
      ctx.strokeStyle = '#5e2318';
      ctx.lineWidth = 3;
      // Vertical & horizontal muntins + diamond grid
      for (let gx = ox + 16; gx < ox + lw; gx += 18) {
        ctx.beginPath(); ctx.moveTo(gx, 20); ctx.lineTo(gx, 20 + topH); ctx.stroke();
      }
      for (let gy = 40; gy < 20 + topH; gy += 24) {
        ctx.beginPath(); ctx.moveTo(ox, gy); ctx.lineTo(ox + lw, gy); ctx.stroke();
      }
      // Skirt relief panel (裙板)
      ctx.fillStyle = '#6c281c';
      ctx.fillRect(ox, 20 + topH + 18, lw, h - topH - 56);
      ctx.strokeStyle = '#9c4b32';
      ctx.lineWidth = 3;
      ctx.strokeRect(ox + 8, 20 + topH + 26, lw - 16, h - topH - 72);
    };
    drawLeaf(14);
    drawLeaf(w / 2 + 6);
  });

  // 8. Gilded Suspended Sculpture Wall (小西天 / 双林寺满堂悬塑)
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
    1
  );

  // 9. Northern Qi Procession Mural & Celestial Star Dome
  const muralTex = makeSimpleTex(512, 256, (ctx, w, h) => {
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
  });

  const domeMuralTex = makeSimpleTex(512, 512, (ctx, w, h) => {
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
  });

  _matCache = {
    groundStone: new THREE.MeshStandardMaterial({
      map: groundPBR.map,
      normalMap: groundPBR.normalMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: groundPBR.roughnessMap,
      roughness: 0.92,
      metalness: 0.03,
    }),
    roofTile: new THREE.MeshStandardMaterial({
      map: tilePBR.map,
      normalMap: tilePBR.normalMap,
      normalScale: new THREE.Vector2(1.5, 1.5),
      roughnessMap: tilePBR.roughnessMap,
      roughness: 0.78,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
    roofGlazedGreen: new THREE.MeshPhysicalMaterial({
      map: glazedGreenPBR.map,
      normalMap: glazedGreenPBR.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.24,
      metalness: 0.12,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
    }),
    roofGlazedGold: new THREE.MeshPhysicalMaterial({
      map: glazedGoldPBR.map,
      normalMap: glazedGoldPBR.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.22,
      metalness: 0.18,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
    }),
    roofGlazedBlue: new THREE.MeshPhysicalMaterial({
      map: glazedBluePBR.map,
      normalMap: glazedBluePBR.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.22,
      metalness: 0.14,
      clearcoat: 0.95,
      clearcoatRoughness: 0.12,
      side: THREE.DoubleSide,
    }),
    ridgeStone: new THREE.MeshStandardMaterial({ color: 0x5c5a57, roughness: 0.75, metalness: 0.06 }),
    chiwenGold: new THREE.MeshPhysicalMaterial({
      color: 0xdca02a,
      roughness: 0.22,
      metalness: 0.35,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    }),
    chiwenTeal: new THREE.MeshPhysicalMaterial({
      color: 0x248b84,
      roughness: 0.2,
      metalness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
    }),
    timberRed: new THREE.MeshStandardMaterial({
      map: timberRedPBR.map,
      normalMap: timberRedPBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: timberRedPBR.roughnessMap,
      roughness: 0.72,
      metalness: 0.04,
    }),
    timberDark: new THREE.MeshStandardMaterial({
      map: timberDarkPBR.map,
      normalMap: timberDarkPBR.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.82,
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
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: timberDougongPBR.roughnessMap,
      roughness: 0.68,
      metalness: 0.05,
    }),
    dougongGreen: new THREE.MeshStandardMaterial({ color: 0x2e6456, roughness: 0.65, metalness: 0.05 }),
    wallPlaster: new THREE.MeshStandardMaterial({
      color: 0xd0c1a8,
      normalMap: brickPBR.normalMap,
      normalScale: new THREE.Vector2(0.25, 0.25),
      roughness: 0.92,
    }),
    wallRed: new THREE.MeshStandardMaterial({
      map: timberRedPBR.map,
      normalMap: timberRedPBR.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.82,
    }),
    wallRamEarth: new THREE.MeshStandardMaterial({
      color: 0xa48967,
      normalMap: cliffPBR.normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.95,
    }),
    brickGrey: new THREE.MeshStandardMaterial({
      map: brickPBR.map,
      normalMap: brickPBR.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: brickPBR.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
    }),
    stoneLight: new THREE.MeshStandardMaterial({
      color: 0xc2bab0,
      normalMap: groundPBR.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.82,
    }),
    stoneDark: new THREE.MeshStandardMaterial({
      color: 0x736e67,
      normalMap: groundPBR.normalMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.86,
    }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xa29e98, roughness: 0.85, metalness: 0.02 }),
    cliffRock: new THREE.MeshStandardMaterial({
      map: cliffPBR.map,
      normalMap: cliffPBR.normalMap,
      normalScale: new THREE.Vector2(1.8, 1.8),
      roughnessMap: cliffPBR.roughnessMap,
      roughness: 0.95,
    }),
    doorLattice: new THREE.MeshStandardMaterial({ map: latticeTex, roughness: 0.68, metalness: 0.04 }),
    goldStatue: new THREE.MeshPhysicalMaterial({
      color: 0xe6b242,
      roughness: 0.26,
      metalness: 0.78,
      clearcoat: 0.4,
    }),
    goldWall: new THREE.MeshStandardMaterial({
      map: goldSculptTex,
      roughness: 0.34,
      metalness: 0.52,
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
