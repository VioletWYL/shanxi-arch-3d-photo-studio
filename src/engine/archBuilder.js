import * as THREE from 'three';
import {
  getArchMaterials,
  makePlaqueMesh,
  enableShadows,
  createChineseRoof,
  createDougongCluster,
  createCypressTree,
  createScaffoldMarker,
  buildConfigurableHall,
} from './archPrimitives.js';

/**
 * 21 Bespoke Procedural 3D Architectural Monument Builders for Shanxi Ancient Architecture
 * Every model is constructed in local front-facing (+Z) coordinates, then rotated by the SceneManager
 * according to the monument's true compass azimuth (facingAz).
 */

export function buildMonumentModel(monument) {
  const builders = {
    foguang: buildFoguang,
    xiaoxitian: buildXiaoxitian,
    jinci: buildJinci,
    feihong: buildFeihongPagoda,
    xuankong: buildXuankong,
    feiyunlou: buildFeiyunlou,
    shuanglin: buildShuanglin,
    nanchan: buildNanchan,
    shanhua: buildShanhua,
    huayan: buildHuayan,
    beiqi: buildBeiqiTomb,
    guangrenwang: buildGuangrenwang,
    zhenguo: buildZhenguo,
    wangjia: buildWangjia,
    yonglegong: buildYonglegong,
    houtuci: buildHoutuci,
    guandimiao: buildGuandimiao,
    yongan: buildYongan,
    yuanjue: buildYuanjuePagoda,
    citygate: buildCityGate,
    yingxian: buildYingxianPagoda,
  };

  const fn = builders[monument.builderType] || buildNanchan;
  const root = fn(monument);
  return enableShadows(root);
}

/* ==================== 1. 佛光寺东大殿（857 · 唐） ==================== */
function buildFoguang() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Main 7-bay Tang East Hall with massive 3.96m eaves & huge 7-puzuo dougong
  const hall = buildConfigurableHall({
    width: 34,
    depth: 17.6,
    colH: 5.0,
    roofH: 5.5,
    podiumH: 2.2,
    eave: 3.96,
    bays: 7,
    roofStyle: 'hip',
    dougongScale: 1.48,
    hasIntercolumnarDougong: true,
    hasAng: true,
    chiwenScale: 1.25,
    plaqueText: '佛光真容禅寺',
    interiorType: 'tangAltar',
    stairsWidth: 6.2,
    podiumExtendFront: 4.2,
  });
  g.add(hall);

  // Tang 877 octagonal sutra pillar (唐乾符四年陀罗尼经幢) in front courtyard
  const pillar = new THREE.Group();
  const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.85, 8), mats.stoneLight);
  pBase.position.y = 0.42;
  const pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 3.2, 8), mats.stoneLight);
  pShaft.position.y = 2.4;
  const pCap = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.9, 8), mats.stoneLight);
  pCap.position.y = 4.35;
  pillar.add(pBase, pShaft, pCap);
  pillar.position.set(0, 2.2, 14.5);
  g.add(pillar);

  // Northern Wei hexagonal 2-tier Zushi Pagoda (全国孤例北魏六角祖师塔) on south flank (+X)
  const zushi = new THREE.Group();
  const zBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 4.4, 6), mats.wallPlaster);
  zBase.position.y = 2.2;
  const zEave1 = new THREE.Mesh(new THREE.ConeGeometry(3.5, 1.4, 6), mats.brickGrey);
  zEave1.position.y = 4.7;
  const zTier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.1, 3.2, 6), mats.wallPlaster);
  zTier2.position.y = 6.6;
  const zTop = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.6, 6), mats.brickGrey);
  zTop.position.y = 9.3;
  const zLotus = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), mats.stoneLight);
  zLotus.position.y = 10.8;
  zushi.add(zBase, zEave1, zTier2, zTop, zLotus);
  zushi.position.set(-22, 1.2, 1.5);
  g.add(zushi);

  // Ancient Tang cypresses framing terrace (positioned clear of fg-4 diagonal sightline)
  [[-19, 1.0, 15], [26, 0, 26], [22, 0, -10], [-20, 0, -12]].forEach(([x, y, z]) => {
    const t = createCypressTree(8.5);
    t.position.set(x, y, z);
    g.add(t);
  });

  return g;
}

/* ==================== 2. 隰县小西天（明 · 满堂悬塑） ==================== */
function buildXiaoxitian() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Phoenix Hill stepped mountain cliff base + smooth stone-paved summit courtyard cap (zero striped rock moire!)
  const hill = new THREE.Mesh(new THREE.BoxGeometry(40, 3.04, 34), mats.cliffRock);
  hill.position.set(0, 1.52, 3.0);
  const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(40.2, 0.16, 34.2), mats.stoneLight);
  deckSlab.position.set(0, 3.12, 3.0);
  g.add(hill, deckSlab);

  // Main Hall with open central doorway & gilded suspended sculpture interior
  const hall = buildConfigurableHall({
    width: 17,
    depth: 10.5,
    colH: 4.8,
    roofH: 4.2,
    podiumH: 0.6,
    eave: 1.9,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 0.85,
    roofMat: mats.roofGlazedGreen,
    chiwenMat: mats.chiwenGold,
    plaqueText: '大雄宝殿',
    interiorType: 'goldXiaoxitian',
    stairsWidth: 3.6,
    podiumExtendFront: 2.2,
  });
  hall.position.y = 3.2;
  g.add(hall);

  // Flanking Ming side halls (文殊殿/普贤殿) spaced cleanly outside main hall eaves (+0.75m gap!)
  [-14.2, 14.2].forEach((sx) => {
    const sidePod = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.4, 10.2), mats.brickGrey);
    sidePod.position.set(sx, 3.4, 9.6);
    const side = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.0, 9.6), mats.wallRed);
    side.position.set(sx, 5.6, 9.6);
    const sRoof = createChineseRoof({
      width: 4.4,
      depth: 9.6,
      height: 2.15,
      eaveOverhang: 0.85,
      style: 'hipGable',
      chiwenScale: 0.55,
    });
    sRoof.position.set(sx, 7.6, 9.6);
    g.add(sidePod, side, sRoof);
  });

  // Front cliff balustrade at east edge
  const rail = new THREE.Mesh(new THREE.BoxGeometry(36, 0.95, 0.42), mats.stoneLight);
  rail.position.set(0, 3.68, 19.6);
  g.add(rail);

  return g;
}

