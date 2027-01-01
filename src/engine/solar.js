/**
 * NOAA-based Astronomical Solar Position Engine for Shanxi (UTC+8, Jan 2027)
 * Coordinate system (Three.js right-handed geographic):
 *   -Z = North (0°), +X = East (90°), +Z = South (180°), -X = West (270°), +Y = Up
 */

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Compute solar azimuth (deg clockwise from North) and elevation (deg above horizon)
 * @param {number} lat Latitude in degrees North
 * @param {number} lon Longitude in degrees East
 * @param {string} dateStr ISO date e.g. '2027-01-03'
 * @param {number} localHour Decimal Beijing time (UTC+8), e.g. 14.5 = 14:30
 */
export function computeSunPosition(lat, lon, dateStr, localHour) {
  const [y, m, d] = dateStr.split('-').map(Number);
  // Day of year
  const start = Date.UTC(y, 0, 1);
  const curr = Date.UTC(y, m - 1, d);
  const dayOfYear = Math.floor((curr - start) / 86400000) + 1;

  // Fractional year gamma (radians)
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (localHour - 12) / 24);

  // Equation of time (minutes)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // Solar declination angle (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const tzOffset = 8; // Beijing Time UTC+8
  const timeOffset = eqTime + 4 * lon - 60 * tzOffset;
  const tst = localHour * 60 + timeOffset; // True solar time in minutes
  const haDeg = tst / 4 - 180; // Hour angle in degrees
  const ha = haDeg * DEG2RAD;
  const latRad = lat * DEG2RAD;

  // Solar zenith
  let cosZenith =
    Math.sin(latRad) * Math.sin(decl) +
    Math.cos(latRad) * Math.cos(decl) * Math.cos(ha);
  cosZenith = Math.max(-1, Math.min(1, cosZenith));
  const zenith = Math.acos(cosZenith);
  const elevationDeg = 90 - zenith * RAD2DEG;

  // Solar azimuth clockwise from North
  let azimuthDeg = 180;
  const denom = Math.cos(latRad) * Math.sin(zenith);
  if (Math.abs(denom) > 1e-6) {
    let cosAz = (Math.sin(decl) - Math.sin(latRad) * Math.cos(zenith)) / denom;
    cosAz = Math.max(-1, Math.min(1, cosAz));
    const azRad = Math.acos(cosAz);
    azimuthDeg = haDeg > 0 ? 360 - azRad * RAD2DEG : azRad * RAD2DEG;
  }

  return {
    azimuth: Number(azimuthDeg.toFixed(1)),
    elevation: Number(elevationDeg.toFixed(1)),
    declination: Number((decl * RAD2DEG).toFixed(2)),
  };
}

/**
 * Convert (azimuth deg, elevation deg, radius) into Three.js world vector {x, y, z}
 */
export function sunToVector3(azimuthDeg, elevationDeg, radius = 90) {
  const az = azimuthDeg * DEG2RAD;
  const el = elevationDeg * DEG2RAD;
  const cosEl = Math.cos(el);
  return {
    x: radius * cosEl * Math.sin(az),
    y: radius * Math.sin(el),
    z: -radius * cosEl * Math.cos(az),
  };
}

/**
 * Compute full day sun path points (above horizon) for 3D sky arc visualization
 */
export function computeSunArc(lat, lon, dateStr, radius = 78) {
  const points = [];
  let sunrise = null;
  let sunset = null;
  let prevEl = -10;
  for (let h = 6.5; h <= 18.5; h += 0.2) {
    const pos = computeSunPosition(lat, lon, dateStr, h);
    if (prevEl < 0 && pos.elevation >= 0 && sunrise === null) {
      sunrise = h;
    }
    if (prevEl >= 0 && pos.elevation < 0 && sunset === null) {
      sunset = h;
    }
    prevEl = pos.elevation;
    if (pos.elevation >= -1.5) {
      const vec = sunToVector3(pos.azimuth, Math.max(pos.elevation, 0.5), radius);
      points.push({ hour: h, ...pos, ...vec });
    }
  }
  return {
    points,
    sunrise: sunrise ?? 7.75,
    sunset: sunset ?? 17.35,
  };
}

/**
 * Format decimal hour e.g. 14.5 -> '14:30'
 */
