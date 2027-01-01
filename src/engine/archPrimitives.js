import * as THREE from 'three';
import { getPBRMaterials } from './pbrMaterials.js';

/**
 * High-Fidelity Procedural Chinese Timber Architecture Geometry Engine (v2.0)
 * Features:
 *  - PBR normal/roughness/clearcoat material pipeline via getPBRMaterials()
 *  - Authentic multi-piece carved Dougong (栌斗、华栱、令栱、散斗、批竹双下昂、撩檐枋)
 *  - Instanced exposed circular eave rafters (圆椽) & flying rafters (飞椽)
 *  - Concave sweeping roof (举折) + upturned wings (翼角起翘) + sculpted S-curve Chiwen (鸱吻) + hip roof beasts (垂脊走兽)
 *  - Drum stone column bases (覆盆柱础), terrace stone balustrades (石栏望柱), continuous helical dragon pillars
 *  - Organic multi-branch ancient Shanxi cypress trees (古柏)
 */

export function getArchMaterials() {
  return getPBRMaterials();
}

export function makePlaqueMesh(text, width = 3.2, height = 1.25, bg = '#151210', fg = '#ebc055') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 200;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 200);
  // Subtle antique wood border & inner carved gold frame
  ctx.strokeStyle = '#997126';
  ctx.lineWidth = 14;
  ctx.strokeRect(8, 8, 496, 184);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 20, 472, 160);
  ctx.fillStyle = fg;
  ctx.font = 'bold 104px "Songti SC", "STSong", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 106);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.35,
    metalness: 0.25,
    clearcoat: 0.55,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.18), mat);
  mesh.castShadow = true;
  return mesh;
}

export function enableShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh || child.isInstancedMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return obj;
}

/**
 * Create a sculpted S-curve Chinese Dragon-Tail Chiwen (鸱吻) via ExtrudeGeometry
 */
let _chiwenGeo = null;
function getChiwenGeometry() {
  if (_chiwenGeo) return _chiwenGeo;
  const s = new THREE.Shape();
  s.moveTo(-0.34, 0);
  s.lineTo(0.32, 0);
  s.bezierCurveTo(0.36, 0.42, 0.46, 0.85, 0.24, 1.38);
  // Curled dorsal tail crest & notched spine
  s.lineTo(0.38, 1.48);
  s.bezierCurveTo(0.18, 1.72, -0.18, 1.76, -0.32, 1.45);
  s.lineTo(-0.14, 1.24);
  s.bezierCurveTo(-0.32, 0.96, -0.44, 0.62, -0.26, 0.28);
  s.closePath();

  _chiwenGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  _chiwenGeo.translate(0, 0, -0.17);
  return _chiwenGeo;
}

