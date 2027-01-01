import './style.css';
import { MONUMENTS, CATEGORY_FILTERS, getMonumentById } from './data/monuments.js';
import { SceneManager } from './engine/sceneManager.js';
import { formatHour, azimuthToCardinal, evaluateLighting } from './engine/solar.js';
import { LENS_KIT, computeOpticalFOV, computeSafeShutter, evaluatePerspective } from './engine/optics.js';

const state = {
  filter: 'all',
  monumentId: MONUMENTS[0].id,
  stationIdx: 0,
  viewMode: 'split', // 'split' | 'evf' | 'sandbox'
  inspectorTab: 'camera', // 'camera' | 'optics' | 'arch'
  hour: MONUMENTS[0].defaultHour,
  weather: MONUMENTS[0].defaultWeather,
  cutaway: false,
  showCompass: true,
  playingSun: false,
  lensId: MONUMENTS[0].stations[0].lens,
  focalMm: MONUMENTS[0].stations[0].focal,
  // Custom interactive photographer tripod nudges
  distOffset: 0,
  orbitOffsetDeg: 0,
  heightOffset: 0,
  pitchOffsetDeg: 0,
  // Quiz tracking per monument
  quizAnswers: {},
  mobileCatalogOpen: false,
};

let sceneMgr = null;
let sunAnimFrame = null;
let lastSunTick = 0;
let lastSunPos = { azimuth: 218, elevation: 18 };
let lastCamStats = null;