/* ==================== 3. 太原晋祠（圣母殿 + 鱼沼飞梁 + 献殿） ==================== */
function buildJinci() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Saint Mother Hall: 7-bay double-eave hip-and-gable + 8 coiled wood dragon columns + 5-statue barrier
  const mainHall = buildConfigurableHall({
    width: 23,
    depth: 17.5,
    colH: 5.0,
    roofH: 6.4,
    podiumH: 1.4,
    eave: 2.8,
    bays: 7,
    roofStyle: 'hipGable',
    doubleEave: true,
    dougongScale: 1.15,
    dragonFrontCols: true,
    dragonStone: false,
    ridgeTrimMat: mats.roofGlazedGreen,
    chiwenMat: mats.chiwenTeal,
    plaqueText: '圣母殿',
    interiorType: 'songStatues',
    scaffoldBox: { x: 5.6, y: 1.2, z: -2.2, w: 4.5, h: 2.4, d: 3.0, closed: false },
    stairsWidth: 4.8,
    podiumExtendFront: 2.5,
  });
  g.add(mainHall);

  // Square Spring Pool (鱼沼方池) in front (+Z = 15..29)
  const poolOuter = new THREE.Mesh(new THREE.BoxGeometry(22, 0.7, 15), mats.stoneLight);
  poolOuter.position.set(0, 0.35, 21.5);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(20.4, 13.4), mats.waterSpring);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.72, 21.5);
  g.add(poolOuter, water);

  // Iconic Cruciform Yuzhao Flying Bridge (十字形鱼沼飞梁, slight Y offset prevents coplanar Z-fighting)
  const bridgeMain = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 16.2), mats.stoneLight);
  bridgeMain.position.set(0, 1.35, 21.5);
  const bridgeCross = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.45, 3.8), mats.stoneLight);
  bridgeCross.position.set(0, 1.335, 21.5);
  g.add(bridgeMain, bridgeCross);

  // 34 octagonal stone bridge piers
  for (let z = 14.5; z <= 28.5; z += 3.5) {
    [-1.7, 1.7].forEach((x) => {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.2, 8), mats.stoneDark);
      pier.position.set(x, 0.7, z);
      g.add(pier);
    });
  }
  for (let x = -7.2; x <= 7.2; x += 3.6) {
    if (Math.abs(x) < 2) continue;
    [-1.4, 1.4].forEach((zOff) => {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.2, 8), mats.stoneDark);
      pier.position.set(x, 0.7, 21.5 + zOff);
      g.add(pier);
    });
  }

  // Open-sided Xiandian Offering Pavilion (献殿) on far east side (+Z = 37)
  const xiandian = buildConfigurableHall({
    width: 12,
    depth: 7.2,
    colH: 3.4,
    roofH: 3.2,
    podiumH: 0.9,
    eave: 1.8,
    bays: 3,
    roofStyle: 'hipGable',
    dougongScale: 0.9,
    podiumExtendFront: 1.2,
  });
  xiandian.position.set(0, 0, 39);
  g.add(xiandian);

  // Zhou Cypress & ancient trees
  [[-16, 0, 10], [16, 0, 11], [-15, 0, 26], [15, 0, 27]].forEach(([x, y, z]) => {
    const t = createCypressTree(9.2);
    t.position.set(x, y, z);
    g.add(t);
  });

  return g;
}

/* ==================== 4. 洪洞广胜寺飞虹塔（47.31m 十三层琉璃塔） ==================== */
function buildFeihongPagoda() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Mountain summit paved terrace
  const basePlat = new THREE.Mesh(new THREE.BoxGeometry(24, 1.6, 24), mats.brickGrey);
  basePlat.position.y = 0.8;
  g.add(basePlat);

  // Ground veranda cloak (底层回廊)
  const veranda = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 4.2, 8), mats.wallRed);
  veranda.position.y = 3.7;
  const verandaRoof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 2.2, 8), mats.roofGlazedGreen);
  verandaRoof.position.y = 6.2;
  g.add(veranda, verandaRoof);

  // 13 Octagonal Glazed Ceramic Stories (alternating emerald/amber/turquoise/crimson)
  const tierMats = [mats.roofGlazedGold, mats.roofGlazedGreen, mats.roofGlazedBlue, mats.wallRed];
  let currY = 6.8;
  const totalTiers = 13;
  for (let i = 0; i < totalTiers; i++) {
    const t = i / (totalTiers - 1);
    const r = THREE.MathUtils.lerp(5.4, 1.75, t);
    const h = THREE.MathUtils.lerp(3.15, 2.05, t);

    // Core glazed brick story
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.94, r, h, 8),
      i % 2 === 0 ? mats.roofGlazedGold : mats.roofGlazedGreen
    );
    body.position.y = currY + h / 2;
    g.add(body);

    // Sculpted colorful glazed niche & dragon accents on alternating faces
    if (i < 9) {
      for (let f = 0; f < 8; f++) {
        const ang = (f / 8) * Math.PI * 2;
        const niche = new THREE.Mesh(new THREE.BoxGeometry(r * 0.34, h * 0.45, 0.35), tierMats[(i + f) % 4]);
        niche.position.set(Math.sin(ang) * (r * 0.92), currY + h * 0.48, Math.cos(ang) * (r * 0.92));
        niche.rotation.y = ang;
        g.add(niche);
      }
    }

    // Glazed upturned octagonal eave roof
    const eaveRoof = new THREE.Mesh(
      new THREE.ConeGeometry(r + 1.15 * (1 - t * 0.45), 1.15, 8),
      i % 3 === 0 ? mats.roofGlazedBlue : mats.roofGlazedGreen
    );
    eaveRoof.position.y = currY + h + 0.32;
    g.add(eaveRoof);

    currY += h + 0.12;
  }

  // Tall gilded bronze spire (塔刹) reaching ~47.3m
  const lotusTop = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), mats.goldStatue);
  lotusTop.position.y = currY + 0.8;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.42, 4.8, 10), mats.goldStatue);
  spire.position.y = currY + 3.2;
  g.add(lotusTop, spire);

  // Rear Amitabha Hall silhouette (弥陀殿) behind pagoda
  const rearHall = buildConfigurableHall({
    width: 18,
    depth: 10,
    colH: 4.0,
    roofH: 3.6,
    podiumH: 1.2,
    eave: 1.8,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 0.9,
    podiumExtendFront: 1.4,
  });
  rearHall.position.set(0, 0, -24);
  g.add(rearHall);

  return g;
}