/**
 * Create a curved sweeping Chinese roof (庑殿顶 / 歇山顶) — v2.1 Zero-Clipping Watertight Geometry:
 *  - Auto long-axis alignment (when depth > width, ridge ALWAYS runs along the longer side!)
 *  - True two-part watertight hipGable (歇山顶): lower 4-sided concave hip skirt + upper 2-slope
 *    constant-width gable roof + contour-matched recessed 山花板 & 博风板 (ZERO piercing!)
 *  - Curved TubeGeometry hip ridges (垂脊/戗脊) hugging the exact concave roof surface (ZERO hovering!)
 *  - Band-limited real-world UV scaling paired with smooth sinusoidal PBR textures (ZERO moire!)
 *  - Tucked soffit & instanced exposed circular rafters (圆椽) staying strictly beneath the roof shell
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
  const outerGroup = new THREE.Group();
  const group = new THREE.Group();

  // Auto-orient ridge along the longer horizontal dimension so narrow side halls never break!
  const swapAxes = depth > width + 0.05;
  const W = swapAxes ? depth : width;
  const D = swapAxes ? width : depth;
  if (swapAxes) {
    group.rotation.y = Math.PI / 2;
  }
  outerGroup.add(group);

  const totalW = W + eaveOverhang * 2;
  const totalD = D + eaveOverhang * 2;
  const cornerLiftMax = Math.min(1.05, eaveOverhang * 0.30);
  const yCurve = (t) => height * Math.pow(Math.max(0, Math.min(1, t)), 1.42);

  // Band-limited UV repeat scale so tile flutes maintain crisp physical width with zero moire
  const uScaleW = Math.min(3.0, Math.max(0.75, totalW / 9.2));
  const uScaleD = Math.min(2.2, Math.max(0.55, totalD / 9.2));
  const vScale = Math.min(1.15, Math.max(0.45, Math.hypot(totalD * 0.5, height) / 8.5));

  const rMat = ridgeTrimMat || ridgeMat || mats.ridgeStone;
  const cMat = chiwenMat || mats.chiwenGold;

  // Helper: build a smooth curved ridge tube hugging an exact array of Vector3 points
  const addCurvedRidge = (pts, radius = 0.135, addBeasts = false) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, radius, 6, false), rMat);
    group.add(tube);

    if (addBeasts && chiwenScale >= 0.5 && curve.getLength() > 3.2) {
      const beastCount = curve.getLength() > 5.0 ? 5 : 3;
      const bScale = Math.min(1.15, chiwenScale);
      for (let b = 0; b < beastCount; b++) {
        const bt = 0.68 + (b / Math.max(1, beastCount - 1)) * 0.25;
        const bp = curve.getPoint(bt);
        const beast = new THREE.Mesh(
          new THREE.ConeGeometry(0.105 * bScale, 0.30 * bScale, 6),
          cMat
        );
        beast.position.set(bp.x, bp.y + 0.18 * bScale, bp.z);
        group.add(beast);
      }
    }
  };

  let mainRidgeSpan = 0;

  if (style === 'hip') {
    // ==================== CASE A: 庑殿顶 (4-Slope Sweeping Hip Roof) ====================
    const ridgeLen = Math.max(W * 0.48, totalW - totalD * 0.84);
    mainRidgeSpan = ridgeLen;

    const rings = 10;
    const edgeSegs = 8;
    const ptsPerRing = edgeSegs * 4;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let r = 0; r <= rings; r++) {
      const t = r / rings;
      const yBase = yCurve(t);
      const halfW = THREE.MathUtils.lerp(totalW / 2, ridgeLen / 2, t);
      const halfD = THREE.MathUtils.lerp(totalD / 2, 0.14, t);
      const lift = cornerLiftMax * Math.pow(1 - t, 2.35);

      const ringPts = [];
      for (let i = 0; i < edgeSegs; i++) {
        const u = i / edgeSegs;
        const cf = Math.pow(Math.abs(u * 2 - 1), 3.1);
        ringPts.push([THREE.MathUtils.lerp(-halfW, halfW, u), yBase + lift * cf, halfD, u * uScaleW, t * vScale]);
      }
      for (let i = 0; i < edgeSegs; i++) {
        const u = i / edgeSegs;
        const cf = Math.pow(Math.abs(u * 2 - 1), 3.1);
        ringPts.push([halfW, yBase + lift * cf, THREE.MathUtils.lerp(halfD, -halfD, u), u * uScaleD, t * vScale]);
      }
      for (let i = 0; i < edgeSegs; i++) {
        const u = i / edgeSegs;
        const cf = Math.pow(Math.abs(u * 2 - 1), 3.1);
        ringPts.push([THREE.MathUtils.lerp(halfW, -halfW, u), yBase + lift * cf, -halfD, u * uScaleW, t * vScale]);
      }
      for (let i = 0; i < edgeSegs; i++) {
        const u = i / edgeSegs;
        const cf = Math.pow(Math.abs(u * 2 - 1), 3.1);
        ringPts.push([-halfW, yBase + lift * cf, THREE.MathUtils.lerp(-halfD, halfD, u), u * uScaleD, t * vScale]);
      }

      for (const p of ringPts) {
        positions.push(p[0], p[1], p[2]);
        uvs.push(p[3], p[4]);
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
    group.add(new THREE.Mesh(geom, roofMat || mats.roofTile));

    // Four curved hip ridges (垂脊) hugging the exact concave corner valleys!
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
      const pts = [];
      for (let k = 0; k <= 8; k++) {
        const t = 1 - k / 8; // top ridge -> wing corner
        const hw = THREE.MathUtils.lerp(totalW / 2, ridgeLen / 2, t);
        const hd = THREE.MathUtils.lerp(totalD / 2, 0.14, t);
        const lift = cornerLiftMax * Math.pow(1 - t, 2.35);
        pts.push(new THREE.Vector3(sx * hw, yCurve(t) + lift + 0.10, sz * hd));
      }
      addCurvedRidge(pts, 0.145, true);
    });
  } else {
    // ==================== CASE B: 歇山顶 (Watertight Two-Part Hip-and-Gable) ====================
    const splitT = 0.44;
    const splitY = yCurve(splitT);
    const gableHalfD = THREE.MathUtils.lerp(totalD / 2, 0.12, splitT);
    const minSideHipInset = Math.max(0.75, eaveOverhang * 0.58);
    const gableHalfW = Math.min(
      totalW / 2 - minSideHipInset,
      Math.max(W * 0.34, totalW / 2 - (totalD / 2 - gableHalfD) * 0.88)
    );
    // Authentic slight gable-eave projection (出际) sheltering the recessed 山花板
    const gableOverX = gableHalfW + Math.min(0.28, minSideHipInset * 0.32);
    mainRidgeSpan = gableOverX * 2;

    // 1) Lower 4-sided concave hip skirt (t = 0 .. splitT)
    const lowerRings = 5;
    const edgeSegs = 8;
    const ptsPerRing = edgeSegs * 4;
    const lPos = [];
    const lUvs = [];
    const lIdx = [];

    for (let r = 0; r <= lowerRings; r++) {
      const s = r / lowerRings;
      const t = s * splitT;
      const yBase = yCurve(t);
      const halfW = THREE.MathUtils.lerp(totalW / 2, gableHalfW, s);
      const halfD = THREE.MathUtils.lerp(totalD / 2, gableHalfD, s);
      // Corner lift smoothly vanishes at s=1 so the hip-to-gable junction is level & airtight
      const lift = cornerLiftMax * Math.pow(1 - s, 2.3);

      const ringPts = [];
      for (let i = 0; i < edgeSegs; i++) {
        const u = i / edgeSegs;
        const cf = Math.pow(Math.abs(u * 2 - 1), 3.1);
        ringPts.push([THREE.MathUtils.lerp(-halfW, halfW, u), yBase + lift * cf, halfD, u * uScaleW, t * vScale]);
      }
      for (let i = 0; i < edgeSegs; i++) {
        const u = i / edgeSegs;
        const cf = Math.pow(Math.abs(u * 2 - 1), 3.1);
        ringPts.push([halfW, yBase + lift * cf, THREE.MathUtils.lerp(halfD, -halfD, u), u * uScaleD, t * vScale]);
      }
      for (let i = 0; i < edgeSegs; i++) {
        const u = i / edgeSegs;
        const cf = Math.pow(Math.abs(u * 2 - 1), 3.1);
        ringPts.push([THREE.MathUtils.lerp(halfW, -halfW, u), yBase + lift * cf, -halfD, u * uScaleW, t * vScale]);
      }
      for (let i = 0; i < edgeSegs; i++) {
        const u = i / edgeSegs;
        const cf = Math.pow(Math.abs(u * 2 - 1), 3.1);
        ringPts.push([-halfW, yBase + lift * cf, THREE.MathUtils.lerp(-halfD, halfD, u), u * uScaleD, t * vScale]);
      }
      for (const p of ringPts) {
        lPos.push(p[0], p[1], p[2]);
        lUvs.push(p[3], p[4]);
      }
    }
    for (let r = 0; r < lowerRings; r++) {
      for (let seg = 0; seg < ptsPerRing; seg++) {
        const nextSeg = (seg + 1) % ptsPerRing;
        const a = r * ptsPerRing + seg;
        const b = r * ptsPerRing + nextSeg;
        const c = (r + 1) * ptsPerRing + nextSeg;
        const d = (r + 1) * ptsPerRing + seg;
        lIdx.push(a, b, c, a, c, d);
      }
    }
    const lowerGeo = new THREE.BufferGeometry();
    lowerGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
    lowerGeo.setAttribute('uv', new THREE.Float32BufferAttribute(lUvs, 2));
    lowerGeo.setIndex(lIdx);
    lowerGeo.computeVertexNormals();
    group.add(new THREE.Mesh(lowerGeo, roofMat || mats.roofTile));

    // 2) Upper 2-slope concave gable roof (constant X in [-gableOverX, +gableOverX], t = splitT .. 1)
    const upperRings = 6;
    const upperCols = 8;
    const uScaleUpper = Math.min(2.8, Math.max(0.65, (gableOverX * 2) / 9.2));

    [1, -1].forEach((zDir) => {
      const uPos = [];
      const uUvs = [];
      const uIdx = [];
      for (let r = 0; r <= upperRings; r++) {
        const s = r / upperRings;
        const t = splitT + s * (1 - splitT);
        const y = yCurve(t);
        const z = zDir * THREE.MathUtils.lerp(gableHalfD, 0.12, s);
        for (let c = 0; c <= upperCols; c++) {
          const u = c / upperCols;
          const x = THREE.MathUtils.lerp(-gableOverX, gableOverX, u);
          uPos.push(x, y, z);
          uUvs.push(u * uScaleUpper, t * vScale);
        }
      }
      const stride = upperCols + 1;
      for (let r = 0; r < upperRings; r++) {
        for (let c = 0; c < upperCols; c++) {
          const a = r * stride + c;
          const b = a + 1;
          const d = (r + 1) * stride + c;
          const e = d + 1;
          if (zDir > 0) {
            uIdx.push(a, b, e, a, e, d);
          } else {
            uIdx.push(a, e, b, a, d, e);
          }
        }
      }
      const upperGeo = new THREE.BufferGeometry();
      upperGeo.setAttribute('position', new THREE.Float32BufferAttribute(uPos, 3));
      upperGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uUvs, 2));
      upperGeo.setIndex(uIdx);
      upperGeo.computeVertexNormals();
      group.add(new THREE.Mesh(upperGeo, roofMat || mats.roofTile));
    });

    // 3) Contour-Matched Concave Mountain Flower Gable Walls (山花板) — recessed neatly under 出际!
    const gableShape = new THREE.Shape();
    // Start at bottom-right (+gableHalfD, splitY) and trace EXACT concave upper roof curve!
    gableShape.moveTo(gableHalfD - 0.04, splitY - 0.02);
    for (let r = 1; r <= upperRings; r++) {
      const s = r / upperRings;
      const t = splitT + s * (1 - splitT);
      const gz = THREE.MathUtils.lerp(gableHalfD - 0.04, 0, s);
      const gy = yCurve(t) - 0.06;
      gableShape.lineTo(gz, gy);
    }
    for (let r = upperRings - 1; r >= 0; r--) {
      const s = r / upperRings;
      const t = splitT + s * (1 - splitT);
      const gz = -THREE.MathUtils.lerp(gableHalfD - 0.04, 0, s);
      const gy = yCurve(t) - 0.06;
      gableShape.lineTo(gz, gy);
    }
    gableShape.closePath();

    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.22, bevelEnabled: false });
    gableGeo.translate(0, 0, -0.11);

    [-1, 1].forEach((dir) => {
      // Recessed warm lacquer/plaster 山花板 strictly inside gableHalfW (ZERO piercing!)
      const gMesh = new THREE.Mesh(gableGeo, mats.timberRed);
      gMesh.rotation.y = Math.PI / 2;
      gMesh.position.set(dir * (gableHalfW - 0.05), 0, 0);
      group.add(gMesh);

      // Horizontal gable base trim ridge (博脊) sealing the lower hip skirt to the vertical gable
      const boji = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, gableHalfD * 2 + 0.16), rMat);
      boji.position.set(dir * gableHalfW, splitY + 0.08, 0);
      group.add(boji);

      // Sculpted decorative pendant (悬鱼) beneath gable apex
      const xuanyu = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 4), cMat);
      xuanyu.rotation.x = Math.PI;
      xuanyu.position.set(dir * (gableOverX - 0.12), height - 0.34, 0);
      group.add(xuanyu);
    });

    // 4) Curved Upper Gable Slope Ridges (垂脊) + Lower Corner Hip Ridges (戗脊 + 走兽)
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
      // Upper concave gable slope ridge (博风/垂脊)
      const upperPts = [];
      for (let k = 0; k <= upperRings; k++) {
        const s = 1 - k / upperRings;
        const t = splitT + s * (1 - splitT);
        const z = sz * THREE.MathUtils.lerp(gableHalfD, 0.12, s);
        upperPts.push(new THREE.Vector3(sx * (gableOverX - 0.04), yCurve(t) + 0.09, z));
      }
      addCurvedRidge(upperPts, 0.115, false);

      // Lower concave corner hip ridge (戗脊) hugging the hip skirt out to the upturned wing corner!
      const lowerPts = [];
      for (let k = 0; k <= lowerRings; k++) {
        const s = 1 - k / lowerRings;
        const t = s * splitT;
        const hw = THREE.MathUtils.lerp(totalW / 2, gableHalfW, s);
        const hd = THREE.MathUtils.lerp(totalD / 2, gableHalfD, s);
        const lift = cornerLiftMax * Math.pow(1 - s, 2.3);
        lowerPts.push(new THREE.Vector3(sx * hw, yCurve(t) + lift + 0.10, sz * hd));
      }
      addCurvedRidge(lowerPts, 0.135, true);
    });
  }

  // ==================== 2. Tucked Eave Soffit + Exposed Circular Rafters (圆椽) ====================
  // Keep inner soffit strictly within the wall+mid-eave footprint so it NEVER pokes below upturned wings!
  const soffitW = Math.max(W, totalW - Math.max(1.2, eaveOverhang * 1.15));
  const soffitD = Math.max(D, totalD - Math.max(1.2, eaveOverhang * 1.15));
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(soffitW, 0.18, soffitD), mats.timberDark);
  soffit.position.y = -0.09;
  group.add(soffit);

  // Rhythmic exposed circular rafters (圆椽) tucked cleanly underneath the eave slope!
  if (W >= 7.5 && D >= 5.5 && eaveOverhang >= 1.2) {
    const spacing = 0.56;
    const margin = Math.min(1.4, eaveOverhang * 0.65);
    const countFB = Math.max(6, Math.floor((totalW - margin * 2) / spacing));
    const countLR = Math.max(4, Math.floor((totalD - margin * 2) / spacing));
    const totalRafters = (countFB + countLR) * 2;
    const rLen = Math.min(eaveOverhang * 0.92, 3.2);
    const rafterGeo = new THREE.CylinderGeometry(0.062, 0.062, rLen, 6);
    rafterGeo.rotateX(Math.PI / 2);

    const inst = new THREE.InstancedMesh(rafterGeo, mats.timberAged, totalRafters);
    const dummy = new THREE.Object3D();
    dummy.rotation.order = 'YXZ';
    let idx = 0;

    // Front (+Z) & Back (-Z) rafters sloping cleanly outward & downward beneath eave tiles
    for (let i = 0; i < countFB; i++) {
      const u = countFB > 1 ? i / (countFB - 1) : 0.5;
      const x = THREE.MathUtils.lerp(-totalW / 2 + margin, totalW / 2 - margin, u);
      const cf = Math.pow(Math.abs(u * 2 - 1), 3.1);
      const lift = cornerLiftMax * 0.52 * cf;

      dummy.position.set(x, -0.22 + lift, D / 2 + eaveOverhang * 0.36);
      dummy.rotation.set(0.15, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(idx++, dummy.matrix);

      dummy.position.set(x, -0.22 + lift, -D / 2 - eaveOverhang * 0.36);
      dummy.rotation.set(0.15, Math.PI, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(idx++, dummy.matrix);
    }

    // Left (-X) & Right (+X) rafters sloping cleanly outward & downward beneath eave tiles
    for (let i = 0; i < countLR; i++) {
      const u = countLR > 1 ? i / (countLR - 1) : 0.5;
      const z = THREE.MathUtils.lerp(-totalD / 2 + margin, totalD / 2 - margin, u);
      const cf = Math.pow(Math.abs(u * 2 - 1), 3.1);
      const lift = cornerLiftMax * 0.52 * cf;

      dummy.position.set(W / 2 + eaveOverhang * 0.36, -0.22 + lift, z);
      dummy.rotation.set(0.15, Math.PI / 2, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(idx++, dummy.matrix);

      dummy.position.set(-W / 2 - eaveOverhang * 0.36, -0.22 + lift, z);
      dummy.rotation.set(0.15, -Math.PI / 2, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(idx++, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  // ==================== 3. Stepped Main Ridge (正脊) + Sculpted S-Curve Chiwen (鸱吻) ====================
  const ridgeScale = Math.max(0.45, Math.min(1.4, chiwenScale));
  const ridge = new THREE.Mesh(
    new THREE.BoxGeometry(mainRidgeSpan + 0.18, 0.48 * ridgeScale, 0.36),
    rMat
  );
  ridge.position.y = height + 0.22 * ridgeScale;
  group.add(ridge);

  if (chiwenScale >= 0.2) {
    const cwGeo = getChiwenGeometry();
    [-1, 1].forEach((dir) => {
      const cw = new THREE.Mesh(cwGeo, cMat);
      cw.scale.set(dir * chiwenScale, chiwenScale, chiwenScale);
      cw.position.set(dir * (mainRidgeSpan / 2 - 0.12), height + 0.20 * ridgeScale, 0);
      group.add(cw);
    });
  }

  return enableShadows(outerGroup);
}

/**
 * High-Detail Multi-Piece Carved Chinese Dougong Bracket Cluster (精雕斗栱总成)
 * Includes: 皿板、梯形栌斗、泥道栱、双跳华栱、瓜子栱/慢栱、散斗群、批竹双下昂、撩檐枋与青绿彩画替木!
 * Designed to look crisp and architecturally authentic even at 135mm telephoto close-up!
 */
