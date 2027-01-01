/**
 * Sony α6400 (APS-C 23.5×15.6mm, 1.5× crop, NO IBIS) + 3-Lens & iPhone 17 Pro Max Optical Engine
 */

export const LENS_KIT = {
  sigma1018: {
    id: 'sigma1018',
    name: 'Sigma 10–18mm F2.8',
    short: '10–18 / 2.8',
    body: 'Sony α6400 (APS-C · 无防抖)',
    minFocal: 10,
    maxFocal: 18,
    step: 1,
    defaultFocal: 14,
    cropFactor: 1.5,
    sensorW: 23.5,
    sensorH: 15.6,
    aspect: 3 / 2,
    maxAperture: 2.8,
    hasOSS: false,
    role: '殿宇全貌 · 深檐仰拍 · 窄院退距救星',
  },
  sigma30: {
    id: 'sigma30',
    name: 'Sigma 30mm F1.4',
    short: '30 / 1.4',
    body: 'Sony α6400 (APS-C · 无防抖)',
    minFocal: 30,
    maxFocal: 30,
    step: 1,
    defaultFocal: 30,
    cropFactor: 1.5,
    sensorW: 23.5,
    sensorH: 15.6,
    aspect: 3 / 2,
    maxAperture: 1.4,
    hasOSS: false,
    role: '弱光殿内彩塑 · 悬塑特写 · 纪实人文',
  },
  sony70350: {
    id: 'sony70350',
    name: 'Sony E 70–350mm G OSS',
    short: '70–350G OSS',
    body: 'Sony α6400 (APS-C · OSS 光学防抖)',
    minFocal: 70,
    maxFocal: 350,
    step: 5,
    defaultFocal: 135,
    cropFactor: 1.5,
    sensorW: 23.5,
    sensorH: 15.6,
    aspect: 3 / 2,
    maxAperture: 4.5,
    hasOSS: true,
    role: '斗栱结构特写 · 琉璃脊刹 · 屋脊压缩',
  },
  iphone17pm: {
    id: 'iphone17pm',
    name: 'iPhone 17 Pro Max',
    short: 'iPhone ProRAW',
    body: '48MP ProRAW · OIS防抖 (4:3)',
    minFocal: 24,
    maxFocal: 120,
    presets: [24, 35, 48, 120],
    step: 1,
    defaultFocal: 35,
    cropFactor: 1.0, // Already expressed in 35mm-equivalent mm
    sensorW: 36,
    sensorH: 27, // 4:3 framing
    aspect: 4 / 3,
    maxAperture: 1.78,
    hasOSS: true,
    role: '补盲 28–48mm 中焦 · 高反差 HDR · 展签记录',
  },
};

const RAD2DEG = 180 / Math.PI;

/**
 * Exact optical vertical & horizontal FOV (degrees)
 */
export function computeOpticalFOV(lensId, focalMm) {
  const lens = LENS_KIT[lensId] || LENS_KIT.sigma1018;
  const f = Math.max(lens.minFocal, Math.min(lens.maxFocal, focalMm));
  const vFov = 2 * Math.atan(lens.sensorH / (2 * f)) * RAD2DEG;
  const hFov = 2 * Math.atan(lens.sensorW / (2 * f)) * RAD2DEG;
  const eqFocal = Math.round(f * lens.cropFactor);
  return {
    focal: f,
    eqFocal,
    vFov: Number(vFov.toFixed(1)),
    hFov: Number(hFov.toFixed(1)),
    aspect: lens.aspect,
  };
}

/**
 * Compute recommended minimum safe handheld shutter speed denominator for Sony α6400 in winter
 */
export function computeSafeShutter(lensId, focalMm) {
  const lens = LENS_KIT[lensId] || LENS_KIT.sigma1018;
  const eq = focalMm * lens.cropFactor;
  if (lensId === 'iphone17pm') {
    return {
      denom: Math.max(30, Math.round(eq / 2)),
      note: '手机多帧合成+防抖极稳，但禁拍殿内严禁举机！',
      level: 'ok',
    };
  }
  if (lens.hasOSS) {
    // 70-350G OSS ~3 stops stabilization, still respect winter wind & cold fingers
    const raw = Math.max(100, Math.ceil((eq / 3.5) / 25) * 25);
    return {
      denom: raw,
      note: `70–350G 开启 OSS 防抖，${Math.round(focalMm)}mm（等效 ${Math.round(eq)}mm）寒风手持安全快门建议 ≥ 1/${raw}s。`,
      level: 'ok',
    };
  }
  // α6400 has NO IBIS! Apply 1.5x winter cold-hand margin above 1/eq
  const denom = Math.max(40, Math.ceil((eq * 1.6) / 10) * 10);
  return {
    denom,
    note: `⚠️ α6400 无机身防抖且此镜无 OSS！等效 ${Math.round(eq)}mm 严寒手持建议快门 ≥ 1/${denom}s（双肘夹紧躯干或靠栏杆）。`,
    level: 'warn',
  };
}

/**
 * Evaluate architectural perspective distortion from camera pitch & lens focal length
 */
export function evaluatePerspective(lensId, focalMm, pitchDeg) {
  const { eqFocal } = computeOpticalFOV(lensId, focalMm);
  const absPitch = Math.abs(pitchDeg);
  if (eqFocal <= 28 && absPitch > 14) {
    return {
      tone: 'warn',
      title: `仰角 ${pitchDeg.toFixed(1)}° · 广角透视汇聚明显`,
      detail: '超广角向上仰拍会使柱列强烈向内倾斜。构图时顶部屋脊两侧务必多留 15%–20% 天空余量，供后期 Lightroom 垂直校正时不被裁切鸱吻！',
    };
  }
  if (eqFocal <= 28 && absPitch <= 8) {
    return {
      tone: 'success',
      title: `仰角 ${pitchDeg.toFixed(1)}° · 建筑垂直线极稳`,
      detail: '机位水平克制，立柱汇聚极小，直出即具备教科书级立面建筑摄影几何秩序。',
    };
  }
  if (eqFocal >= 100) {
    return {
      tone: 'teal',
      title: `长焦压缩（等效 ${eqFocal}mm · 仰角 ${pitchDeg.toFixed(1)}°）`,
      detail: '长焦极大消除近大远小畸变，可将屋檐斗栱、塔身层叠或屋脊琉璃压成极紧致的平面雕塑构图！',
    };
  }
  return {
    tone: 'success',
    title: `自然透视（等效 ${eqFocal}mm · 仰角 ${pitchDeg.toFixed(1)}°）`,
    detail: '接近人眼视觉透视比例，空间纵深与柱列垂直度平衡自然。',
  };
}