/* ==================== 5. 浑源悬空寺（翠屏峰百米绝壁 + 悬空楼阁 + 天峰岭遮光山） ==================== */
function buildXuankong() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Massive Cuiping Peak vertical layered sandstone cliff behind the temple (-Z)
  const mainCliff = new THREE.Mesh(new THREE.BoxGeometry(66, 56, 20), mats.cliffRock);
  mainCliff.position.set(0, 28, -12.5);
  g.add(mainCliff);

  // Overhanging upper rock canopy protecting the temple from rain & rockfall!
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(52, 12, 12), mats.cliffRock);
  canopy.position.set(0, 44, -2.5);
  g.add(canopy);

  // Protruding rocky ledges on left/right flanks
  [-24, 24].forEach((x) => {
    const crag = new THREE.Mesh(new THREE.BoxGeometry(16, 46, 14), mats.cliffRock);
    crag.position.set(x, 23, -5);
    g.add(crag);
  });

  // Frozen Jinlong Gorge riverbed below + compliant viewing deck (+Z = 34)
  const river = new THREE.Mesh(new THREE.PlaneGeometry(76, 38), mats.waterSpring);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.08, 16);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(26, 0.8, 10), mats.stoneLight);
  deck.position.set(0, 0.4, 35);
  g.add(river, deck);

  // Distant Eastern Tianfeng Ridge silhouette (+Z = +62) that naturally casts morning canyon shadow!
  const eastRidge = new THREE.Mesh(new THREE.ConeGeometry(42, 46, 5), mats.cliffRock);
  eastRidge.position.set(22, 23, 76);
  eastRidge.scale.set(1.6, 1.0, 0.6);
  g.add(eastRidge);

  // Twin 3-Story Cantilevered Pavilions (South Pavilion & North Pavilion) at y = 14m
  const shelfY = 14.5;
  const buildPav = (xCenter, w, hLevels) => {
    const pav = new THREE.Group();
    // Timber deck platform
    const deckPlank = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, 4.4), mats.timberDark);
    pav.add(deckPlank);

    for (let lv = 0; lv < hLevels; lv++) {
      const ly = 0.25 + lv * 3.2;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 2.8, 3.6), mats.wallRed);
      body.position.set(0, ly + 1.4, -0.3);
      pav.add(body);
      // Red front balcony balustrade
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, 0.16), mats.timberRed);
      rail.position.set(0, ly + 0.4, 2.0);
      pav.add(rail);
      // Slender overhanging eaves
      const eave = createChineseRoof({
        width: w - 0.2,
        depth: 4.0,
        height: lv === hLevels - 1 ? 2.4 : 1.05,
        eaveOverhang: 1.0,
        style: 'hipGable',
        roofMat: mats.roofGlazedGreen,
        chiwenScale: lv === hLevels - 1 ? 0.65 : 0.01,
      });
      eave.position.set(0, ly + 2.7, -0.2);
      pav.add(eave);
    }

    // Iconic slender red vertical timber support poles (插梁立木) extending down to lower rock ledges!
    const poleCount = Math.round(w / 1.45);
    for (let i = 0; i < poleCount; i++) {
      const px = -w / 2 + 0.4 + (i / (poleCount - 1)) * (w - 0.8);
      const poleLen = 11.5 + (i % 3) * 1.4;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, poleLen, 8), mats.timberRed);
      pole.position.set(px, -poleLen / 2, 1.85);
      pav.add(pole);
    }
    pav.position.set(xCenter, shelfY, -0.4);
    return pav;
  };

  // South Pavilion (+X = -8.5) & North Pavilion (+X = +8.5)
  g.add(buildPav(-8.5, 11.2, 3));
  g.add(buildPav(8.5, 10.6, 3));

  // Connecting high-altitude suspended timber bridge (悬空长栈桥)
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.42, 1.5), mats.timberDark);
  bridge.position.set(0, shelfY + 3.4, 0.5);
  const bridgeRail = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.8, 0.15), mats.timberRed);
  bridgeRail.position.set(0, shelfY + 3.9, 1.2);
  g.add(bridge, bridgeRail);

  // Upper Sanjiao Hall tucked cleanly high on cliff above South Pavilion 3rd-story roof
  const sanjiao = buildPav(-6.5, 7.6, 1);
  sanjiao.position.set(-6.5, shelfY + 12.2, -1.2);
  g.add(sanjiao);

  return g;
}

/* ==================== 6. 万荣东岳庙飞云楼（23.19m 四重檐十字歇山 + 345 组密集斗栱） ==================== */
function buildFeiyunlou() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Brick podium
  const pod = new THREE.Mesh(new THREE.BoxGeometry(16, 1.5, 16), mats.brickGrey);
  pod.position.y = 0.75;
  g.add(pod);

  const levels = [
    { y: 1.5, w: 12.6, h: 4.3, eave: 2.3, roofH: 2.1, dgScale: 0.92 },
    { y: 7.1, w: 10.4, h: 3.7, eave: 2.1, roofH: 2.0, dgScale: 0.86 },
    { y: 12.1, w: 8.2, h: 3.2, eave: 1.9, roofH: 2.0, dgScale: 0.8 },
    { y: 16.6, w: 6.2, h: 2.5, eave: 1.8, roofH: 3.6, dgScale: 0.75 },
  ];

  levels.forEach((lv, idx) => {
    const core = new THREE.Mesh(new THREE.BoxGeometry(lv.w, lv.h, lv.w), mats.timberRed);
    core.position.y = lv.y + lv.h / 2;
    g.add(core);

    // Dense 4-sided ring of cloud-like Ruyi dougong clusters (345 组密集斗栱!)
    const dgCount = 7 - idx;
    for (let i = 0; i < dgCount; i++) {
      const offset = -lv.w / 2 + 0.5 + (i / (dgCount - 1)) * (lv.w - 1.0);
      [
        [offset, lv.w / 2, 0],
        [offset, -lv.w / 2, Math.PI],
        [lv.w / 2, offset, Math.PI / 2],
        [-lv.w / 2, offset, -Math.PI / 2],
      ].forEach(([dx, dz, rot]) => {
        const dg = createDougongCluster(lv.dgScale, true);
        dg.position.set(dx, lv.y + lv.h - 0.1, dz);
        dg.rotation.y = rot;
        g.add(dg);
      });
    }

    // Cruciform Hip-and-Gable Roof (十字歇山顶 = two orthogonal intersecting hip-gable roofs!)
    const roofA = createChineseRoof({
      width: lv.w + 0.4,
      depth: lv.w * 0.72,
      height: lv.roofH,
      eaveOverhang: lv.eave,
      style: 'hipGable',
      roofMat: idx === 3 ? mats.roofGlazedGold : mats.roofTile,
      ridgeTrimMat: mats.roofGlazedGreen,
      chiwenMat: mats.chiwenGold,
      chiwenScale: idx === 3 ? 0.95 : 0.45,
    });
    roofA.position.y = lv.y + lv.h + 0.75 * lv.dgScale;

    const roofB = roofA.clone();
    roofB.rotation.y = Math.PI / 2;
    roofB.position.y = roofA.position.y + 0.035; // Prevent coplanar Z-fighting at cruciform intersection
    g.add(roofA, roofB);
  });

  // Top gilded lotus finial (通高 ~23.2m)
  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.45, 2.4, 10), mats.goldStatue);
  finial.position.y = 22.8;
  g.add(finial);

  const plaque = makePlaqueMesh('飞云楼', 2.8, 1.0);
  plaque.position.set(0, 5.2, 6.45);
  g.add(plaque);

  return g;
}