export function createDougongCluster(scale = 1.0, hasAng = true) {
  const mats = getArchMaterials();
  const g = new THREE.Group();
  const s = scale;

  // 1. Plinth plate (皿板) + Tapered Trapezoidal Main Capital Block (栌斗 with recessed waist)
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.68 * s, 0.07 * s, 0.68 * s), mats.timberDark);
  plate.position.y = 0.035 * s;
  const ludouLower = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * s, 0.28 * s, 0.22 * s, 4), mats.dougongPaint);
  ludouLower.rotation.y = Math.PI / 4;
  ludouLower.position.y = 0.18 * s;
  const ludouEar = new THREE.Mesh(new THREE.BoxGeometry(0.56 * s, 0.14 * s, 0.56 * s), mats.dougongPaint);
  ludouEar.position.y = 0.34 * s;
  g.add(plate, ludouLower, ludouEar);

  // Helper to place a carved bracket arm (栱) with miniature bearing blocks (散斗) at both tips!
  const addBracketArm = (len, h, thick, y, zOff, axis = 'x', mat = mats.dougongPaint) => {
    const bw = axis === 'x' ? len * s : thick * s;
    const bd = axis === 'x' ? thick * s : len * s;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(bw, h * s, bd), mat);
    arm.position.set(0, y * s, zOff * s);
    g.add(arm);

    // Small stepped sandou bearing blocks (散斗) perched atop ends of arm
    const tipDist = (len * 0.44) * s;
    [-1, 1].forEach((dir) => {
      const sd = new THREE.Mesh(new THREE.BoxGeometry(0.19 * s, 0.13 * s, 0.19 * s), mats.timberDark);
      sd.position.set(axis === 'x' ? dir * tipDist : 0, (y + h * 0.5 + 0.065) * s, zOff * s + (axis === 'z' ? dir * tipDist : 0));
      g.add(sd);
    });
  };

  // 2. First tier: Transverse Nidao-gong (泥道栱) + First projecting Hua-gong (一跳华栱)
  addBracketArm(1.18, 0.21, 0.22, 0.46, 0, 'x', mats.dougongPaint);
  addBracketArm(1.12, 0.22, 0.22, 0.48, 0.12, 'z', mats.timberRed);

  // 3. Second tier: Guazi-gong (瓜子栱) + Second deeper projecting Hua-gong (二跳华栱)
  addBracketArm(1.52, 0.21, 0.22, 0.72, 0.32, 'x', mats.dougongPaint);
  addBracketArm(1.58, 0.22, 0.22, 0.74, 0.28, 'z', mats.timberRed);

  // 4. Third tier: Wide Man-gong (慢栱) + Ling-gong (令栱) + Mineral-green painted Shuato / Timu accent!
  addBracketArm(1.88, 0.20, 0.22, 0.96, 0.54, 'x', mats.dougongGreen);
  const purlin = new THREE.Mesh(new THREE.BoxGeometry(2.05 * s, 0.22 * s, 0.34 * s), mats.timberDark);
  purlin.position.set(0, 1.14 * s, 0.62 * s);
  g.add(purlin);

  // 5. Iconic Tang / Five-Dynasties / Song Double Downward Lever Arms (批竹双下昂) with tapered sharp tips!
  if (hasAng) {
    [0, 1].forEach((tier) => {
      const angGroup = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.17 * s, 1.65 * s), mats.dougongPaint);
      // Chiseled sharp bamboo-beak tip (批竹昂尖)
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.125 * s, 0.42 * s, 4), mats.goldStatue);
      beak.rotation.x = Math.PI / 2;
      beak.rotation.z = Math.PI / 4;
      beak.position.set(0, -0.02 * s, 0.98 * s);
      angGroup.add(shaft, beak);
      angGroup.position.set(0, (0.76 + tier * 0.24) * s, (0.34 + tier * 0.22) * s);
      angGroup.rotation.x = 0.32;
      g.add(angGroup);
    });
  }

  return g;
}