export function formatHour(hour) {
  const clamped = Math.max(0, Math.min(23.99, hour));
  const h = Math.floor(clamped);
  const m = Math.round((clamped - h) * 60);
  if (m === 60) {
    return `${String(h + 1).padStart(2, '0')}:00`;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Shortest angular difference between two compass headings [0, 180]
 */
export function angularDiff(a, b) {
  let d = Math.abs(((a - b) % 360 + 540) % 360 - 180);
  return Number(d.toFixed(1));
}

/**
 * Direction label in Chinese from azimuth degrees
 */
export function azimuthToCardinal(az) {
  const norm = ((az % 360) + 360) % 360;
  const labels = ['正北', '北偏东', '东北', '东偏北', '正东', '东偏南', '东南', '南偏东', '正南', '南偏西', '西南', '西偏南', '正西', '西偏北', '西北', '北偏西'];
  const idx = Math.round(norm / 22.5) % 16;
  return `${labels[idx]} ${Math.round(norm)}°`;
}

/**
 * Evaluate lighting quality on building facade given sun position, facade facing, and weather
 */
export function evaluateLighting({ sunAz, sunEl, facadeAz, weather, isOmnidirectional, isIndoorOnly, eaveDepth = 2.0 }) {
  if (isIndoorOnly) {
    return {
      verdict: '🏛️ 室内恒温展陈光',
      tone: 'teal',
      relAngle: 0,
      summary: '地下原址墓室恒温人造柔光，不受室外太阳方位与阴晴天气影响，专心控制大光圈与高 ISO 控噪即可。',
      eaveNote: '严禁闪光灯与对焦辅助灯，推荐 Sigma 30/1.4 全程手持。',
    };
  }

  if (sunEl <= -1) {
    return {
      verdict: '🌌 蓝调 / 夜间低光',
      tone: 'gold',
      relAngle: angularDiff(sunAz, facadeAz),
      summary: '太阳已落至地平线以下，天空呈深蓝冷调，适合拍古城门楼剪影与暖色檐灯反差（α6400 需开高 ISO 或寻栏杆支撑）。',
      eaveNote: '无直射阳光，注意寒潮降温和手指复温。',
    };
  }

  if (weather === 'overcast') {
    return {
      verdict: '☁️ 阴天天然柔光箱',
      tone: 'teal',
      relAngle: angularDiff(sunAz, facadeAz),
      summary: '云层将阳光散射为均匀漫射光：彻底消除高光死白与死黑阴影，极利于拍摄琉璃瓦润泽色彩、砖木石三雕与屋脊瓦阵！',
      eaveNote: '避开大片灰白天空，优先用长焦压缩建筑材质与色彩，或加 +0.3EV 提亮斗栱暗部。',
    };
  }

  const rel = isOmnidirectional ? Math.min(40, angularDiff(sunAz, facadeAz)) : angularDiff(sunAz, facadeAz);
  // Eave shadow drop calculation (how far below the eave edge the direct ray hits)
  const tanEl = Math.tan(Math.max(sunEl, 1) * DEG2RAD);
  const shadowDrop = Number((eaveDepth * tanEl).toFixed(2));
  const eaveNote =
    sunEl < 18 && rel < 75
      ? `低仰角（${sunEl}°）金光水平钻入 ${eaveDepth}m 深檐下（阴影仅下垂约 ${shadowDrop}m），斗栱与额枋纹理通透立体！`
      : sunEl >= 28 && rel < 75
      ? `太阳高度角较高（${sunEl}°），${eaveDepth}m 出檐在柱廊投下约 ${shadowDrop}m 深阴影，注意测光兼顾檐下斗栱（建议 RAW + 轻拉阴影）。`
      : `当前太阳高度 ${sunEl}°，出檐阴影垂直落差约 ${shadowDrop}m。`;

  if (isOmnidirectional) {
    if (sunEl <= 22) {
      return {
        verdict: '🌟 黄金低角侧光（八面皆宜）',
        tone: 'gold',
        relAngle: rel,
        summary: `塔/楼体呈八角或四面通透结构，可绕行至与太阳呈 35°–55° 侧顺光的立面，此时低角金光在每层飞檐斗栱上雕出最锐利的立体感！`,
        eaveNote,
      };
    }
    return {
      verdict: '☀️ 晴朗顺侧光（绕行选面）',
      tone: 'success',
      relAngle: rel,
      summary: '全向建筑可自由调整环绕站位，避开纯逆光面即可获得极佳蓝天背景与清晰色彩饱和度。',
      eaveNote,
    };
  }

  if (rel <= 25) {
    return {
      verdict: '☀️ 正顺光（受光均匀）',
      tone: 'success',
      relAngle: rel,
      summary: `太阳几乎正对建筑主立面（夹角仅 ${rel}°），彩绘与木构细节照亮充分、反差温和；若想增加斗栱立体感可略偏 15°–30° 侧机位。`,
      eaveNote,
    };
  }
  if (rel <= 65) {
    return {
      verdict: '🌟 黄金侧顺光（最佳质感！）',
      tone: 'gold',
      relAngle: rel,
      summary: `太阳与主立面呈 ${rel}° 黄金夹角！既照亮核心檐下斗栱，又在柱列、匾额与出檐处拉出强烈明暗立体感，是古建摄影的巅峰光位！`,
      eaveNote,
    };
  }
  if (rel <= 98) {
    return {
      verdict: '⚠️ 大侧光 / 半侧逆光',
      tone: 'warn',
      relAngle: rel,
      summary: `太阳接近与立面平行（夹角 ${rel}°），仅侧面山墙与翼角勾出金色轮廓光，正立面大部分进入阴影，需 -0.3 至 -0.7EV 保高光后提亮暗部。`,
      eaveNote,
    };
  }
  return {
    verdict: '❌ 强烈逆光警告（立面背阴）',
    tone: 'danger',
    relAngle: rel,
    summary: `太阳位于建筑背后（夹角高达 ${rel}°）！正立面完全处于暗影中，与天空光比超 5 档。建议切换时间滑块至顺光时段，或改拍屋脊剪影/侧面山墙。`,
    eaveNote: '若必须此时拍摄，优先使用 RAW 格式并按天空与檐角高光降 0.7EV，或改用长焦避开天空直拍局部。',
  };
}