/* ==================== 7. 平遥双林寺（夯土堡墙 + 三进院落 + 千佛殿韦驮 + 2027 围挡） ==================== */
function buildShuanglin() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Fortified Rammed-Earth Castle Walls (夯土堡墙 — widened to cleanly enclose flanking halls)
  const wallH = 6.2;
  const backW = new THREE.Mesh(new THREE.BoxGeometry(42, wallH, 1.8), mats.wallRamEarth);
  backW.position.set(0, wallH / 2, -22);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(1.8, wallH, 46), mats.wallRamEarth);
  leftW.position.set(-20.5, wallH / 2, 0);
  const rightW = leftW.clone();
  rightW.position.x = 20.5;
  // Front wall split by castle gate
  const fL = new THREE.Mesh(new THREE.BoxGeometry(16.5, wallH, 1.8), mats.wallRamEarth);
  fL.position.set(-12.5, wallH / 2, 23);
  const fR = fL.clone();
  fR.position.x = 12.5;
  g.add(backW, leftW, rightW, fL, fR);

  // 1st Courtyard: Tianwang Hall (天王殿)
  const tianwang = buildConfigurableHall({
    width: 14,
    depth: 8,
    colH: 3.6,
    roofH: 3.2,
    podiumH: 0.9,
    eave: 1.6,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 0.85,
    podiumExtendFront: 1.2,
  });
  tianwang.position.set(0, 0, 12);
  g.add(tianwang);

  // 2nd Courtyard Main: Sakyamuni Hall (释迦殿 - cutaway reveals gilded Guanyin & wall sculptures)
  const shijia = buildConfigurableHall({
    width: 14,
    depth: 9,
    colH: 4.0,
    roofH: 3.6,
    podiumH: 1.0,
    eave: 1.7,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 0.9,
    interiorType: 'goldXiaoxitian',
    podiumExtendFront: 1.4,
  });
  shijia.position.set(0, 0, -2.5);
  g.add(shijia);

  // East Side Hall: Qianfo Hall (千佛殿 — spaced cleanly clear of Sakyamuni Hall eaves!)
  const qianfo = buildConfigurableHall({
    width: 12,
    depth: 6.5,
    colH: 3.6,
    roofH: 3.0,
    podiumH: 0.8,
    eave: 1.5,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 0.8,
    interiorType: 'goldXiaoxitian',
    scaffoldBox: { x: 0, y: 1.8, z: 0.4, w: 7.2, h: 3.4, d: 4.6, closed: false },
    podiumExtendFront: 1.0,
  });
  qianfo.rotation.y = -Math.PI / 2;
  qianfo.position.set(14.2, 0, -2.5);
  g.add(qianfo);

  // West Side Hall: Pusa Hall (菩萨殿 — spaced cleanly clear of Sakyamuni Hall eaves!)
  const pusa = buildConfigurableHall({
    width: 12,
    depth: 6.5,
    colH: 3.6,
    roofH: 3.0,
    podiumH: 0.8,
    eave: 1.5,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 0.8,
    podiumExtendFront: 1.0,
  });
  pusa.rotation.y = Math.PI / 2;
  pusa.position.set(-14.2, 0, -2.5);
  g.add(pusa);

  // Rear Hall (大雄宝殿)
  const rear = buildConfigurableHall({
    width: 16,
    depth: 9,
    colH: 4.2,
    roofH: 3.8,
    podiumH: 1.1,
    eave: 1.8,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 0.9,
    podiumExtendFront: 1.2,
  });
  rear.position.set(0, 0, -15.5);
  g.add(rear);

  return g;
}

/* ==================== 8. 五台南禅寺大佛殿（782 · 唐 · 无补间铺作三开间） ==================== */
function buildNanchan() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Authentic 3-bay Tang hall, NO intercolumnar dougong!
  const hall = buildConfigurableHall({
    width: 11.6,
    depth: 9.9,
    colH: 3.8,
    roofH: 3.4, // gentle Tang roof slope
    podiumH: 1.1,
    eave: 2.35,
    bays: 3,
    roofStyle: 'hipGable',
    dougongScale: 1.18,
    hasIntercolumnarDougong: false, // Key 782 Tang historical signature!
    hasAng: false,
    chiwenScale: 0.85,
    interiorType: 'tangAltar',
    stairsWidth: 3.2,
    podiumExtendFront: 2.6,
  });
  g.add(hall);

  // Compact courtyard brick enclosure (sides & back only so +Z camera stays clear)
  const wBack = new THREE.Mesh(new THREE.BoxGeometry(28, 3.2, 0.7), mats.brickGrey);
  wBack.position.set(0, 1.6, -11);
  const wL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3.2, 26), mats.brickGrey);
  wL.position.set(-14, 1.6, 2);
  const wR = wL.clone();
  wR.position.x = 14;
  g.add(wBack, wL, wR);

  [[-10.5, 0, 10], [10.5, 0, 9]].forEach(([x, y, z]) => {
    const t = createCypressTree(6.5);
    t.position.set(x, y, z);
    g.add(t);
  });

  return g;
}

/* ==================== 9. 大同善化寺（辽金完整中轴） ==================== */
function buildShanhua() {
  const g = new THREE.Group();

  // Liao 7-bay Mahavira Hall on 2m high stone podium
  const main = buildConfigurableHall({
    width: 38,
    depth: 23,
    colH: 5.5,
    roofH: 6.2,
    podiumH: 2.0,
    eave: 3.1,
    bays: 7,
    roofStyle: 'hip',
    dougongScale: 1.28,
    chiwenScale: 1.3,
    plaqueText: '大雄宝殿',
    interiorType: 'tangAltar',
    stairsWidth: 6.4,
    podiumExtendFront: 4.5,
  });
  g.add(main);

  // Flanking ancient pines
  [[-23, 0, 18], [23, 0, 18], [-22, 0, -8], [22, 0, -8]].forEach(([x, y, z]) => {
    const t = createCypressTree(8.5);
    t.position.set(x, y, z);
    g.add(t);
  });

  return g;
}