/**
 * Create a continuous helical carved dragon column (盘龙柱 for Jinci / Guandi Temple)
 */
export function createDragonColumn(height, radius, isStone = false) {
  const mats = getArchMaterials();
  const g = new THREE.Group();
  const colMat = isStone ? mats.stoneLight : mats.timberRed;
  const dragMat = isStone ? mats.stoneDark : mats.goldStatue;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius, height, 16), colMat);
  shaft.position.y = height / 2;
  g.add(shaft);

  const pts = [];
  const steps = 38;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * Math.PI * 3.9;
    const r = radius + 0.13 + Math.sin(t * Math.PI) * 0.04;
    const y = 0.55 + t * (height - 1.1);
    pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 52, 0.125, 8, false);
  g.add(new THREE.Mesh(tubeGeo, dragMat));

  // Sculpted dragon head & horns near upper front
  const headPos = pts[Math.floor(steps * 0.72)];
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.46), dragMat);
  head.position.copy(headPos).add(new THREE.Vector3(0, 0.05, 0.18));
  g.add(head);

  return g;
}

/**
 * Organic Multi-Branch Ancient Shanxi Cypress Tree (古柏 — gnarled limbs + layered pine cloud pads)
 */
export function createCypressTree(height = 7.5) {
  const mats = getArchMaterials();
  const g = new THREE.Group();
  const sc = height / 7.5;

  // Curved gnarled trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.22 * sc, height * 0.22, 0.12 * sc),
    new THREE.Vector3(-0.18 * sc, height * 0.48, -0.08 * sc),
    new THREE.Vector3(0.1 * sc, height * 0.78, 0.06 * sc),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.28 * sc, 7, false), mats.timberAged));

  // 3 gnarled spreading limbs + layered flat pine cloud foliage clusters
  const branches = [
    { dx: 1.5, dy: 0.56, dz: 0.9, rad: 1.55 },
    { dx: -1.4, dy: 0.64, dz: -0.7, rad: 1.45 },
    { dx: 0.5, dy: 0.76, dz: -1.2, rad: 1.35 },
    { dx: -0.4, dy: 0.88, dz: 0.5, rad: 1.2 },
    { dx: 0.0, dy: 0.96, dz: 0.0, rad: 0.95 },
  ];

  branches.forEach((b, i) => {
    const pad = new THREE.Mesh(
      new THREE.DodecahedronGeometry(b.rad * sc, 1),
      i % 2 === 0 ? mats.cypressFoliage : mats.cypressFoliageLight
    );
    pad.position.set(b.dx * sc, height * b.dy, b.dz * sc);
    pad.scale.set(1.35, 0.44, 1.2);
    g.add(pad);
  });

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
 * Add carved stone balustrade railing with lotus newel posts (石栏杆/望柱) along front podium edge
 */
