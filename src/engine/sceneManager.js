import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildMonumentModel } from './archBuilder.js';
import { getPBRMaterials } from './pbrMaterials.js';
import { AtmosphereSystem } from './atmosphere.js';
import { computeSunPosition, computeSunArc, sunToVector3 } from './solar.js';
import { computeOpticalFOV } from './optics.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Interactive 3D Photography Scene Manager (v2.0 — Physical Sky + PMREM IBL + PBR Shadows)
 */
export class SceneManager {
  constructor(container, onStationPick) {
    this.container = container;
    this.onStationPick = onStationPick;

    this.scene = new THREE.Scene();

    // Sandbox Orbit Camera
    this.sandboxCam = new THREE.PerspectiveCamera(45, 1.5, 0.5, 1200);
    this.sandboxCam.position.set(34, 24, 42);

    // Real Optical Photographer Camera (driven by exact APS-C / iPhone lens FOV!)
    this.photoCam = new THREE.PerspectiveCamera(60, 1.5, 0.25, 1200);

    // Renderer with ACES Filmic cinematic tone mapping & soft shadows
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    // Pre-initialize band-limited PBR materials with maximum hardware anisotropic filtering (up to 16x)
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy ? this.renderer.capabilities.getMaxAnisotropy() : 16;
    getPBRMaterials(maxAniso);

    // Physical Sky + PMREM IBL + Shanxi Mountain Horizon
    this.atmosphere = new AtmosphereSystem(this.scene, this.renderer);

    // OrbitControls for sandbox view
    this.controls = new OrbitControls(this.sandboxCam, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.492;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 155;

    // Scene Layers
    this.groundGroup = new THREE.Group();
    this.compassGroup = new THREE.Group();
    this.sunGroup = new THREE.Group();
    this.monumentWrapper = new THREE.Group();
    this.markersGroup = new THREE.Group();
    this.scene.add(this.groundGroup, this.compassGroup, this.sunGroup, this.monumentWrapper, this.markersGroup);

    // Physical Sunlight + Warm Courtyard Stone Bounce Fill
    this.hemiLight = new THREE.HemisphereLight(0xd6e8ff, 0xbfa688, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 3.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 240;
    const d = 64;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x9bbce6, 0.35);
    this.fillLight.position.set(-40, 28, -30);
    this.scene.add(this.fillLight);

    // Warm upward stone courtyard bounce illuminating deep under-eave carved dougong & rafters!
    this.bounceLight = new THREE.DirectionalLight(0xffdfb0, 0.65);
    this.bounceLight.position.set(16, -24, 34);
    this.scene.add(this.bounceLight);

    // State
    this.viewMode = 'split';
    this.showCompass = true;
    this.cutaway = false;
    this.monument = null;
    this.monumentRotY = 0;
    this.tripodMeshes = [];
    this.frustumHelper = null;
    this.weathervaneObj = null;
    this.pipRect = { x: 0, y: 0, w: 0, h: 0 };

    this.lerpActive = false;
    this.lerpCamPos = new THREE.Vector3();
    this.lerpTarget = new THREE.Vector3();

    this.buildEnvironment();
    this.bindEvents();
    this.resize();
    this.animate();
  }

  buildEnvironment() {
    const mats = getPBRMaterials();

    // High-resolution PBR flagged stone courtyard ground extending seamlessly to mountain foothills!
    const groundGeo = new THREE.CircleGeometry(155, 64);
    const ground = new THREE.Mesh(groundGeo, mats.groundStone);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.groundGroup.add(ground);

    // Subtle concentric distance scale rings (10m, 20m, 35m, 55m)
    [10, 20, 35, 55].forEach((r) => {
      const ringGeo = new THREE.RingGeometry(r - 0.07, r + 0.07, 72);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xc2b59f,
        transparent: true,
        opacity: r === 20 ? 0.28 : 0.16,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.03;
      this.compassGroup.add(ring);
    });

    // Cardinal Compass Axes & Labels (N = -Z, E = +X, S = +Z, W = -X)
    const addLabel = (text, x, z, color = '#e8dfc8') => {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 80;
      const ctx = c.getContext('2d');
      ctx.fillStyle = 'rgba(20, 17, 14, 0.78)';
      ctx.beginPath();
      ctx.roundRect(8, 10, 144, 60, 12);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 80, 42);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
      sp.position.set(x, 1.4, z);
      sp.scale.set(7.2, 3.6, 1);
      this.compassGroup.add(sp);
    };

    addLabel('北 N', 0, -58, '#e07a5f');
    addLabel('南 S', 0, 58, '#e8b55a');
    addLabel('东 E', 58, 0, '#62bfb1');
    addLabel('西 W', -58, 0, '#d8cfc0');

    // Thin cardinal axis lines
    const axMat = new THREE.LineBasicMaterial({ color: 0x6a6155, transparent: true, opacity: 0.32 });
    const nsGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.04, -55), new THREE.Vector3(0, 0.04, 55)]);
    const ewGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-55, 0.04, 0), new THREE.Vector3(55, 0.04, 0)]);
    this.compassGroup.add(new THREE.Line(nsGeo, axMat), new THREE.Line(ewGeo, axMat));

    // Sun visual orb + sunbeam direction vector line
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xffe08a })
    );
    sunOrb.name = 'sunOrb';
    const sunRayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 30, 0), new THREE.Vector3(0, 4, 0)]);
    const sunRay = new THREE.Line(
      sunRayGeo,
      new THREE.LineDashedMaterial({ color: 0xf4c358, dashSize: 2.2, gapSize: 1.4, transparent: true, opacity: 0.72 })
    );
    sunRay.name = 'sunRay';
    this.sunGroup.add(sunOrb, sunRay);
  }

  bindEvents() {
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._downPos = { x: 0, y: 0 };

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this._downPos = { x: e.clientX, y: e.clientY };
      this.lerpActive = false; // stop auto-fly if user grabs scene
    });

    dom.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - this._downPos.x, e.clientY - this._downPos.y);
      if (dist > 6 || this.viewMode === 'evf') return;

      const rect = dom.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      // Check if user clicked inside PiP inset -> ignore raycast (handled by PiP HTML button)
      if (
        this.viewMode === 'split' &&
        px >= this.pipRect.x &&
        px <= this.pipRect.x + this.pipRect.w &&
        py >= this.pipRect.y &&
        py <= this.pipRect.y + this.pipRect.h
      ) {
        return;
      }

      this.pointer.x = (px / rect.width) * 2 - 1;
      this.pointer.y = -(py / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.sandboxCam);
      const hits = this.raycaster.intersectObjects(this.tripodMeshes, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj && obj.userData.stationIndex === undefined) {
          obj = obj.parent;
        }
        if (obj && obj.userData.stationIndex !== undefined && this.onStationPick) {
          this.onStationPick(obj.userData.stationIndex);
        }
      }
    });

    window.addEventListener('resize', () => this.resize());
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.container);
    }
  }

  /**
   * Transform a local building-frame coordinate [x, y, z] into world coordinate according to facingAz
   */
  localToWorld(arr) {
    const v = new THREE.Vector3(arr[0], arr[1], arr[2]);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.monumentRotY);
    return v;
  }

  /**
   * Load a new monument into the 3D scene
   */
  loadMonument(monument, cutaway = false) {
    this.monument = monument;
    this.cutaway = cutaway;
    this.monumentRotY = (180 - monument.facingAz) * DEG2RAD;

    // Clear previous monument
    while (this.monumentWrapper.children.length > 0) {
      this.monumentWrapper.remove(this.monumentWrapper.children[0]);
    }
    this.weathervaneObj = null;

    // Build and rotate monument to true geographic facing azimuth!
    const model = buildMonumentModel(monument);
    model.rotation.y = this.monumentRotY;
    model.traverse((c) => {
      if (c.userData.isWeathervane) this.weathervaneObj = c;
    });
    this.monumentWrapper.add(model);

    // Building Facade Facing Vector Arrow on ground (cyan arrow pointing outward from front facade)
    const dirVec = this.localToWorld([0, 0, 1]).normalize();
    const facingArrow = new THREE.ArrowHelper(dirVec, new THREE.Vector3(0, 0.35, 0), 22, 0x45b8a8, 3.2, 2.0);
    facingArrow.name = 'facingArrow';
    this.monumentWrapper.add(facingArrow);

    this.applyCutaway(cutaway);
    this.rebuildSunArc(monument);
    this.rebuildStationMarkers(monument, 0);

    // Smoothly frame sandbox camera rotated into monument's world orientation
    const camWorld = this.localToWorld(monument.sandboxCam.pos);
    const tgtWorld = this.localToWorld(monument.sandboxCam.target);
    this.lerpCamPos.copy(camWorld);
    this.lerpTarget.copy(tgtWorld);
    this.lerpActive = true;
  }

  applyCutaway(enabled) {
    this.cutaway = enabled;
    this.monumentWrapper.traverse((c) => {
      if (c.userData.cutawayHide) {
        c.visible = !enabled;
      }
    });
  }

  rebuildSunArc(monument) {
    const oldArc = this.sunGroup.getObjectByName('sunArcLine');
    if (oldArc) this.sunGroup.remove(oldArc);

    const { points } = computeSunArc(monument.lat, monument.lon, monument.date, 78);
    if (points.length < 2) return;

    const pts = points.map((p) => new THREE.Vector3(p.x, p.y, p.z));
    const arcGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const arcLine = new THREE.Line(
      arcGeo,
      new THREE.LineDashedMaterial({ color: 0xdca54a, dashSize: 2.5, gapSize: 1.5, transparent: true, opacity: 0.62 })
    );
    arcLine.computeLineDistances();
    arcLine.name = 'sunArcLine';
    this.sunGroup.add(arcLine);
  }

  /**
   * Update live astronomical sun light, sky tone, shadows & weather
   */
  updateSun(hour, weather = 'sunny') {
    if (!this.monument) return { azimuth: 180, elevation: 25 };

    const sun = computeSunPosition(this.monument.lat, this.monument.lon, this.monument.date, hour);
    const vec = sunToVector3(sun.azimuth, Math.max(sun.elevation, -4), 78);

    const orb = this.sunGroup.getObjectByName('sunOrb');
    const ray = this.sunGroup.getObjectByName('sunRay');
    if (orb) {
      orb.position.set(vec.x, Math.max(vec.y, -2), vec.z);
      orb.visible = sun.elevation > -2 && weather !== 'overcast' && !this.monument.isIndoorOnly;
    }
    if (ray) {
      const posAttr = ray.geometry.attributes.position;
      posAttr.setXYZ(0, vec.x, Math.max(vec.y, 1), vec.z);
      posAttr.setXYZ(1, 0, 4, 0);
      posAttr.needsUpdate = true;
      ray.computeLineDistances();
      ray.visible = sun.elevation > 0.5 && weather !== 'overcast' && !this.monument.isIndoorOnly;
    }

    // Update Physical Sky + PMREM IBL reflections + 360° mountain horizon
    this.atmosphere.update({
      sunVec: vec,
      sunEl: sun.elevation,
      weather,
      isIndoorOnly: !!this.monument.isIndoorOnly,
    });

    // Physically calibrated sunlight + warm courtyard stone bounce
    if (this.monument.isIndoorOnly) {
      this.sunLight.intensity = 0.2;
      this.hemiLight.intensity = 0.7;
      this.fillLight.intensity = 0.35;
      this.bounceLight.intensity = 0.3;
    } else if (weather === 'overcast') {
      const dayFactor = THREE.MathUtils.clamp((sun.elevation + 3) / 14, 0.2, 1);
      this.sunLight.position.set(vec.x, Math.max(vec.y, 24), vec.z);
      this.sunLight.color.setHex(0xe8eff8);
      this.sunLight.intensity = 0.8 * dayFactor;
      this.hemiLight.color.setHex(0xdce5f0);
      this.hemiLight.groundColor.setHex(0xb8a58e);
      this.hemiLight.intensity = 1.35 * dayFactor;
      this.fillLight.intensity = 0.45 * dayFactor;
      this.bounceLight.intensity = 0.55 * dayFactor;
    } else if (sun.elevation <= 0.2) {
      // Blue hour twilight!
      const blueFactor = THREE.MathUtils.clamp((sun.elevation + 6) / 6, 0.25, 1);
      this.sunLight.position.set(vec.x, 8, vec.z);
      this.sunLight.color.setHex(0x88ade8);
      this.sunLight.intensity = 0.55 * blueFactor;
      this.hemiLight.color.setHex(0x6d92cf);
      this.hemiLight.groundColor.setHex(0x4f4438);
      this.hemiLight.intensity = 0.75 * blueFactor;
      this.fillLight.intensity = 0.25;
      this.bounceLight.intensity = 0.25 * blueFactor;
    } else {
      // Crisp Shanxi winter sunlight (rich amber-gold under 16°, bright clean winter white higher)
      const goldenT = THREE.MathUtils.clamp(sun.elevation / 18, 0, 1);
      const sunCol = new THREE.Color(0xff9a44).lerp(new THREE.Color(0xfff5e4), goldenT);
      this.sunLight.position.set(vec.x, Math.max(vec.y, 5), vec.z);
      this.sunLight.color.copy(sunCol);
      this.sunLight.intensity = THREE.MathUtils.lerp(2.45, 3.35, goldenT);
      this.hemiLight.color.setHex(0xcbe2ff);
      this.hemiLight.groundColor.setHex(0xbfa78a);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.62, 0.88, goldenT);
      this.fillLight.intensity = 0.35;
      this.bounceLight.position.set(vec.x * 0.45, -24, vec.z * 0.45);
      this.bounceLight.intensity = THREE.MathUtils.lerp(0.55, 0.78, goldenT);
    }

    return sun;
  }

  /**
   * Build interactive 3D camera tripod pins for all shooting stations
   */
  rebuildStationMarkers(monument, activeIndex = 0) {
    while (this.markersGroup.children.length > 0) {
      this.markersGroup.remove(this.markersGroup.children[0]);
    }
    this.tripodMeshes = [];
    this.frustumHelper = null;

    monument.stations.forEach((st, idx) => {
      const isActive = idx === activeIndex;
      const worldPos = this.localToWorld(st.pos);
      const worldTgt = this.localToWorld(st.target);

      const pin = new THREE.Group();
      pin.userData.stationIndex = idx;

      // Tripod head camera icon + glowing ground beacon
      const ringMat = new THREE.MeshBasicMaterial({
        color: isActive ? 0xe05d3a : 0x4db5a6,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.05, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      pin.add(ring);

      // Vertical tripod stem up to camera height
      const legH = Math.max(0.5, st.pos[1]);
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.14, legH, 8),
        new THREE.MeshStandardMaterial({ color: isActive ? 0xe05d3a : 0x8a959c, roughness: 0.4 })
      );
      stem.position.y = legH / 2;
      pin.add(stem);

      // Camera body block oriented toward target
      const camHead = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.48, 0.52),
        new THREE.MeshStandardMaterial({ color: isActive ? 0xff7043 : 0x3b444b, roughness: 0.35 })
      );
      camHead.position.y = legH;
      pin.add(camHead);

      // Number badge sprite
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 96;
      const ctx = c.getContext('2d');
      ctx.fillStyle = isActive ? '#c84b2c' : '#1b262c';
      ctx.beginPath();
      ctx.arc(48, 48, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isActive ? '#ffe099' : '#65c4b6';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), 48, 50);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
      badge.position.y = legH + 1.45;
      badge.scale.set(2.2, 2.2, 1);
      pin.add(badge);

      pin.position.set(worldPos.x, 0, worldPos.z);
      pin.lookAt(worldTgt.x, 0, worldTgt.z);
      this.markersGroup.add(pin);
      this.tripodMeshes.push(pin);
    });
  }

  /**
   * Position the live optical camera (α6400 / iPhone) and rebuild its volumetric 3D FOV frustum pyramid!
   */
  updatePhotoCamera({ station, stationIdx, lensId, focalMm, distOffset = 0, orbitOffsetDeg = 0, heightOffset = 0, pitchOffsetDeg = 0 }) {
    if (!this.monument || !station) return null;

    // Start from local station coordinates & apply interactive custom photographer adjustments!
    const basePos = new THREE.Vector3(...station.pos);
    const baseTgt = new THREE.Vector3(...station.target);

    // Offset vector from target to camera in horizontal XZ plane
    const offset = new THREE.Vector3().subVectors(basePos, baseTgt);
    const horizLen = Math.hypot(offset.x, offset.z) || 1;
    const newHorizLen = Math.max(2.2, horizLen + distOffset);
    const scaleH = newHorizLen / horizLen;
    offset.x *= scaleH;
    offset.z *= scaleH;

    // Rotate photographer horizontally around target by orbitOffsetDeg
    if (orbitOffsetDeg !== 0) {
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), orbitOffsetDeg * DEG2RAD);
    }

    const adjLocalPos = new THREE.Vector3(
      baseTgt.x + offset.x,
      Math.max(0.45, basePos.y + heightOffset),
      baseTgt.z + offset.z
    );

    // Apply pitch tilt offset by shifting vertical target
    const horizDist = Math.hypot(adjLocalPos.x - baseTgt.x, adjLocalPos.z - baseTgt.z) || 1;
    const basePitchRad = Math.atan2(baseTgt.y - adjLocalPos.y, horizDist);
    const finalPitchRad = THREE.MathUtils.clamp(basePitchRad + pitchOffsetDeg * DEG2RAD, -1.05, 1.15);
    const adjLocalTgt = new THREE.Vector3(
      baseTgt.x,
      adjLocalPos.y + Math.tan(finalPitchRad) * horizDist,
      baseTgt.z
    );

    const worldPos = this.localToWorld([adjLocalPos.x, adjLocalPos.y, adjLocalPos.z]);
    const worldTgt = this.localToWorld([adjLocalTgt.x, adjLocalTgt.y, adjLocalTgt.z]);

    const { vFov, hFov, aspect, eqFocal } = computeOpticalFOV(lensId, focalMm);
    this.photoCam.fov = vFov;
    this.photoCam.aspect = aspect;
    this.photoCam.position.copy(worldPos);
    this.photoCam.lookAt(worldTgt);
    this.photoCam.updateProjectionMatrix();
    this.photoCam.updateMatrixWorld();

    // Update active tripod visual position & rebuild 3D FOV Frustum pyramid
    this.rebuildStationMarkers(this.monument, stationIdx);
    const activePin = this.tripodMeshes[stationIdx];
    if (activePin) {
      activePin.position.set(worldPos.x, 0, worldPos.z);
    }

    // Build crisp 3D Camera FOV Frustum Cone extending to the subject distance
    const frustumLen = Math.min(44, Math.max(6, worldPos.distanceTo(worldTgt)));
    const halfH = Math.tan((vFov * DEG2RAD) / 2) * frustumLen;
    const halfW = halfH * aspect;

    const cornersLocal = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-halfW, halfH, -frustumLen),
      new THREE.Vector3(halfW, halfH, -frustumLen),
      new THREE.Vector3(halfW, -halfH, -frustumLen),
      new THREE.Vector3(-halfW, -halfH, -frustumLen),
    ];

    const linePairs = [
      0, 1, 0, 2, 0, 3, 0, 4,
      1, 2, 2, 3, 3, 4, 4, 1,
    ];
    const verts = [];
    for (const i of linePairs) {
      const c = cornersLocal[i];
      verts.push(c.x, c.y, c.z);
    }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    const fLines = new THREE.LineSegments(
      fGeo,
      new THREE.LineBasicMaterial({ color: 0xf4b958, transparent: true, opacity: 0.85 })
    );
    fLines.position.copy(worldPos);
    fLines.quaternion.copy(this.photoCam.quaternion);
    this.frustumHelper = fLines;
    this.markersGroup.add(fLines);

    // Compute actual compass heading of camera look direction (0=N, 90=E, 180=S, 270=W)
    const lookDir = new THREE.Vector3().subVectors(worldTgt, worldPos).normalize();
    let camHeadingDeg = Math.atan2(lookDir.x, -lookDir.z) * RAD2DEG;
    camHeadingDeg = (camHeadingDeg + 360) % 360;

    return {
      worldPos: [Number(worldPos.x.toFixed(1)), Number(worldPos.y.toFixed(1)), Number(worldPos.z.toFixed(1))],
      distanceM: Number(worldPos.distanceTo(worldTgt).toFixed(1)),
      heightM: Number(worldPos.y.toFixed(2)),
      pitchDeg: Number((finalPitchRad * RAD2DEG).toFixed(1)),
      camHeadingDeg: Number(camHeadingDeg.toFixed(1)),
      vFov,
      hFov,
      eqFocal,
      aspect,
    };
  }

  /**
   * Programmatic Line-of-Sight & Subject Framing Diagnostic (used for QA verification!)
   */
  verifyCurrentFraming() {
    if (!this.monument) return null;
    // Project monument bounding box into photoCam NDC space
    const box = new THREE.Box3().setFromObject(this.monumentWrapper);
    if (box.isEmpty()) return null;

    const corners = [
      new THREE.Vector3(box.min.x, box.min.y, box.min.z),
      new THREE.Vector3(box.min.x, box.min.y, box.max.z),
      new THREE.Vector3(box.min.x, box.max.y, box.min.z),
      new THREE.Vector3(box.min.x, box.max.y, box.max.z),
      new THREE.Vector3(box.max.x, box.min.y, box.min.z),
      new THREE.Vector3(box.max.x, box.min.y, box.max.z),
      new THREE.Vector3(box.max.x, box.max.y, box.min.z),
      new THREE.Vector3(box.max.x, box.max.y, box.max.z),
    ];

    // Raycast from photoCam center straight ahead to confirm subject visibility & check immediate occlusion
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.photoCam.quaternion).normalize();
    const rc = new THREE.Raycaster(this.photoCam.position, dir, 0.2, 220);
    const hits = rc.intersectObjects(this.monumentWrapper.children, true).filter((h) => h.object.isMesh && h.object.visible);

    let inFrontCount = 0;
    corners.forEach((c) => {
      const p = c.clone().project(this.photoCam);
      if (p.z >= -1 && p.z <= 1) inFrontCount++;
    });

    return {
      monumentId: this.monument.id,
      centerHitDist: hits.length ? Number(hits[0].distance.toFixed(2)) : null,
      occludedTooClose: hits.length > 0 && hits[0].distance < 1.1,
      bboxCornersInFront: inFrontCount,
      hasGeometryInCenterRay: hits.length > 0,
    };
  }

  setViewMode(mode) {
    this.viewMode = mode;
    this.controls.enabled = mode !== 'evf';
  }

  setShowCompass(show) {
    this.showCompass = show;
    this.compassGroup.visible = show;
    const fa = this.monumentWrapper.getObjectByName('facingArrow');
    if (fa) fa.visible = show;
  }

  resetSandboxView() {
    if (!this.monument) return;
    this.lerpCamPos.copy(this.localToWorld(this.monument.sandboxCam.pos));
    this.lerpTarget.copy(this.localToWorld(this.monument.sandboxCam.target));
    this.lerpActive = true;
  }

  resize() {
    const w = Math.max(200, this.container.clientWidth);
    const h = Math.max(200, this.container.clientHeight);
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.sandboxCam.aspect = w / h;
    this.sandboxCam.updateProjectionMatrix();
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    if (this.lerpActive) {
      this.sandboxCam.position.lerp(this.lerpCamPos, 0.08);
      this.controls.target.lerp(this.lerpTarget, 0.08);
      if (this.sandboxCam.position.distanceTo(this.lerpCamPos) < 0.25) {
        this.lerpActive = false;
      }
    }

    // Subtle rotation of Yuanjue Pagoda's nationwide unique iron wind-vane bird!
    if (this.weathervaneObj) {
      this.weathervaneObj.rotation.y = Math.sin(performance.now() * 0.0007) * 0.55;
    }

    this.controls.update();
    this.renderFrame();
  }

  renderFrame() {
    const w = this.width || this.container.clientWidth;
    const h = this.height || this.container.clientHeight;
    if (!w || !h) return;

    if (this.viewMode === 'evf') {
      // Full-screen Optical Camera EVF Viewfinder (letterboxed/pillarboxed to exact 3:2 or 4:3 sensor aspect!)
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, w, h);
      this.renderer.setClearColor(0x0b0a09, 1);
      this.renderer.clear();

      const aspect = this.photoCam.aspect || 1.5;
      let vw = w;
      let vh = Math.round(w / aspect);
      if (vh > h) {
        vh = h;
        vw = Math.round(h * aspect);
      }
      const vx = Math.floor((w - vw) / 2);
      const vy = Math.floor((h - vh) / 2);

      const prevMarkers = this.markersGroup.visible;
      const prevCompass = this.compassGroup.visible;
      const prevSun = this.sunGroup.visible;
      const fa = this.monumentWrapper.getObjectByName('facingArrow');
      const prevFa = fa ? fa.visible : false;

      this.markersGroup.visible = false;
      this.compassGroup.visible = false;
      this.sunGroup.visible = false;
      if (fa) fa.visible = false;

      this.renderer.setScissorTest(true);
      this.renderer.setViewport(vx, vy, vw, vh);
      this.renderer.setScissor(vx, vy, vw, vh);
      this.renderer.render(this.scene, this.photoCam);
      this.renderer.setScissorTest(false);

      this.markersGroup.visible = prevMarkers;
      this.compassGroup.visible = prevCompass;
      this.sunGroup.visible = prevSun;
      if (fa) fa.visible = prevFa;
      return;
    }

    // Main 3D Orbit Sandbox Pass — scissorTest OFF so full 2048x2048 shadow map renders cleanly!
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);
    this.renderer.render(this.scene, this.sandboxCam);

    // Live Picture-in-Picture (PiP) Real-Time Optical Camera Viewfinder in bottom-right!
    if (this.viewMode === 'split' && w >= 320 && h >= 250) {
      const aspect = this.photoCam.aspect || 1.5;
      const isCompact = w < 560;
      const pipW = isCompact
        ? Math.min(168, Math.max(132, Math.round(w * 0.42)))
        : Math.min(286, Math.max(195, Math.round(w * 0.30)));
      const pipH = Math.round(pipW / aspect);
      const marginRight = isCompact ? 10 : 14;
      const marginBottom = isCompact ? 96 : 78;
      const pipX = w - pipW - marginRight;
      const pipYBottom = marginBottom;

      this.pipRect = {
        x: pipX,
        y: h - pipYBottom - pipH,
        w: pipW,
        h: pipH,
      };

      const prevMarkers = this.markersGroup.visible;
      const prevCompass = this.compassGroup.visible;
      const prevSun = this.sunGroup.visible;
      const fa = this.monumentWrapper.getObjectByName('facingArrow');
      const prevFa = fa ? fa.visible : false;

      this.markersGroup.visible = false;
      this.compassGroup.visible = false;
      this.sunGroup.visible = false;
      if (fa) fa.visible = false;

      // Reuse already-updated shadow map from main pass!
      const prevShadowAuto = this.renderer.shadowMap.autoUpdate;
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.setScissorTest(true);
      this.renderer.setViewport(pipX, pipYBottom, pipW, pipH);
      this.renderer.setScissor(pipX, pipYBottom, pipW, pipH);
      this.renderer.render(this.scene, this.photoCam);
      this.renderer.setScissorTest(false);
      this.renderer.shadowMap.autoUpdate = prevShadowAuto;

      this.markersGroup.visible = prevMarkers;
      this.compassGroup.visible = prevCompass;
      this.sunGroup.visible = prevSun;
      if (fa) fa.visible = prevFa;
    } else {
      this.pipRect = { x: 0, y: 0, w: 0, h: 0 };
    }
  }
}