/* ==================== 10. 大同华严寺大雄宝殿（辽金 9 开间巨殿 · 4.5m 鸱吻） ==================== */
function buildHuayan() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  const hall = buildConfigurableHall({
    width: 52,
    depth: 28,
    colH: 6.2,
    roofH: 7.6,
    podiumH: 3.8,
    eave: 3.4,
    bays: 9,
    roofStyle: 'hip',
    dougongScale: 1.22,
    ridgeTrimMat: mats.roofGlazedGold,
    chiwenMat: mats.chiwenGold,
    chiwenScale: 2.25, // 4.5m giant Jin-dynasty Chiwen!
    plaqueText: '大雄宝殿',
    stairsWidth: 9.0,
    podiumExtendFront: 6.0,
  });
  g.add(hall);

  return g;
}

/* ==================== 11. 太原北齐徐显秀墓原址壁画室（571 · 地下穹窿砖室） ==================== */
function buildBeiqiTomb() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Sloping tomb dromos walls (长斜坡墓道) painted with Northern Qi cavalry processions
  const passageLen = 14;
  const passageW = 4.6;
  const pFloor = new THREE.Mesh(new THREE.BoxGeometry(passageW, 0.3, passageLen), mats.brickGrey);
  pFloor.position.set(0, 0.15, 4);
  g.add(pFloor);

  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, passageLen), mats.muralWall);
    wall.position.set(side * (passageW / 2), 2.1, 4);
    g.add(wall);
  });

  // Elevated transparent museum viewing walkway inside tomb passage
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 12), mats.stoneLight);
  walkway.position.set(0, 0.7, 4.2);
  g.add(walkway);

  // Square Vaulted Brick Burial Chamber (四阿穹窿顶砖砌墓室) at -Z
  const chW = 8.4;
  const chH = 4.6;
  const chZ = -6.2;

  const chFloor = new THREE.Mesh(new THREE.BoxGeometry(chW, 0.3, chW), mats.brickGrey);
  chFloor.position.set(0, 0.15, chZ);
  g.add(chFloor);

  // Back wall: famous Banquet of Tomb Master couple mural
  const bWall = new THREE.Mesh(new THREE.BoxGeometry(chW, chH, 0.45), mats.muralWall);
  bWall.position.set(0, chH / 2, chZ - chW / 2);
  const lWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, chH, chW), mats.muralWall);
  lWall.position.set(-chW / 2, chH / 2, chZ);
  const rWall = lWall.clone();
  rWall.position.x = chW / 2;
  g.add(bWall, lWall, rWall);

  // Vaulted four-sided celestial star-map dome (visible from inside when looking up!)
  const dome = new THREE.Mesh(
    new THREE.ConeGeometry(chW * 0.72, 3.8, 4, 1, true),
    mats.domeMural
  );
  dome.rotation.y = Math.PI / 4;
  dome.position.set(0, chH + 1.85, chZ);
  dome.userData.cutawayHide = false;
  dome.userData.isDomeCeiling = true;
  g.add(dome);

  // Outer earth tumulus shell (hidden in cutaway so sandbox reveals full subterranean chamber!)
  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(11, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    mats.wallRamEarth
  );
  mound.scale.set(1.0, 0.72, 1.3);
  mound.position.set(0, 0, -3.5);
  mound.userData.cutawayHide = true;
  g.add(mound);

  // Warm conservation museum illumination inside chamber, dome & passage
  const l1 = new THREE.PointLight(0xffe0a8, 52, 24, 1.35);
  l1.position.set(0, 3.8, chZ);
  const lDome = new THREE.PointLight(0xffebc2, 42, 16, 1.3);
  lDome.position.set(0, chH + 0.3, chZ);
  const l2 = new THREE.PointLight(0xffdfb0, 32, 18, 1.4);
  l2.position.set(0, 3.6, 3.5);
  g.add(l1, lDome, l2);

  return g;
}

/* ==================== 12. 芮城广仁王庙（831/832 · 唐 · 清水混凝土极简高台） ==================== */
function buildGuangrenwang() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // 5-bay gentle Tang hip-and-gable hall
  const hall = buildConfigurableHall({
    width: 14,
    depth: 7.5,
    colH: 3.9,
    roofH: 3.4,
    podiumH: 1.6,
    eave: 2.4,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 1.24,
    hasIntercolumnarDougong: false, // Minimalist Tang intercolumnar transition
    hasAng: false,
    chiwenScale: 0.9,
    stairsWidth: 3.6,
    podiumExtendFront: 2.8,
  });
  g.add(hall);

  // Award-winning minimalist exposed-concrete stepped courtyard walls (清水混凝土现代极简围墙)
  const cwBack = new THREE.Mesh(new THREE.BoxGeometry(30, 3.4, 0.5), mats.concrete);
  cwBack.position.set(0, 1.7, -9.5);
  const cwL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.8, 28), mats.concrete);
  cwL.position.set(-15, 1.4, 4.5);
  const cwR = cwL.clone();
  cwR.position.x = 15;
  // Low concrete reflection bench / path
  const path = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 15), mats.concrete);
  path.position.set(0, 0.07, 13.5);
  g.add(cwBack, cwL, cwR, path);

  return g;
}

/* ==================== 13. 平遥镇国寺万佛殿（963 · 五代 · 夸张七铺作巨型斗栱） ==================== */
function buildZhenguo() {
  const g = new THREE.Group();

  const hall = buildConfigurableHall({
    width: 11.6,
    depth: 10.8,
    colH: 3.4,
    roofH: 4.5,
    podiumH: 1.2,
    eave: 2.9,
    bays: 3,
    roofStyle: 'hipGable',
    dougongScale: 1.68, // Monumental Five Dynasties dougong nearly 2/3 of column height!
    hasIntercolumnarDougong: true,
    hasAng: true,
    chiwenScale: 1.1,
    interiorType: 'tangAltar',
    scaffoldBox: { x: 0, y: 1.7, z: 0.2, w: 8.6, h: 3.2, d: 6.8, closed: false },
    stairsWidth: 3.2,
    podiumExtendFront: 2.6,
  });
  g.add(hall);

  return g;
}