function buildShell() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="studio-shell">
      <header class="topbar">
        <div class="brand">
          <button class="ghost-btn mobile-catalog-btn" id="btnMobileCatalog" type="button">🏛️ 21处古建</button>
          <div class="brand-mark">构</div>
          <div>
            <h1 class="brand-title">山西古建三维摄影分析工作台</h1>
          </div>
          <span class="brand-sub">21 处 3D 古建建模 · 2027.01 NOAA 太阳阴影 · Sony α6400 黄金三镜实时取景</span>
        </div>

        <div class="topbar-actions">
          <div class="seg-switch" role="group" aria-label="视图模式切换">
            <button class="seg-item active" data-viewmode="split" type="button">👁️ 双窗取景</button>
            <button class="seg-item" data-viewmode="evf" type="button">📷 α6400 取景器</button>
            <button class="seg-item" data-viewmode="sandbox" type="button">🗺️ 纯3D沙盘</button>
          </div>
          <a class="ghost-btn roadbook-back-link" href="https://violetwyl.github.io/shanxi-ancient-arch-roadbook-2027/" target="_blank" rel="noopener">📖 随身路书</a>
        </div>
      </header>

      <div class="mobile-backdrop" id="mobileBackdrop"></div>

      <main class="workspace">
        <!-- Left Catalog -->
        <aside class="catalog-rail" id="catalogRail" aria-label="21 处古建目录">
          <div class="catalog-head">
            <div class="catalog-mobile-bar">
              <span class="catalog-mobile-title">🏛️ 21 处山西古建目录</span>
              <button class="ghost-btn" id="btnCloseCatalog" type="button">✕ 关闭</button>
            </div>
            <div class="filter-pills" id="filterPills"></div>
          </div>
          <div class="catalog-list" id="catalogList"></div>
        </aside>

        <!-- Center 3D Viewport -->
        <section class="viewport-stage" aria-label="三维交互沙盘与光学取景器">
          <div class="canvas-mount" id="canvasMount"></div>

          <!-- Top Floating HUD -->
          <div class="stage-top-hud">
            <div class="hud-title-card">
              <div class="hud-title-row">
                <span class="hud-monument-name" id="hudName">五台 · 佛光寺东大殿</span>
                <span class="hud-badge" id="hudScore">S · 9.9分</span>
                <span class="hud-badge jade" id="hudFacing">朝西 260°</span>
              </div>
              <div class="hud-subline" id="hudSubline">唐大中十一年（857 年）· 七开间单檐庑殿顶</div>
            </div>

            <div class="hud-quick-tools">
              <button class="hud-tool-btn" id="btnWeather" type="button" title="切换晴天硬光 / 阴天柔光">☀️ 晴天</button>
              <button class="hud-tool-btn" id="btnCutaway" type="button" title="隐藏屋顶查看殿内彩塑/悬塑/墓室">🏛️ 剖面透视</button>
              <button class="hud-tool-btn active" id="btnCompass" type="button" title="显示地面指南针与朝向矢量">🧭 方位尺</button>
              <button class="hud-tool-btn" id="btnResetOrbit" type="button" title="重置3D视角">⟲ 复位</button>
            </div>
          </div>

          <!-- PiP Viewfinder Bezel Overlay (aligned dynamically to WebGL PiP rect) -->
          <div class="pip-overlay" id="pipOverlay" title="点击放大至全屏 α6400 光学取景器">
            <div class="thirds-grid"></div>
            <div class="pip-header">
              <span id="pipLensLabel">13mm (eq.20)</span>
              <span>全屏 ⤢</span>
            </div>
            <div class="pip-footer">
              <span id="pipExpLabel">F8 · 1/250s</span>
              <span id="pipAspectLabel">3:2</span>
            </div>
          </div>

          <!-- Fullscreen EVF Overlay -->
          <div class="evf-hud" id="evfHud">
            <div class="evf-frame-box">
              <div class="thirds-grid"></div>
              <div class="evf-center-reticle"></div>
            </div>
            <div class="evf-telemetry-bar" id="evfTelemetry"></div>
          </div>

          <!-- Bottom Solar & Time-Lapse Bar -->
          <div class="stage-bottom-bar">
            <button class="solar-play-btn" id="btnPlaySun" type="button" title="播放/暂停日照阴影演示">▶</button>
            <div class="solar-slider-wrap">
              <div class="solar-readout">
                <span><strong class="solar-time-strong" id="sunTimeText">14:45</strong> · <span id="sunDateText">2027-01-03</span></span>
                <span id="sunAngleText">太阳方位 218° · 仰角 18°</span>
              </div>
              <input id="sunSlider" type="range" min="7.2" max="17.8" step="0.05" value="14.75" aria-label="时间与太阳高度模拟滑块" />
            </div>
            <div class="solar-presets">
              <button class="mini-pill" data-sunpreset="morning" type="button">🌅 09:30</button>
              <button class="mini-pill gold" data-sunpreset="golden" type="button">⭐ 最佳时刻</button>
              <button class="mini-pill" data-sunpreset="noon" type="button">☀️ 12:15</button>
              <button class="mini-pill" data-sunpreset="sunset" type="button">🌇 16:45</button>
            </div>
          </div>
        </section>

        <!-- Right Optical & Photography Inspector -->
        <aside class="inspector-rail" aria-label="站位与光学参数分析">
          <div class="inspector-tabs" role="tablist">
            <button class="itab-btn active" data-itab="camera" type="button">📷 站位与参数</button>
            <button class="itab-btn" data-itab="optics" type="button">☀️ 光学与测验</button>
            <button class="itab-btn" data-itab="arch" type="button">🏛️ 结构与避坑</button>
          </div>
          <div class="inspector-body" id="inspectorBody"></div>
        </aside>
      </main>
    </div>
  `;
}

function getCurrentMonument() {
  return getMonumentById(state.monumentId);
}

function getCurrentStation() {
  const m = getCurrentMonument();
  return m.stations[state.stationIdx] || m.stations[0];
}

function renderCatalog() {
  const pillsEl = document.getElementById('filterPills');
  pillsEl.innerHTML = CATEGORY_FILTERS.map(
    (f) =>
      `<button class="filter-pill ${state.filter === f.id ? 'active' : ''}" data-filter="${f.id}" type="button">${f.label} (${f.count})</button>`
  ).join('');

  const listEl = document.getElementById('catalogList');
  const filtered = MONUMENTS.filter((m) => state.filter === 'all' || m.categories.includes(state.filter));
  listEl.innerHTML = filtered
    .map((m) => {
      const flag =
        m.photoPolicy === 'ban-interior'
          ? `<span class="mi-flag ban">殿内禁拍</span>`
          : m.photoPolicy === 'partial-scaffold'
          ? `<span class="mi-flag scaffold">2027围挡</span>`
          : `<span>${m.dayTag}</span>`;
      return `
        <button class="monument-item ${m.id === state.monumentId ? 'active' : ''}" data-monument="${m.id}" type="button">
          <div class="mi-top">
            <span class="mi-name">${m.shortName}</span>
            <span class="mi-score tier-${m.tier}">${m.score.toFixed(1)}</span>
          </div>
          <div class="mi-meta">
            <span>${m.city} · 朝${azimuthToCardinal(m.facingAz).split(' ')[0]}</span>
            ${flag}
          </div>
        </button>`;
    })
    .join('');
}

function syncHUD() {
  const m = getCurrentMonument();
  const st = getCurrentStation();
  const lens = LENS_KIT[state.lensId] || LENS_KIT.sigma1018;
  const fov = computeOpticalFOV(state.lensId, state.focalMm);
  const isEvf = state.viewMode === 'evf';

  document.getElementById('hudName').textContent = m.name;
  document.getElementById('hudScore').textContent = `${m.tier}级 · ${m.score.toFixed(1)}分`;
  document.getElementById('hudFacing').textContent = m.facingLabel;
  document.getElementById('hudSubline').textContent = `${m.dynasty} · ${m.archType}`;

  const wBtn = document.getElementById('btnWeather');
  wBtn.textContent = state.weather === 'overcast' ? '☁️ 阴天' : '☀️ 晴天';
  wBtn.classList.toggle('active', state.weather === 'overcast');

  const cBtn = document.getElementById('btnCutaway');
  cBtn.style.display = m.hasCutaway ? '' : 'none';
  cBtn.classList.toggle('active', state.cutaway);

  // Hide orbit-only tools inside clean optical EVF mode!
  const compassBtn = document.getElementById('btnCompass');
  const resetBtn = document.getElementById('btnResetOrbit');
  compassBtn.style.display = isEvf ? 'none' : '';
  resetBtn.style.display = isEvf ? 'none' : '';
  compassBtn.classList.toggle('active', state.showCompass);

  // Sync Solar Bar
  document.getElementById('sunTimeText').textContent = formatHour(state.hour);
  document.getElementById('sunDateText').textContent = m.date;
  document.getElementById('sunSlider').value = String(state.hour);
  document.getElementById('sunAngleText').textContent = m.isIndoorOnly
    ? '地下恒温展陈柔光'
    : `太阳 ${lastSunPos.azimuth}° (${azimuthToCardinal(lastSunPos.azimuth).split(' ')[0]}) · 仰角 ${lastSunPos.elevation}°`;

  // Sync View Mode buttons
  document.querySelectorAll('[data-viewmode]').forEach((b) => {
    b.classList.toggle('active', b.dataset.viewmode === state.viewMode);
  });

  // Sync PiP Bezel & EVF Telemetry (strict single-line compact labels)
  const pipEl = document.getElementById('pipOverlay');
  const evfEl = document.getElementById('evfHud');
  const isSplit = state.viewMode === 'split' && sceneMgr && sceneMgr.pipRect.w > 0;
  pipEl.classList.toggle('visible', isSplit);
  if (isSplit) {
    pipEl.style.left = `${sceneMgr.pipRect.x}px`;
    pipEl.style.top = `${sceneMgr.pipRect.y}px`;
    pipEl.style.width = `${sceneMgr.pipRect.w}px`;
    pipEl.style.height = `${sceneMgr.pipRect.h}px`;
    document.getElementById('pipLensLabel').textContent = `${fov.focal}mm (eq.${fov.eqFocal})`;
    document.getElementById('pipExpLabel').textContent = `${st.exposure.f} · ${st.exposure.shutter}`;
    document.getElementById('pipAspectLabel').textContent = state.lensId === 'iphone17pm' ? '4:3' : '3:2';
  }

  evfEl.classList.toggle('visible', isEvf);
  if (isEvf && lastCamStats) {
    document.getElementById('evfTelemetry').innerHTML = `
      <span class="hl">${lens.short} · ${fov.focal}mm(eq.${fov.eqFocal})</span>
      <span class="hl">${st.exposure.f} · ${st.exposure.shutter}</span>
      <span>${st.exposure.iso} · ${st.exposure.ev}</span>
      <span>距 ${lastCamStats.distanceM}m · 仰 ${lastCamStats.pitchDeg}° · 朝 ${lastCamStats.camHeadingDeg}°</span>
    `;
  }
}

function renderInspector() {
  const m = getCurrentMonument();
  const st = getCurrentStation();
  const lens = LENS_KIT[state.lensId] || LENS_KIT.sigma1018;
  const fov = computeOpticalFOV(state.lensId, state.focalMm);
  const safe = computeSafeShutter(state.lensId, state.focalMm);
  const lighting = evaluateLighting({
    sunAz: lastSunPos.azimuth,
    sunEl: lastSunPos.elevation,
    facadeAz: m.facingAz,
    weather: state.weather,
    isOmnidirectional: !!m.isOmnidirectional,
    isIndoorOnly: !!m.isIndoorOnly,
    eaveDepth: m.eaveDepth || 2.0,
  });
  const persp = evaluatePerspective(state.lensId, state.focalMm, lastCamStats ? lastCamStats.pitchDeg : 0);

  document.querySelectorAll('[data-itab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.itab === state.inspectorTab);
  });

  const body = document.getElementById('inspectorBody');

  if (state.inspectorTab === 'camera') {
    const isFixedFocal = lens.minFocal === lens.maxFocal;
    const iphonePresetsHtml =
      lens.presets
        ? `<div class="solar-presets" style="margin-top:4px;">${lens.presets
            .map(
              (pf) =>
                `<button class="mini-pill ${state.focalMm === pf ? 'gold' : ''}" data-presetfocal="${pf}" type="button">${pf}mm</button>`
            )
            .join('')}</div>`
        : '';

    body.innerHTML = `
      <div class="panel-block">
        <div class="block-label">
          <span>📍 推荐摄影机位（点击或直接在3D中点三脚架）</span>
          <span class="mono-val">${state.stationIdx + 1}/${m.stations.length}</span>
        </div>
        <div class="station-list">
          ${m.stations
            .map(
              (s, i) => `
            <button class="station-btn ${i === state.stationIdx ? 'active' : ''}" data-station="${i}" type="button">
              <div class="st-head">
                <span>${s.name}</span>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;">
                <span class="st-tag">${s.tag}</span>
                <span style="color:var(--muted);font-family:var(--mono);">${LENS_KIT[s.lens].short} · ${s.focal}mm</span>
              </div>
            </button>`
            )
            .join('')}
        </div>
      </div>

      <div class="panel-block">
        <div class="block-label">
          <span>🔭 镜头与焦段模拟（实时联动 3D 视场锥与取景器）</span>
        </div>
        <div class="lens-grid">
          ${Object.values(LENS_KIT)
            .map(
              (l) => `
            <button class="lens-btn ${state.lensId === l.id ? 'active' : ''}" data-lens="${l.id}" type="button">
              <span class="lens-name">${l.short}</span>
              <span class="lens-sub">${l.hasOSS ? '防抖 · ' : '无防抖 · '}${l.minFocal === l.maxFocal ? l.minFocal + 'mm定焦' : l.minFocal + '–' + l.maxFocal + 'mm'}</span>
            </button>`
            )
            .join('')}
        </div>

        <div class="control-row" style="margin-top:4px;">
          <div class="control-row-head">
            <span>焦段（水平视角 ${fov.hFov}° × 垂直 ${fov.vFov}°）</span>
            <span class="mono-val">${fov.focal}mm（等效 ${fov.eqFocal}mm）</span>
          </div>
          ${
            isFixedFocal
              ? `<div style="font-size:11px;color:var(--muted);">定焦大光圈镜头：固定 30mm（APS-C 等效 45mm），通过下方退距/微调站位构图</div>`
              : `<input id="focalSlider" type="range" min="${lens.minFocal}" max="${lens.maxFocal}" step="${lens.step}" value="${fov.focal}" aria-label="焦段调节" />`
          }
          ${iphonePresetsHtml}
        </div>
      </div>

      <div class="panel-block">
        <div class="block-label">
          <span>⚙️ 实拍曝光参数（Sony α6400 专属推荐）</span>
        </div>
        <div class="param-grid">
          <div class="param-cell"><span class="param-k">光圈</span><span class="param-v">${st.exposure.f}</span></div>
          <div class="param-cell"><span class="param-k">快门</span><span class="param-v">${st.exposure.shutter}</span></div>
          <div class="param-cell"><span class="param-k">感光度</span><span class="param-v">${st.exposure.iso}</span></div>
          <div class="param-cell"><span class="param-k">曝光补偿</span><span class="param-v">${st.exposure.ev}</span></div>
          <div class="param-cell"><span class="param-k">机位朝向</span><span class="param-v">${lastCamStats ? lastCamStats.camHeadingDeg + '°' : '—'}</span></div>
          <div class="param-cell"><span class="param-k">距主体/高</span><span class="param-v">${lastCamStats ? lastCamStats.distanceM + 'm / ' + lastCamStats.heightM + 'm' : '—'}</span></div>
        </div>
        <div style="font-size:11.5px;color:var(--muted);">对焦与测光：<strong style="color:var(--fg-soft);">${st.exposure.focus}</strong> · ${st.exposure.meter}</div>
        <div class="note-box ${safe.level === 'warn' ? 'warn' : 'jade'}">${safe.note}</div>
      </div>

      <div class="panel-block">
        <div class="block-label"><span>🎯 现场构图与拍摄建议</span></div>
        <div class="note-box">${st.advice}</div>
        <div style="font-size:12px;color:var(--gold);"><strong>前景/层次要点：</strong><span style="color:var(--fg-soft);">${st.foreground}</span></div>
      </div>

      <div class="panel-block">
        <div class="block-label">
          <span>🕹️ 自定义微调摄影师站位</span>
          <button class="mini-pill" id="btnResetNudge" type="button">归零复位</button>
        </div>
        <div class="control-row">
          <div class="control-row-head"><span>前后退距</span><span class="mono-val">${state.distOffset >= 0 ? '+' : ''}${state.distOffset} m</span></div>
          <input id="nudgeDist" type="range" min="-12" max="18" step="0.5" value="${state.distOffset}" />
        </div>
        <div class="control-row">
          <div class="control-row-head"><span>左右绕行偏角</span><span class="mono-val">${state.orbitOffsetDeg >= 0 ? '+' : ''}${state.orbitOffsetDeg}°</span></div>
          <input id="nudgeOrbit" type="range" min="-60" max="60" step="2" value="${state.orbitOffsetDeg}" />
        </div>
        <div class="control-row">
          <div class="control-row-head"><span>机位高度（蹲拍/高台）</span><span class="mono-val">${state.heightOffset >= 0 ? '+' : ''}${state.heightOffset} m</span></div>
          <input id="nudgeHeight" type="range" min="-1.2" max="6" step="0.2" value="${state.heightOffset}" />
        </div>
        <div class="control-row">
          <div class="control-row-head"><span>镜头俯仰微调</span><span class="mono-val">${state.pitchOffsetDeg >= 0 ? '+' : ''}${state.pitchOffsetDeg}°</span></div>
          <input id="nudgePitch" type="range" min="-20" max="25" step="1" value="${state.pitchOffsetDeg}" />
        </div>
      </div>
    `;
  } else if (state.inspectorTab === 'optics') {
    const answered = state.quizAnswers[m.id];
    body.innerHTML = `
      <div class="panel-block">
        <div class="block-label"><span>☀️ 当前时刻太阳 × 建筑坐向光学诊断</span></div>
        <div class="note-box ${lighting.tone}">
          <div style="font-weight:800;font-size:13.5px;margin-bottom:4px;">${lighting.verdict}</div>
          <div>${lighting.summary}</div>
        </div>
        <div class="param-grid">
          <div class="param-cell"><span class="param-k">建筑朝向</span><span class="param-v">${m.facingAz}°</span></div>
          <div class="param-cell"><span class="param-k">太阳方位</span><span class="param-v">${lastSunPos.azimuth}°</span></div>
          <div class="param-cell"><span class="param-k">太阳仰角</span><span class="param-v">${lastSunPos.elevation}°</span></div>
        </div>
        <div class="note-box">
          <strong>出檐投影分析（出檐 ${m.eaveDepth}m）：</strong>${lighting.eaveNote}
        </div>
        <div style="font-size:12px;color:var(--muted);">推荐黄金拍摄窗：<strong style="color:var(--gold);">${m.goldenWindow}</strong></div>
      </div>

      <div class="panel-block">
        <div class="block-label"><span>📐 透视畸变与相机仰角分析</span></div>
        <div class="note-box ${persp.tone}">
          <div style="font-weight:700;margin-bottom:3px;">${persp.title}</div>
          <div>${persp.detail}</div>
        </div>
      </div>

      <div class="panel-block">
        <div class="block-label"><span>🎓 互动摄影实战测验（学习模式）</span></div>
        <div style="font-weight:700;font-size:13px;color:var(--fg);">${m.quiz.question}</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${m.quiz.options
            .map((opt, idx) => {
              let cls = '';
              if (answered !== undefined) {
                if (idx === m.quiz.correctIndex) cls = 'correct';
                else if (idx === answered) cls = 'wrong';
              }
              return `<button class="quiz-opt ${cls}" data-quizopt="${idx}" type="button">${opt}</button>`;
            })
            .join('')}
        </div>
        ${
          answered !== undefined
            ? `<div class="note-box ${answered === m.quiz.correctIndex ? 'success' : 'gold'}">
                <strong>${answered === m.quiz.correctIndex ? '✅ 回答正确！' : '💡 关键解析：'}</strong>${m.quiz.explanation}
              </div>`
            : ''
        }
        <button class="demo-btn" id="btnDemoOptimal" type="button">🎬 一键演示本题最佳光位与机位</button>
      </div>
    `;
  } else {
    body.innerHTML = `
      <div class="panel-block">
        <div class="block-label"><span>⚠️ 2027.01 现场拍摄规定与围挡实况</span></div>
        <div class="note-box ${m.photoPolicy === 'ban-interior' ? 'danger' : m.photoPolicy === 'partial-scaffold' ? 'gold' : 'jade'}">
          ${m.alertText}
        </div>
      </div>

      <div class="panel-block">
        <div class="block-label"><span>🏛️ 建筑形制与三维建模档案</span></div>
        <div class="spec-list">
          <div class="spec-row"><span class="spec-k">建造年代</span><span class="spec-v">${m.dynasty}</span></div>
          <div class="spec-row"><span class="spec-k">建筑形制</span><span class="spec-v">${m.archType}</span></div>
          <div class="spec-row"><span class="spec-k">精确坐向</span><span class="spec-v">${m.facingLabel}</span></div>
          <div class="spec-row"><span class="spec-k">经纬度</span><span class="spec-v" style="font-family:var(--mono);">${m.lat.toFixed(3)}°N, ${m.lon.toFixed(3)}°E</span></div>
          <div class="spec-row"><span class="spec-k">出檐深度</span><span class="spec-v" style="font-family:var(--mono);">${m.eaveDepth} m</span></div>
          <div class="spec-row"><span class="spec-k">摄影价值</span><span class="spec-v" style="color:var(--gold);">${m.tier} 级 · ${m.score.toFixed(1)} / 10</span></div>
        </div>
        <div class="note-box" style="margin-top:4px;">${m.dimensions}</div>
      </div>

      <div class="panel-block">
        <div class="block-label"><span>🧳 冬季极寒实拍护身铁律</span></div>
        <div class="note-box">
          • <strong>α6400 电池保暖</strong>：备用 NP-FW50 贴身内袋，主电掉至 20% 立即更换。<br/>
          • <strong>室外防结露</strong>：进暖气房/包车前先装进 Ziploc 密封袋挤出空气再进室内。<br/>
          • <strong>相机零悬空</strong>：悬空寺/佛光寺高阶/小西天上下台阶先收机入包，护膝系紧。
        </div>
      </div>
    `;
  }

  bindInspectorInputs();
}

function bindInspectorInputs() {
  const focalSlider = document.getElementById('focalSlider');
  if (focalSlider) {
    focalSlider.addEventListener('input', (e) => {
      state.focalMm = Number(e.target.value);
      applyCameraUpdate();
      // Keep slider smooth without full DOM rebuild on every drag tick
      syncHUD();
      const valSpan = focalSlider.previousElementSibling?.querySelector('.mono-val');
      const fov = computeOpticalFOV(state.lensId, state.focalMm);
      if (valSpan) valSpan.textContent = `${fov.focal}mm（等效 ${fov.eqFocal}mm）`;
    });
    focalSlider.addEventListener('change', () => renderInspector());
  }

  const bindNudge = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', (e) => {
      state[key] = Number(e.target.value);
      applyCameraUpdate();
      syncHUD();
      const valSpan = el.previousElementSibling?.querySelector('.mono-val');
      if (valSpan) {
        const unit = key.includes('Deg') ? '°' : ' m';
        valSpan.textContent = `${state[key] >= 0 ? '+' : ''}${state[key]}${unit}`;
      }
    });
  };
  bindNudge('nudgeDist', 'distOffset');
  bindNudge('nudgeOrbit', 'orbitOffsetDeg');
  bindNudge('nudgeHeight', 'heightOffset');
  bindNudge('nudgePitch', 'pitchOffsetDeg');

  const resetBtn = document.getElementById('btnResetNudge');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.distOffset = 0;
      state.orbitOffsetDeg = 0;
      state.heightOffset = 0;
      state.pitchOffsetDeg = 0;
      applyCameraUpdate();
      syncHUD();
      renderInspector();
    });
  }

  const demoBtn = document.getElementById('btnDemoOptimal');
  if (demoBtn) {
    demoBtn.addEventListener('click', () => {
      const m = getCurrentMonument();
      state.playingSun = false;
      document.getElementById('btnPlaySun').textContent = '▶';
      state.hour = m.quiz.demoHour ?? m.defaultHour;
      state.weather = m.defaultWeather;
      selectStation(m.quiz.demoStationIdx ?? 0, false);
      applySunUpdate();
      syncHUD();
      renderInspector();
    });
  }
}

function applySunUpdate() {
  lastSunPos = sceneMgr.updateSun(state.hour, state.weather);
}

function applyCameraUpdate() {
  const st = getCurrentStation();
  lastCamStats = sceneMgr.updatePhotoCamera({
    station: st,
    stationIdx: state.stationIdx,
    lensId: state.lensId,
    focalMm: state.focalMm,
    distOffset: state.distOffset,
    orbitOffsetDeg: state.orbitOffsetDeg,
    heightOffset: state.heightOffset,
    pitchOffsetDeg: state.pitchOffsetDeg,
  });
}

function selectMonument(id) {
  const m = getMonumentById(id);
  state.monumentId = m.id;
  state.stationIdx = 0;
  state.hour = m.defaultHour;
  state.weather = m.defaultWeather;
  state.cutaway = !!m.defaultCutaway;
  state.lensId = m.stations[0].lens;
  state.focalMm = m.stations[0].focal;
  state.distOffset = 0;
  state.orbitOffsetDeg = 0;
  state.heightOffset = 0;
  state.pitchOffsetDeg = 0;
  state.mobileCatalogOpen = false;
  syncMobileDrawer();

  sceneMgr.loadMonument(m, state.cutaway);
  applySunUpdate();
  applyCameraUpdate();
  renderCatalog();
  syncHUD();
  renderInspector();
}

function selectStation(idx, rerender = true) {
  const m = getCurrentMonument();
  const safeIdx = Math.max(0, Math.min(m.stations.length - 1, idx));
  state.stationIdx = safeIdx;
  const st = m.stations[safeIdx];
  state.lensId = st.lens;
  state.focalMm = st.focal;
  state.distOffset = 0;
  state.orbitOffsetDeg = 0;
  state.heightOffset = 0;
  state.pitchOffsetDeg = 0;

  // Auto-toggle cutaway cleanly if station is an interior Xiaoxitian/Shuanglin/Beiqi view in sandbox
  if (m.hasCutaway && (st.id === 'sl-1' || st.id === 'sl-2' || st.id.startsWith('bq-'))) {
    state.cutaway = true;
    sceneMgr.applyCutaway(true);
  }

  applyCameraUpdate();
  syncHUD();
  if (rerender) renderInspector();
}

function syncMobileDrawer() {
  document.getElementById('catalogRail').classList.toggle('open', state.mobileCatalogOpen);
  document.getElementById('mobileBackdrop').classList.toggle('open', state.mobileCatalogOpen);
}

function stepSunAnimation(ts) {
  if (!state.playingSun) return;
  if (!lastSunTick) lastSunTick = ts;
  const dt = Math.min(0.1, (ts - lastSunTick) / 1000);
  lastSunTick = ts;

  state.hour += dt * 1.15;
  if (state.hour > 17.75) state.hour = 7.4;

  applySunUpdate();
  syncHUD();
  if (state.inspectorTab === 'optics') {
    renderInspector();
  }
  sunAnimFrame = requestAnimationFrame(stepSunAnimation);
}

function bindGlobalEvents() {
  document.addEventListener('click', (e) => {
    const fBtn = e.target.closest('[data-filter]');
    if (fBtn) {
      state.filter = fBtn.dataset.filter;
      renderCatalog();
      return;
    }

    const mBtn = e.target.closest('[data-monument]');
    if (mBtn) {
      selectMonument(mBtn.dataset.monument);
      return;
    }

    const vmBtn = e.target.closest('[data-viewmode]');
    if (vmBtn) {
      state.viewMode = vmBtn.dataset.viewmode;
      sceneMgr.setViewMode(state.viewMode);
      // Force one render so pipRect updates immediately
      sceneMgr.renderFrame();
      syncHUD();
      return;
    }

    const itBtn = e.target.closest('[data-itab]');
    if (itBtn) {
      state.inspectorTab = itBtn.dataset.itab;
      renderInspector();
      return;
    }

    const stBtn = e.target.closest('[data-station]');
    if (stBtn) {
      selectStation(Number(stBtn.dataset.station));
      return;
    }

    const lensBtn = e.target.closest('[data-lens]');
    if (lensBtn) {
      const nextLens = LENS_KIT[lensBtn.dataset.lens];
      if (nextLens) {
        state.lensId = nextLens.id;
        state.focalMm = nextLens.defaultFocal;
        applyCameraUpdate();
        sceneMgr.renderFrame();
        syncHUD();
        renderInspector();
      }
      return;
    }

    const pfBtn = e.target.closest('[data-presetfocal]');
    if (pfBtn) {
      state.focalMm = Number(pfBtn.dataset.presetfocal);
      applyCameraUpdate();
      syncHUD();
      renderInspector();
      return;
    }

    const spBtn = e.target.closest('[data-sunpreset]');
    if (spBtn) {
      const m = getCurrentMonument();
      const map = {
        morning: 9.5,
        golden: m.defaultHour,
        noon: 12.25,
        sunset: 16.75,
      };
      state.playingSun = false;
      document.getElementById('btnPlaySun').textContent = '▶';
      state.hour = map[spBtn.dataset.sunpreset] ?? m.defaultHour;
      applySunUpdate();
      syncHUD();
      if (state.inspectorTab === 'optics') renderInspector();
      return;
    }

    const qBtn = e.target.closest('[data-quizopt]');
    if (qBtn) {
      state.quizAnswers[state.monumentId] = Number(qBtn.dataset.quizopt);
      renderInspector();
      return;
    }
  });

  document.getElementById('btnWeather').addEventListener('click', () => {
    state.weather = state.weather === 'overcast' ? 'sunny' : 'overcast';
    applySunUpdate();
    syncHUD();
    if (state.inspectorTab === 'optics') renderInspector();
  });

  document.getElementById('btnCutaway').addEventListener('click', () => {
    state.cutaway = !state.cutaway;
    sceneMgr.applyCutaway(state.cutaway);
    syncHUD();
  });

  document.getElementById('btnCompass').addEventListener('click', () => {
    state.showCompass = !state.showCompass;
    sceneMgr.setShowCompass(state.showCompass);
    syncHUD();
  });

  document.getElementById('btnResetOrbit').addEventListener('click', () => {
    sceneMgr.resetSandboxView();
  });

  document.getElementById('pipOverlay').addEventListener('click', () => {
    state.viewMode = 'evf';
    sceneMgr.setViewMode('evf');
    sceneMgr.renderFrame();
    syncHUD();
  });

  document.getElementById('sunSlider').addEventListener('input', (e) => {
    state.playingSun = false;
    document.getElementById('btnPlaySun').textContent = '▶';
    state.hour = Number(e.target.value);
    applySunUpdate();
    syncHUD();
    if (state.inspectorTab === 'optics') renderInspector();
  });

  document.getElementById('btnPlaySun').addEventListener('click', () => {
    state.playingSun = !state.playingSun;
    document.getElementById('btnPlaySun').textContent = state.playingSun ? '⏸' : '▶';
    if (state.playingSun) {
      lastSunTick = 0;
      sunAnimFrame = requestAnimationFrame(stepSunAnimation);
    } else if (sunAnimFrame) {
      cancelAnimationFrame(sunAnimFrame);
    }
  });

  document.getElementById('btnMobileCatalog').addEventListener('click', () => {
    state.mobileCatalogOpen = !state.mobileCatalogOpen;
    syncMobileDrawer();
  });
  document.getElementById('btnCloseCatalog').addEventListener('click', () => {
    state.mobileCatalogOpen = false;
    syncMobileDrawer();
  });
  document.getElementById('mobileBackdrop').addEventListener('click', () => {
    state.mobileCatalogOpen = false;
    syncMobileDrawer();
  });

  window.addEventListener('resize', () => {
    if (sceneMgr) {
      sceneMgr.resize();
      sceneMgr.renderFrame();
      syncHUD();
    }
  });
}

function init() {
  buildShell();
  const mount = document.getElementById('canvasMount');
  sceneMgr = new SceneManager(mount, (pickedStationIdx) => {
    selectStation(pickedStationIdx);
  });

  bindGlobalEvents();
  selectMonument(MONUMENTS[0].id);

  // Ensure PiP overlay aligns cleanly right after first rendered frame
  requestAnimationFrame(() => {
    sceneMgr.renderFrame();
    syncHUD();
  });

  // Expose read-only QA diagnostic helper so browser verification can audit all 21 models & all stations!
  window.__STUDIO_QA__ = {
    listMonuments: () => MONUMENTS.map((m) => ({ id: m.id, name: m.shortName, stations: m.stations.length, facingAz: m.facingAz })),
    selectMonument,
    selectStation,
    setViewMode: (mode) => {
      state.viewMode = mode;
      sceneMgr.setViewMode(mode);
      sceneMgr.renderFrame();
      syncHUD();
    },
    setHour: (h) => {
      state.hour = h;
      applySunUpdate();
      sceneMgr.renderFrame();
      syncHUD();
    },
    setLensFocal: (lensId, focalMm) => {
      state.lensId = lensId;
      state.focalMm = focalMm;
      applyCameraUpdate();
      sceneMgr.renderFrame();
      syncHUD();
    },
    getMetrics: () => ({
      monumentId: state.monumentId,
      stationIdx: state.stationIdx,
      viewMode: state.viewMode,
      hour: state.hour,
      sun: lastSunPos,
      cam: lastCamStats,
      framing: sceneMgr.verifyCurrentFraming(),
    }),
  };
}

init();