function addStoneBalustrade(group, podW, podiumH, frontZ, stairsWidth) {
  const mats = getArchMaterials();
  const halfSpan = podW / 2 - 0.35;
  const gap = stairsWidth / 2 + 0.45;
  const railY = podiumH + 0.62;

  [-1, 1].forEach((side) => {
    const segLen = halfSpan - gap;
    if (segLen < 1.2) return;
    const cx = side * (gap + segLen / 2);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.14, 0.18), mats.stoneLight);
    bar.position.set(cx, railY + 0.32, frontZ - 0.25);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.56, 0.12), mats.stoneLight);
    panel.position.set(cx, podiumH + 0.42, frontZ - 0.25);
    group.add(bar, panel);

    // Carved stone newel posts (望柱)
    const postCount = Math.max(2, Math.round(segLen / 2.4) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = side * (gap + (i / (postCount - 1)) * segLen);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.24), mats.stoneLight);
      post.position.set(px, podiumH + 0.56, frontZ - 0.25);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), mats.stoneLight);
      finial.position.set(px, podiumH + 1.14, frontZ - 0.25);
      group.add(post, finial);
    }
  });
}

/**
 * Build a complete high-fidelity configurable Chinese timber hall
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
  interiorType = 'none',
  scaffoldBox = null,
  stairsWidth = 4.2,
  podiumExtendFront = 3.2,
}) {
  const mats = getArchMaterials();
  const group = new THREE.Group();

  // 1. Sumeru-style Stone & Grey Brick Podium (须弥座月台)
  const podW = width + 3.8;
  const podD = depth + 2.6 + podiumExtendFront;
  const podium = new THREE.Mesh(new THREE.BoxGeometry(podW, podiumH, podD), mats.brickGrey);
  podium.position.set(0, podiumH / 2, podiumExtendFront / 2);
  group.add(podium);

  // Carved stone plinth & overhanging upper coping slab
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(podW + 0.55, 0.28, podD + 0.55), mats.stoneDark);
  plinth.position.set(0, 0.14, podiumExtendFront / 2);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(podW + 0.42, 0.24, podD + 0.42), mats.stoneLight);
  slab.position.set(0, podiumH + 0.05, podiumExtendFront / 2);
  group.add(plinth, slab);

  // Stone balustrade on grand elevated terraces (podiumH >= 1.5m)
  const podFrontZ = podiumExtendFront + depth / 2 + 1.3;
  if (podiumH >= 1.5 && podW >= 18) {
    addStoneBalustrade(group, podW, podiumH, podFrontZ, stairsWidth);
  }

  // Front stone stairs + sloped flanking cheek walls (丹陛踏道与垂带)
  const stepCount = Math.max(4, Math.round(podiumH * 3.8));
  const stairDepth = podiumH * 1.48;
  for (let i = 0; i < stepCount; i++) {
    const sh = podiumH * (1 - i / stepCount);
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(stairsWidth, sh, stairDepth / stepCount + 0.08),
      mats.stoneLight
    );
    step.position.set(0, sh / 2, podFrontZ + (i + 0.5) * (stairDepth / stepCount));
    group.add(step);
  }
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.42, podiumH * 0.65, stairDepth + 0.3), mats.stoneLight);
    cheek.position.set(side * (stairsWidth / 2 + 0.22), podiumH * 0.32, podFrontZ + stairDepth / 2);
    cheek.rotation.x = 0.28;
    group.add(cheek);
  });

  const baseY = podiumH + 0.14;
  const colRadius = Math.max(0.22, colH * 0.058);

  // 2. Front & Back Perimeter Columns with Drum Stone Bases (覆盆柱础)
  const bayW = width / bays;
  const colPositionsX = [];
  for (let i = 0; i <= bays; i++) {
    colPositionsX.push(-width / 2 + i * bayW);
  }

  for (let i = 0; i < colPositionsX.length; i++) {
    const cx = colPositionsX[i];
    const rise = Math.pow(Math.abs(i - bays / 2) / (bays / 2), 2) * 0.18;
    const h = colH + rise;
    let col;
    if (dragonFrontCols && i > 0 && i < colPositionsX.length - 1) {
      col = createDragonColumn(h, colRadius * 1.12, dragonStone);
    } else {
      col = new THREE.Mesh(new THREE.CylinderGeometry(colRadius * 0.91, colRadius, h, 14), mats.timberRed);
      col.position.y = h / 2;
    }
    const wrapper = new THREE.Group();
    wrapper.add(col);
    wrapper.position.set(cx, baseY, depth / 2);
    group.add(wrapper);

    // Carved two-part drum stone plinth (方座 + 覆盆圆础)
    const sqBase = new THREE.Mesh(new THREE.BoxGeometry(colRadius * 3.1, 0.18, colRadius * 3.1), mats.stoneLight);
    sqBase.position.set(cx, baseY + 0.09, depth / 2);
    const drumBase = new THREE.Mesh(new THREE.CylinderGeometry(colRadius * 1.15, colRadius * 1.48, 0.22, 14), mats.stoneLight);
    drumBase.position.set(cx, baseY + 0.28, depth / 2);
    group.add(sqBase, drumBase);
  }

  // Back & side perimeter columns
  for (const cx of colPositionsX) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(colRadius * 0.91, colRadius, colH, 12), mats.timberRed);
    col.position.set(cx, baseY + colH / 2, -depth / 2);
    group.add(col);
  }
  const sideCols = Math.max(2, Math.round(depth / 4.2));
  for (let j = 1; j < sideCols; j++) {
    const cz = -depth / 2 + (j / sideCols) * depth;
    [-width / 2, width / 2].forEach((sx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(colRadius * 0.91, colRadius, colH, 12), mats.timberRed);
      col.position.set(sx, baseY + colH / 2, cz);
      group.add(col);
    });
  }

  // Horizontal architrave beam (阑额 + 普拍枋 + mineral-green painted frieze strip!)
  const lintelF = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.44, 0.44), mats.timberRed);
  lintelF.position.set(0, baseY + colH - 0.18, depth / 2);
  const pupaiF = new THREE.Mesh(new THREE.BoxGeometry(width + 0.7, 0.14, 0.56), mats.dougongGreen);
  pupaiF.position.set(0, baseY + colH + 0.06, depth / 2);
  const lintelB = lintelF.clone();
  lintelB.position.z = -depth / 2;
  group.add(lintelF, pupaiF, lintelB);

  // 3. Enclosure Walls & Recessed Front Lattice Doors
  const wallT = 0.46;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, colH, wallT), mats.wallPlaster);
  backWall.position.set(0, baseY + colH / 2, -depth / 2 + 0.14);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, colH, depth - 0.4), mats.wallPlaster);
  leftWall.position.set(-width / 2 + 0.14, baseY + colH / 2, 0);
  const rightWall = leftWall.clone();
  rightWall.position.x = width / 2 - 0.14;
  group.add(backWall, leftWall, rightWall);

  const frontWallZ = depth / 2 - (dragonFrontCols ? 1.8 : 0.48);
  const frontGroup = new THREE.Group();
  frontGroup.userData.cutawayHide = interiorType !== 'none';
  for (let b = 0; b < bays; b++) {
    const bx = -width / 2 + (b + 0.5) * bayW;
    const isCenter = Math.abs(b - (bays - 1) / 2) <= (bays >= 7 ? 1.1 : 0.6);
    if (isCenter) {
      if (interiorType === 'goldXiaoxitian') {
        const topHeader = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.3, colH * 0.28, 0.28), mats.timberRed);
        topHeader.position.set(bx, baseY + colH * 0.86, frontWallZ);
        frontGroup.add(topHeader);
      } else {
        const door = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.35, colH * 0.88, 0.24), mats.doorLattice);
        door.position.set(bx, baseY + colH * 0.44, frontWallZ);
        frontGroup.add(door);
      }
    } else {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.22, colH * 0.96, 0.38), mats.wallRed);
      panel.position.set(bx, baseY + colH * 0.48, frontWallZ);
      frontGroup.add(panel);
    }
  }
  group.add(frontGroup);

  // 4. Multi-Piece Carved Dougong Bracket Tier (斗栱层 — Front, Back & Side Eaves!)
  const dgY = baseY + colH + 0.12;
  const dgGroup = new THREE.Group();
  for (let i = 0; i < colPositionsX.length; i++) {
    const dgF = createDougongCluster(dougongScale, hasAng);
    dgF.position.set(colPositionsX[i], dgY, depth / 2);
    dgGroup.add(dgF);
    const dgB = createDougongCluster(dougongScale, hasAng);
    dgB.position.set(colPositionsX[i], dgY, -depth / 2);
    dgB.rotation.y = Math.PI;
    dgGroup.add(dgB);

    if (hasIntercolumnarDougong && i < colPositionsX.length - 1) {
      const midX = (colPositionsX[i] + colPositionsX[i + 1]) / 2;
      const dgMidF = createDougongCluster(dougongScale * 0.93, hasAng);
      dgMidF.position.set(midX, dgY, depth / 2);
      dgGroup.add(dgMidF);
      const dgMidB = createDougongCluster(dougongScale * 0.93, hasAng);
      dgMidB.position.set(midX, dgY, -depth / 2);
      dgMidB.rotation.y = Math.PI;
      dgGroup.add(dgMidB);
    }
  }
  // Side eaves dougong brackets so 3/4 diagonal views are equally rich!
  for (let j = 1; j < sideCols; j++) {
    const cz = -depth / 2 + (j / sideCols) * depth;
    const dgR = createDougongCluster(dougongScale * 0.95, hasAng);
    dgR.position.set(width / 2, dgY, cz);
    dgR.rotation.y = Math.PI / 2;
    const dgL = createDougongCluster(dougongScale * 0.95, hasAng);
    dgL.position.set(-width / 2, dgY, cz);
    dgL.rotation.y = -Math.PI / 2;
    dgGroup.add(dgR, dgL);
  }
  group.add(dgGroup);

  // 5. Roof System
  const roofBaseY = dgY + 1.18 * dougongScale;
  const roofContainer = new THREE.Group();
  roofContainer.userData.cutawayHide = interiorType !== 'none';

  if (doubleEave) {
    const lowerRoof = createChineseRoof({
      width: width + 0.5,
      depth: depth + 0.5,
      height: roofH * 0.36,
      eaveOverhang: eave,
      style: 'hip',
      roofMat: roofMat || mats.roofTile,
      ridgeTrimMat,
      chiwenMat,
      chiwenScale: 0.01,
    });
    lowerRoof.position.y = roofBaseY;
    roofContainer.add(lowerRoof);

    const upperW = width * 0.78;
    const upperD = depth * 0.72;
    const upperH = colH * 0.44;
    const upperBox = new THREE.Mesh(new THREE.BoxGeometry(upperW, upperH, upperD), mats.timberRed);
    upperBox.position.y = roofBaseY + roofH * 0.25 + upperH / 2;
    roofContainer.add(upperBox);

    for (let i = 0; i <= Math.max(3, bays - 2); i++) {
      const ux = -upperW / 2 + (i / Math.max(3, bays - 2)) * upperW;
      const udg = createDougongCluster(dougongScale * 0.85, hasAng);
      udg.position.set(ux, roofBaseY + roofH * 0.25 + upperH, upperD / 2);
      roofContainer.add(udg);
    }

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
    upperRoof.position.y = roofBaseY + roofH * 0.25 + upperH + 0.96 * dougongScale;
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
    plaque.position.set(0, baseY + colH - 0.52, depth / 2 + 0.42);
    group.add(plaque);
  }

  // Helper: Multi-part sculpted gilded seated Buddha with stepped lotus throne & pointed mandorla halo
  const buildSeatedBuddha = (scale = 1.0) => {
    const b = new THREE.Group();
    const s = scale;

    // 2-tier lotus pedestal (束腰须弥莲座)
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.66 * s, 0.76 * s, 0.34 * s, 14), mats.stoneDark);
    plinth.position.y = 0.17 * s;
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.46 * s, 0.56 * s, 0.28 * s, 14), mats.goldStatue);
    waist.position.y = 0.48 * s;
    const lotusPetal = new THREE.Mesh(new THREE.CylinderGeometry(0.82 * s, 0.52 * s, 0.36 * s, 16), mats.goldStatue);
    lotusPetal.position.y = 0.80 * s;

    // Crossed meditation legs (结跏趺坐)
    const legs = new THREE.Mesh(new THREE.SphereGeometry(0.68 * s, 14, 10), mats.goldStatue);
    legs.scale.set(1.12, 0.42, 0.82);
    legs.position.set(0, 1.12 * s, 0.06 * s);

    // Tapered draped torso & rounded shoulders
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * s, 0.46 * s, 0.92 * s, 14), mats.goldStatue);
    torso.position.y = 1.66 * s;
    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.44 * s, 12, 10), mats.goldStatue);
    shoulders.scale.set(1.15, 0.55, 0.76);
    shoulders.position.y = 2.04 * s;

    // Serene head + ushnisha topknot (肉髻)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 14, 12), mats.goldStatue);
    head.position.y = 2.42 * s;
    const ushnisha = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 10, 8), mats.goldStatue);
    ushnisha.position.y = 2.66 * s;

    // Sculpted pointed leaf-arch mandorla flame halo (舟形火焰背光)
    const hShape = new THREE.Shape();
    hShape.moveTo(0, 0);
    hShape.bezierCurveTo(0.82 * s, 0.15 * s, 0.92 * s, 1.35 * s, 0, 2.25 * s);
    hShape.bezierCurveTo(-0.92 * s, 1.35 * s, -0.82 * s, 0.15 * s, 0, 0);
    const haloGeo = new THREE.ExtrudeGeometry(hShape, { depth: 0.06 * s, bevelEnabled: false });
    const halo = new THREE.Mesh(haloGeo, mats.chiwenGold);
    halo.position.set(0, 1.02 * s, -0.34 * s);

    b.add(plinth, waist, lotusPetal, legs, torso, shoulders, head, ushnisha, halo);
    return b;
  };

  // 6. Optional Interior Heritage Content
  if (interiorType === 'tangAltar') {
    const altar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.58, 1.0, depth * 0.36), mats.stoneLight);
    altar.position.set(0, baseY + 0.5, -depth * 0.1);
    group.add(altar);
    const count = bays >= 7 ? 7 : 5;
    for (let i = 0; i < count; i++) {
      const sx = -width * 0.24 + (i / (count - 1)) * width * 0.48;
      const isMain = Math.abs(i - (count - 1) / 2) < 1.2;
      const buddha = buildSeatedBuddha(isMain ? 0.95 : 0.72);
      buddha.position.set(sx, baseY + 1.0, -depth * 0.1);
      group.add(buddha);
    }
    const shield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.85, colH * 0.78, depth * 0.75), mats.noPhotoShield);
    shield.position.set(0, baseY + colH * 0.42, 0);
    group.add(shield);
  } else if (interiorType === 'goldXiaoxitian') {
    const backGold = new THREE.Mesh(new THREE.PlaneGeometry(width - 1.0, colH + 0.4), mats.goldWall);
    backGold.position.set(0, baseY + colH / 2, -depth / 2 + 0.5);
    const leftGold = new THREE.Mesh(new THREE.PlaneGeometry(depth - 1.0, colH + 0.4), mats.goldWall);
    leftGold.rotation.y = Math.PI / 2;
    leftGold.position.set(-width / 2 + 0.5, baseY + colH / 2, 0);
    const rightGold = new THREE.Mesh(new THREE.PlaneGeometry(depth - 1.0, colH + 0.4), mats.goldWall);
    rightGold.rotation.y = -Math.PI / 2;
    rightGold.position.set(width / 2 - 0.5, baseY + colH / 2, 0);
    group.add(backGold, leftGold, rightGold);

    const innerLight = new THREE.PointLight(0xffcb66, 48, 20, 1.45);
    innerLight.position.set(0, baseY + colH * 0.75, 0.5);
    group.add(innerLight);

    // 5 Sculpted Ming Gilded Main Buddhas (药师/阿弥陀/释迦/毗卢遮那/弥勒) on Sumeru lotus altar
    const altarBench = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, 0.65, 2.2), mats.timberRed);
    altarBench.position.set(0, baseY + 0.32, -2.55);
    group.add(altarBench);

    for (let i = 0; i < 5; i++) {
      const bx = -5.4 + i * 2.7;
      const isCenter = i === 2;
      const buddha = buildSeatedBuddha(isCenter ? 1.12 : 0.96);
      buddha.position.set(bx, baseY + 0.65, -2.45);
      group.add(buddha);
    }

    // Layered Gilded Heavenly Pavilions (悬塑天宫楼阁) along upper back & flanking walls
    for (let i = 0; i < 7; i++) {
      const px = -6.5 + i * 2.15;
      const miniPav = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.05, 0.85), mats.goldStatue);
      miniPav.position.set(px, baseY + colH - 0.85, -depth / 2 + 1.15);
      const miniRoof = new THREE.Mesh(new THREE.ConeGeometry(1.08, 0.52, 4), mats.roofGlazedGreen);
      miniRoof.rotation.y = Math.PI / 4;
      miniRoof.position.set(px, baseY + colH - 0.08, -depth / 2 + 1.15);
      group.add(miniPav, miniRoof);
    }
    [-1, 1].forEach((side) => {
      for (let j = 0; j < 4; j++) {
        const pz = -3.2 + j * 2.1;
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, 1.32), mats.goldStatue);
        sp.position.set(side * (width / 2 - 1.1), baseY + colH - 0.85, pz);
        const sRoof = new THREE.Mesh(new THREE.ConeGeometry(0.88, 0.45, 4), mats.roofGlazedGreen);
        sRoof.rotation.y = Math.PI / 4;
        sRoof.position.set(side * (width / 2 - 1.1), baseY + colH - 0.12, pz);
        group.add(sp, sRoof);
      }
    });
  } else if (interiorType === 'songStatues') {
    const mainThrone = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 2.2), mats.goldStatue);
    mainThrone.position.set(0, baseY + 1.4, -depth * 0.25);
    group.add(mainThrone);
    for (let i = 0; i < 16; i++) {
      const angle = (i / 15) * Math.PI - Math.PI / 2;
      const sx = Math.sin(angle) * (width * 0.34);
      const sz = -Math.cos(angle) * (depth * 0.24);
      const maiden = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.75, 10), mats.timberRed);
      maiden.position.set(sx, baseY + 0.88, sz);
      group.add(maiden);
    }
  } else if (interiorType === 'noPhotoMural') {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, colH * 0.82, depth * 0.82), mats.noPhotoShield);
    shield.position.set(0, baseY + colH * 0.42, 0);
    group.add(shield);
  }

  if (scaffoldBox) {
    const sc = createScaffoldMarker(scaffoldBox.w, scaffoldBox.h, scaffoldBox.d, !!scaffoldBox.closed);
    sc.position.set(scaffoldBox.x, baseY + scaffoldBox.y, scaffoldBox.z);
    group.add(sc);
  }

  return enableShadows(group);
}