/* ==================== 14. 灵石王家大院（依山退台城堡 + 北城墙俯瞰屋脊海浪） ==================== */
function buildWangjia() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Sloped terraced mountain hillside rising from south (+Z = 24) to north (-Z = -24)
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const z = 16 - r * 8.2;
    const baseY = r * 2.2;
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(46, baseY + 1.2, 8.6), mats.brickGrey);
    terrace.position.set(0, (baseY + 1.2) / 2, z);
    g.add(terrace);

    // 4 cascading courtyard houses per tier with rhythmic grey-tile double-pitched roofs!
    for (let c = 0; c < 4; c++) {
      const x = -15.5 + c * 10.3;
      const hw = 8.4;
      const hd = 5.4;
      const hh = 3.2;
      const house = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), mats.brickGrey);
      house.position.set(x, baseY + 1.2 + hh / 2, z);
      const roof = createChineseRoof({
        width: hw,
        depth: hd,
        height: 1.85,
        eaveOverhang: 0.65,
        style: 'hipGable',
        chiwenScale: 0.4,
      });
      roof.position.set(x, baseY + 1.2 + hh, z);
      g.add(house, roof);
    }
  }

  // Towering North Rampart Fortress Wall (红门堡北城墙俯瞰视点 y = 14m)
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(48, 14.2, 3.2), mats.brickGrey);
  northWall.position.set(0, 7.1, -22.5);
  // Crenellations
  for (let x = -22; x <= 22; x += 3.2) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.6), mats.brickGrey);
    merlon.position.set(x, 14.7, -21.2);
    g.add(merlon);
  }
  // Fortress south wall & Dragon-Phoenix Bridge (龙凤桥)
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(48, 6.2, 2.0), mats.brickGrey);
  southWall.position.set(0, 3.1, 22);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.2, 9.5), mats.stoneLight);
  bridge.position.set(0, 2.4, 27);
  g.add(northWall, southWall, bridge);

  return g;
}

/* ==================== 15. 芮城永乐宫（元代四殿轴线 + 三清殿孔雀蓝鸱吻 + 纯阳殿闭馆标红） ==================== */
function buildYonglegong() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // 1. Longhu Hall / Wuji Gate (龙虎殿/无极门) at +Z = 34
  const gate = buildConfigurableHall({
    width: 18,
    depth: 9,
    colH: 4.2,
    roofH: 3.8,
    podiumH: 1.2,
    eave: 2.0,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 0.95,
    chiwenMat: mats.chiwenTeal,
    podiumExtendFront: 1.5,
  });
  gate.position.set(0, 0, 34);
  g.add(gate);

  // 2. Sanqing Hall (三清殿 — Yuan 7-bay flagship + 3m peacock-blue glazed Chiwen + no-photo shield!)
  const sanqing = buildConfigurableHall({
    width: 28.4,
    depth: 15.3,
    colH: 5.4,
    roofH: 5.8,
    podiumH: 1.8,
    eave: 2.8,
    bays: 7,
    roofStyle: 'hip',
    dougongScale: 1.15,
    ridgeTrimMat: mats.roofGlazedBlue,
    chiwenMat: mats.chiwenTeal,
    chiwenScale: 1.9, // Famous 3m Yuan peacock-blue glazed Chiwen!
    plaqueText: '三清殿',
    interiorType: 'noPhotoMural',
    stairsWidth: 5.6,
    podiumExtendFront: 3.8,
  });
  sanqing.position.set(0, 0, 2);
  g.add(sanqing);

  // 3. Chunyang Hall (纯阳殿 — CLOSED since 2026.10.15, marked in crimson!)
  const chunyang = buildConfigurableHall({
    width: 20,
    depth: 12,
    colH: 4.6,
    roofH: 4.4,
    podiumH: 1.4,
    eave: 2.2,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 1.0,
    scaffoldBox: { x: 0, y: 3.4, z: 0, w: 22, h: 7.2, d: 14, closed: true },
    podiumExtendFront: 2.2,
  });
  chunyang.position.set(0, 0, -24);
  g.add(chunyang);

  // 4. Chongyang Hall (重阳殿)
  const chongyang = buildConfigurableHall({
    width: 18,
    depth: 11,
    colH: 4.2,
    roofH: 4.0,
    podiumH: 1.2,
    eave: 2.0,
    bays: 5,
    roofStyle: 'hipGable',
    dougongScale: 0.95,
    podiumExtendFront: 1.8,
  });
  chongyang.position.set(0, 0, -45);
  g.add(chongyang);

  // Stone imperial axis path
  const axis = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.14, 72), mats.stoneLight);
  axis.position.set(0, 0.07, -4);
  g.add(axis);

  return g;
}

/* ==================== 16. 万荣后土祠（32.6m 秋风楼 + 全国孤例「品」字三连戏台） ==================== */
function buildHoutuci() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Qiufeng Pavilion (秋风楼 at z = -4): Tall arched brick base + 3-tier cruciform roofs
  const qf = new THREE.Group();
  const brickBase = new THREE.Mesh(new THREE.BoxGeometry(15, 9.5, 13), mats.brickGrey);
  brickBase.position.y = 4.75;
  const archVoid = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.4, 13.3), mats.timberDark);
  archVoid.position.y = 2.7;
  qf.add(brickBase, archVoid);

  const qLevels = [
    { y: 9.5, w: 12.6, h: 4.2, roofH: 2.2, eave: 2.2 },
    { y: 15.2, w: 9.8, h: 3.8, roofH: 2.2, eave: 2.0 },
    { y: 20.6, w: 7.4, h: 3.4, roofH: 4.4, eave: 1.9 },
  ];
  qLevels.forEach((lv, idx) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(lv.w, lv.h, lv.w), mats.timberRed);
    body.position.y = lv.y + lv.h / 2;
    const rA = createChineseRoof({
      width: lv.w,
      depth: lv.w * 0.76,
      height: lv.roofH,
      eaveOverhang: lv.eave,
      style: 'hipGable',
      roofMat: idx === 2 ? mats.roofGlazedGold : mats.roofGlazedGreen,
      chiwenScale: idx === 2 ? 0.95 : 0.4,
    });
    rA.position.y = lv.y + lv.h;
    const rB = rA.clone();
    rB.rotation.y = Math.PI / 2;
    rB.position.y = rA.position.y + 0.035; // Prevent coplanar Z-fighting at cruciform intersection
    qf.add(body, rA, rB);
  });
  const plaque = makePlaqueMesh('秋风楼', 2.8, 1.0);
  plaque.position.set(0, 12.6, 6.5);
  qf.add(plaque);
  qf.position.set(0, 0, -4);
  g.add(qf);

  // Iconic 3-stage Pin-character Opera Stage (品字三连戏台 — cleanly separated eaves!)
  const makeStage = (x, z, w, d, h) => {
    const st = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 1.8, d), mats.brickGrey);
    base.position.y = 0.9;
    const cols = [[-w / 2 + 0.4, d / 2 - 0.4], [w / 2 - 0.4, d / 2 - 0.4], [-w / 2 + 0.4, -d / 2 + 0.4], [w / 2 - 0.4, -d / 2 + 0.4]];
    cols.forEach(([cx, cz]) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, h, 8), mats.timberRed);
      c.position.set(cx, 1.8 + h / 2, cz);
      st.add(c);
    });
    const roof = createChineseRoof({
      width: w,
      depth: d,
      height: 2.3,
      eaveOverhang: 0.95,
      style: 'hipGable',
      chiwenScale: 0.55,
    });
    roof.position.y = 1.8 + h;
    st.add(base, roof);
    st.position.set(x, 0, z);
    return st;
  };
  // Front large center stage + rear twin flanking stages forming 「品」 with crisp eave breathing room!
  g.add(makeStage(0, 19.6, 7.6, 6.4, 3.6));
  g.add(makeStage(-6.2, 11.4, 6.2, 5.4, 3.3));
  g.add(makeStage(6.2, 11.4, 6.2, 5.4, 3.3));

  return g;
}

/* ==================== 17. 解州关帝祖庙（崇宁殿 26 根盘龙石柱 + 春秋楼悬梁吊柱） ==================== */
function buildGuandimiao() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Chongning Hall (崇宁殿): Double-eave imperial red hall + carved STONE dragon columns!
  const chongning = buildConfigurableHall({
    width: 26,
    depth: 16,
    colH: 5.2,
    roofH: 6.2,
    podiumH: 1.6,
    eave: 2.6,
    bays: 7,
    roofStyle: 'hipGable',
    doubleEave: true,
    dougongScale: 0.95,
    dragonFrontCols: true,
    dragonStone: true, // Carved stone dragon colonnade!
    roofMat: mats.roofGlazedGold,
    ridgeTrimMat: mats.roofGlazedGreen,
    chiwenMat: mats.chiwenGold,
    plaqueText: '崇宁殿',
    stairsWidth: 5.4,
    podiumExtendFront: 3.5,
  });
  chongning.position.set(0, 0, 4);
  g.add(chongning);

  // Rear Courtyard: Chunqiu Pavilion (春秋楼) with visible 2nd-story hanging columns (悬梁吊柱)
  const cq = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(20, 1.2, 12), mats.stoneLight);
  base.position.y = 0.6;
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(18, 4.2, 10), mats.wallRed);
  f1.position.y = 3.3;
  const eave1 = createChineseRoof({ width: 18, depth: 10, height: 1.8, eaveOverhang: 2.2, style: 'hip', roofMat: mats.roofGlazedGreen, chiwenScale: 0.01 });
  eave1.position.y = 5.4;
  const f2 = new THREE.Mesh(new THREE.BoxGeometry(15, 3.8, 8.2), mats.timberRed);
  f2.position.y = 8.0;
  // Signature cantilevered hanging columns on 2nd-story gallery (do NOT touch floor!)
  for (let i = -3; i <= 3; i++) {
    const hangCol = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.5, 10), mats.goldStatue);
    hangCol.position.set(i * 2.2, 8.6, 5.2);
    cq.add(hangCol);
  }
  const eave2 = createChineseRoof({ width: 15.5, depth: 9.6, height: 4.0, eaveOverhang: 2.2, style: 'hipGable', roofMat: mats.roofGlazedGreen, chiwenScale: 0.9 });
  eave2.position.y = 9.9;
  const cqFill = new THREE.PointLight(0xffdfb0, 32, 24, 1.4);
  cqFill.position.set(0, 8.2, 8.2);
  cq.add(base, f1, eave1, f2, eave2, cqFill);
  cq.position.set(0, 0, -24);
  g.add(cq);

  return g;
}

/* ==================== 18. 浑源永安寺传法正宗殿（元 · 「庄严」巨匾） ==================== */
function buildYongan() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  const hall = buildConfigurableHall({
    width: 23.6,
    depth: 16.2,
    colH: 4.9,
    roofH: 5.2,
    podiumH: 1.5,
    eave: 2.3,
    bays: 5,
    roofStyle: 'hip',
    dougongScale: 1.05,
    ridgeTrimMat: mats.roofGlazedGold,
    chiwenMat: mats.chiwenGold,
    chiwenScale: 1.45,
    plaqueText: '庄  严',
    interiorType: 'noPhotoMural',
    stairsWidth: 4.6,
    podiumExtendFront: 3.0,
  });
  g.add(hall);

  return g;
}

/* ==================== 19. 浑源圆觉寺金代砖塔（九层密檐 + 莲花铁风候鸟） ==================== */
function buildYuanjuePagoda() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Octagonal Sumeru carved brick base
  const sumeru = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.5, 3.2, 8), mats.brickGrey);
  sumeru.position.y = 1.6;
  const shaft1 = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 5.2, 8), mats.brickGrey);
  shaft1.position.y = 5.8;
  g.add(sumeru, shaft1);

  // 9 dense closely-stacked brick eaves (九层密檐)
  let cy = 8.4;
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const r = THREE.MathUtils.lerp(4.45, 2.35, t);
    const eave = new THREE.Mesh(new THREE.ConeGeometry(r + 1.15, 0.95, 8), mats.brickGrey);
    eave.position.y = cy + 0.4;
    const tierWall = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.97, 1.35, 8), mats.brickGrey);
    tierWall.position.y = cy + 1.25;
    g.add(eave, tierWall);
    cy += 1.95;
  }

  // Top spire roof
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.6, 8), mats.brickGrey);
  cap.position.y = cy + 1.2;
  g.add(cap);

  // Unique nationwide rotatable Iron Lotus & Weathervane Phoenix Bird (莲花铁风候鸟!)
  const spireStem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.5, 8), mats.ironDark);
  spireStem.position.y = cy + 3.4;
  const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), mats.ironDark);
  lotus.scale.set(1.2, 0.65, 1.2);
  lotus.position.y = cy + 3.1;
  // Sculpted phoenix weathervane silhouette on very tip (y ~ 29.8m)
  const bird = new THREE.Group();
  const bBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 0.25), mats.ironDark);
  const bTail = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.12), mats.ironDark);
  bTail.position.set(-0.7, 0.3, 0);
  bTail.rotation.z = 0.4;
  const bWingL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.9), mats.ironDark);
  bWingL.position.set(0.05, 0.22, 0.45);
  bWingL.rotation.x = 0.35;
  const bWingR = bWingL.clone();
  bWingR.position.z = -0.45;
  bWingR.rotation.x = -0.35;
  bird.add(bBody, bTail, bWingL, bWingR);
  bird.position.y = cy + 4.75;
  bird.userData.isWeathervane = true;
  g.add(spireStem, lotus, bird);

  return g;
}

/* ==================== 20. 平遥古城凤仪门（西门瓮城与重檐敌楼） ==================== */
function buildCityGate() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Main massive Ming brick city wall (10m tall)
  const wall = new THREE.Mesh(new THREE.BoxGeometry(56, 10, 9), mats.brickGrey);
  wall.position.set(0, 5, -2);
  g.add(wall);

  // Flanking protruding bastions (马面)
  [-20, 20].forEach((x) => {
    const mamian = new THREE.Mesh(new THREE.BoxGeometry(7.5, 10, 6.5), mats.brickGrey);
    mamian.position.set(x, 5, 4.5);
    g.add(mamian);
  });

  // Protruding U-shaped Barbican (瓮城)
  const bFront = new THREE.Mesh(new THREE.BoxGeometry(16, 9.6, 2.2), mats.brickGrey);
  bFront.position.set(0, 4.8, 12);
  const bL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9.6, 12), mats.brickGrey);
  bL.position.set(-7, 4.8, 6);
  const bR = bL.clone();
  bR.position.x = 7;
  // Gate tunnel arch
  const arch = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 9.4), mats.timberDark);
  arch.position.set(0, 2.6, -2);
  g.add(bFront, bL, bR, arch);

  // Crenelated parapet merlons (城垛)
  for (let x = -26; x <= 26; x += 2.6) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 0.55), mats.brickGrey);
    m.position.set(x, 10.6, 2.2);
    g.add(m);
  }

  // Double-eave watchtower (凤仪门敌楼) perched atop wall
  const tower = buildConfigurableHall({
    width: 15,
    depth: 8.5,
    colH: 3.8,
    roofH: 4.6,
    podiumH: 0.4,
    eave: 1.9,
    bays: 5,
    roofStyle: 'hipGable',
    doubleEave: true,
    dougongScale: 0.8,
    plaqueText: '凤仪门',
    podiumExtendFront: 0.6,
  });
  tower.position.set(0, 10, -2);
  g.add(tower);

  // Warm glowing twilight lanterns under eaves for blue-hour photography!
  [-4.5, -1.5, 1.5, 4.5].forEach((lx) => {
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), mats.lanternGlow);
    lan.position.set(lx, 13.3, 3.0);
    g.add(lan);
  });
  const warmGlow = new THREE.PointLight(0xff9c38, 32, 26, 1.6);
  warmGlow.position.set(0, 13.5, 4.5);
  g.add(warmGlow);

  return g;
}

/* ==================== 21. 应县木塔（1056 · 辽 · 67.31m 北塔参照） ==================== */
function buildYingxianPagoda() {
  const mats = getArchMaterials();
  const g = new THREE.Group();

  // Two-tier heavy stone octagonal base
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(16.8, 17.5, 2.2, 8), mats.stoneLight);
  base1.position.y = 1.1;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.8, 2.0, 8), mats.brickGrey);
  base2.position.y = 3.2;
  g.add(base1, base2);

  // 5 visible wooden stories (6 eaves including ground double-eave veranda)
  let cy = 4.2;
  const stories = [
    { r: 13.2, h: 11.4, doubleEave: true },
    { r: 11.6, h: 9.8, doubleEave: false },
    { r: 10.2, h: 9.2, doubleEave: false },
    { r: 8.9, h: 8.6, doubleEave: false },
    { r: 7.7, h: 8.4, doubleEave: false },
  ];

  stories.forEach((st, idx) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(st.r * 0.94, st.r * 0.96, st.h, 8), mats.wallPlaster);
    body.position.y = cy + st.h / 2;
    g.add(body);

    // 8-face perimeter red wooden columns + traditional lattice doorway panels (隔扇门)
    for (let f = 0; f < 8; f++) {
      const ang = (f / 8) * Math.PI * 2;
      const nextAng = ((f + 0.5) / 8) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, st.h, 8), mats.timberRed);
      col.position.set(Math.sin(ang) * (st.r + 0.1), cy + st.h / 2, Math.cos(ang) * (st.r + 0.1));
      g.add(col);

      // Lattice door centered on each octagonal face
      const door = new THREE.Mesh(new THREE.BoxGeometry(st.r * 0.44, st.h * 0.55, 0.28), mats.doorLattice);
      door.position.set(Math.sin(nextAng) * (st.r * 0.94), cy + st.h * 0.42, Math.cos(nextAng) * (st.r * 0.94));
      door.rotation.y = nextAng;
      g.add(door);
    }

    // Gallery railing ring (平座栏杆) + lower pingzuo brackets
    if (idx > 0) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(st.r + 1.1, st.r + 1.1, 1.25, 8, 1, true), mats.timberRed);
      rail.position.y = cy + 0.8;
      g.add(rail);
    }

    // Ground floor lower veranda eave
    if (st.doubleEave) {
      const lowEave = new THREE.Mesh(new THREE.ConeGeometry(st.r + 3.4, 2.4, 8), mats.roofTile);
      lowEave.position.y = cy + st.h * 0.56;
      g.add(lowEave);
    }

    // Dense 16-cluster Monumental Liao bracket ring ("斗栱博物馆")
    for (let f = 0; f < 16; f++) {
      const ang = (f / 16) * Math.PI * 2;
      const dg = createDougongCluster(1.22 - idx * 0.07, true);
      dg.position.set(Math.sin(ang) * (st.r + 0.15), cy + st.h - 0.9, Math.cos(ang) * (st.r + 0.15));
      dg.rotation.y = ang;
      g.add(dg);
    }

    // Sweeping octagonal wooden roof eave
    const eave = new THREE.Mesh(
      new THREE.ConeGeometry(st.r + 3.1 - idx * 0.25, idx === 4 ? 5.6 : 2.6, 8),
      mats.roofTile
    );
    eave.position.y = cy + st.h + (idx === 4 ? 2.6 : 0.9);
    g.add(eave);

    cy += st.h + 0.2;
  });

  // Soaring 10m wrought-iron pagoda spire (总高 ~67.3m)
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.4, 2.6, 8), mats.ironDark);
  spireBase.position.y = cy + 5.6;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.55, 10.5, 10), mats.ironDark);
  spire.position.y = cy + 11.8;
  g.add(spireBase, spire);

  return g;
}
