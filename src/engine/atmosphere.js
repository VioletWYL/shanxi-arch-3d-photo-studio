import * as THREE from 'three';

/**
 * Custom GLSL Physical Atmospheric Sky Dome (Rayleigh + Mie Solar Aureole + Winter Cirrus Clouds)
 * + Zero-NaN Equirectangular PMREM Courtyard IBL + 360° Layered Shanxi Mountain Horizon.
 * Guaranteed 100% consistent across iPhone Safari WebGL, Desktop GPUs, and software renderers!
 */
export class AtmosphereSystem {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;

    // 1. Custom GLSL Atmospheric Scattering Sky Dome (zero offscreen RT conflicts, crisp at all elevations!)
    this.skyUniforms = {
      uSunDir: { value: new THREE.Vector3(0.5, 0.3, 0.5).normalize() },
      uZenithColor: { value: new THREE.Color(0x28548c) },
      uHorizonColor: { value: new THREE.Color(0xcfdce8) },
      uGroundColor: { value: new THREE.Color(0x52483e) },
      uSunColor: { value: new THREE.Color(0xffdfa4) },
      uCloudOpacity: { value: 0.28 },
      uOvercast: { value: 0.0 },
    };

    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGroundColor;
        uniform vec3 uSunColor;
        uniform float uCloudOpacity;
        uniform float uOvercast;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;

          // Smooth Rayleigh vertical gradient from horizon to zenith
          float skyT = pow(clamp(h, 0.0, 1.0), 0.52);
          vec3 col = mix(uHorizonColor, uZenithColor, skyT);

          // Below horizon blend into warm earth bounce
          if (h < 0.0) {
            col = mix(uHorizonColor, uGroundColor, clamp(-h * 4.5, 0.0, 1.0));
          }

          // Mie forward-scattering golden solar aureole & crisp sun disc
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float mieHalo = pow(sunDot, 7.0) * 0.42 * (1.0 - uOvercast * 0.85);
          float sunGlow = pow(sunDot, 64.0) * 0.75 * (1.0 - uOvercast);
          float sunDisc = smoothstep(0.9985, 0.9996, sunDot) * 1.4 * (1.0 - uOvercast);
          col += uSunColor * (mieHalo + sunGlow + sunDisc) * smoothstep(-0.08, 0.05, h);

          // Delicate high-altitude Shanxi winter cirrus clouds
          if (h > 0.02) {
            vec2 cloudUV = dir.xz / (h + 0.16) * 0.9;
            float n = fbm(cloudUV + vec2(1.4, 2.7));
            float cloudMask = smoothstep(0.46 - uOvercast * 0.28, 0.82, n) * smoothstep(0.02, 0.22, h);
            vec3 cloudLit = mix(vec3(0.96, 0.94, 0.91), uSunColor * 1.08, pow(sunDot, 3.0) * 0.65);
            vec3 cloudCol = mix(cloudLit, vec3(0.76, 0.79, 0.84), uOvercast * 0.65);
            col = mix(col, cloudCol, cloudMask * (uCloudOpacity + uOvercast * 0.42));
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(520, 36, 24), skyMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // 2. Guaranteed Finite, Zero-NaN Equirectangular PMREM IBL Generator!
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this.envRenderTarget = null;
    this._lastBakeKey = '';

    // 3. 360° Layered Shanxi Loess / Taihang Mountain Horizon Silhouettes
    this.horizonGroup = this.createMountainHorizon();
    this.scene.add(this.horizonGroup);
  }

  createMountainHorizon() {
    const group = new THREE.Group();

    const buildRidgeRing = (radius, baseH, peakAmp, colorHex, seed) => {
      const segs = 128;
      const positions = [];
      const indices = [];
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const x = Math.sin(ang) * radius;
        const z = -Math.cos(ang) * radius;
        const ridgeNoise =
          Math.sin(ang * 3 + seed) * 0.42 +
          Math.sin(ang * 7 + seed * 1.7) * 0.28 +
          Math.cos(ang * 13 + seed * 2.3) * 0.18 +
          Math.sin(ang * 23 + seed * 0.6) * 0.12;
        const yTop = Math.max(4, baseH + ridgeNoise * peakAmp);
        positions.push(x, -4, z);
        positions.push(x, yTop, z);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      // MeshBasicMaterial with fog: true blends mountain silhouettes cleanly into horizon haze!
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        fog: true,
      });
      return new THREE.Mesh(geo, mat);
    };

    this.nearMountains = buildRidgeRing(148, 13, 11, 0x5c5854, 1.2);
    this.farMountains = buildRidgeRing(205, 25, 20, 0x7b8899, 3.8);
    group.add(this.nearMountains, this.farMountains);
    return group;
  }

  /**
   * Bake a fast, 100% finite equirectangular studio/courtyard IBL map (sky zenith + golden horizon + warm stone bounce!)
   */
  bakeSafeCourtyardIBL(key, { zenithHex, horizonHex, groundHex, sunHex, sunAzRad, isOvercast }) {
    if (this._lastBakeKey === key) return;
    this._lastBakeKey = key;

    const w = 256;
    const h = 128;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    // Vertical sky-to-horizon-to-warm-courtyard-ground gradient
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, zenithHex);
    g.addColorStop(0.46, horizonHex);
    g.addColorStop(0.54, groundHex);
    g.addColorStop(1.0, groundHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Soft bright sun-side sky highlight lobe for glossy glazed-ceramic & gold specular reflections!
    if (!isOvercast) {
      const sunX = (((sunAzRad / (Math.PI * 2)) % 1) + 1) % 1 * w;
      const sunY = h * 0.34;
      const rad = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 58);
      rad.addColorStop(0, sunHex);
      rad.addColorStop(0.45, 'rgba(255, 224, 165, 0.38)');
      rad.addColorStop(1, 'rgba(255, 224, 165, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);
    }

    const eqTex = new THREE.CanvasTexture(c);
    eqTex.mapping = THREE.EquirectangularReflectionMapping;
    eqTex.colorSpace = THREE.SRGBColorSpace;

    // Ensure scissor test is OFF while PMREM renders!
    const prevScissor = this.renderer.getScissorTest();
    this.renderer.setScissorTest(false);
    const nextRT = this.pmrem.fromEquirectangular(eqTex);
    this.renderer.setScissorTest(prevScissor);
    eqTex.dispose();

    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
    }
    this.envRenderTarget = nextRT;
    this.scene.environment = nextRT.texture;
    this.scene.environmentIntensity = 0.85;
  }

  update({ sunVec, sunEl, weather = 'sunny', isIndoorOnly = false }) {
    if (isIndoorOnly) {
      this.skyDome.visible = false;
      this.horizonGroup.visible = false;
      this.scene.background = new THREE.Color(0x161412);
      this.scene.fog = new THREE.FogExp2(0x161412, 0.008);
      this.bakeSafeCourtyardIBL('indoor_warm', {
        zenithHex: '#4f4032',
        horizonHex: '#6b5640',
        groundHex: '#4d3e30',
        sunHex: '#ffe0a8',
        sunAzRad: 0,
        isOvercast: true,
      });
      return;
    }

    this.skyDome.visible = true;
    this.horizonGroup.visible = true;

    const sunDir = new THREE.Vector3(sunVec.x, Math.max(sunVec.y, -4), sunVec.z).normalize();
    const sunAzRad = Math.atan2(sunDir.x, -sunDir.z);
    this.skyUniforms.uSunDir.value.copy(sunDir);

    if (weather === 'overcast') {
      const dayT = THREE.MathUtils.clamp((sunEl + 3) / 14, 0.3, 1);
      const zen = new THREE.Color(0x4c545e).lerp(new THREE.Color(0x8c97a4), dayT);
      const hor = new THREE.Color(0x636c77).lerp(new THREE.Color(0xbac3cc), dayT);
      const gnd = new THREE.Color(0x4d4842).lerp(new THREE.Color(0x7c7469), dayT);

      this.skyUniforms.uZenithColor.value.copy(zen);
      this.skyUniforms.uHorizonColor.value.copy(hor);
      this.skyUniforms.uGroundColor.value.copy(gnd);
      this.skyUniforms.uSunColor.value.setHex(0xedf2f7);
      this.skyUniforms.uOvercast.value = 1.0;
      this.skyUniforms.uCloudOpacity.value = 0.45;

      this.scene.background = hor.clone();
      this.scene.fog = new THREE.FogExp2(hor.getHex(), 0.0028);
      this.nearMountains.material.color.copy(new THREE.Color(0x6c737b));
      this.farMountains.material.color.copy(new THREE.Color(0x929aa4));

      this.bakeSafeCourtyardIBL(`overcast_${Math.round(dayT * 4)}`, {
        zenithHex: `#${zen.getHexString()}`,
        horizonHex: `#${hor.getHexString()}`,
        groundHex: `#${gnd.getHexString()}`,
        sunHex: '#eef2f6',
        sunAzRad,
        isOvercast: true,
      });
      return;
    }

    if (sunEl <= 0.2) {
      // Luminous Pingyao Blue Hour Twilight!
      const twT = THREE.MathUtils.clamp((sunEl + 5) / 5.2, 0.2, 1);
      const zen = new THREE.Color(0x0c162b).lerp(new THREE.Color(0x1b3461), twT);
      const hor = new THREE.Color(0x283856).lerp(new THREE.Color(0xb87556), twT * 0.72);
      const gnd = new THREE.Color(0x2b2520);

      this.skyUniforms.uZenithColor.value.copy(zen);
      this.skyUniforms.uHorizonColor.value.copy(hor);
      this.skyUniforms.uGroundColor.value.copy(gnd);
      this.skyUniforms.uSunColor.value.setHex(0xff9b52);
      this.skyUniforms.uOvercast.value = 0.0;
      this.skyUniforms.uCloudOpacity.value = 0.24;

      this.scene.background = hor.clone();
      this.scene.fog = new THREE.FogExp2(hor.getHex(), 0.0025);
      this.nearMountains.material.color.setHex(0x283044);
      this.farMountains.material.color.setHex(0x3a4864);

      this.bakeSafeCourtyardIBL(`twilight_${Math.round(twT * 3)}`, {
        zenithHex: `#${zen.getHexString()}`,
        horizonHex: `#${hor.getHexString()}`,
        groundHex: '#594b3e',
        sunHex: '#ffb070',
        sunAzRad,
        isOvercast: false,
      });
      return;
    }

    // Clear Shanxi Winter Sky: Rich Golden Hour (< 15°) melting into Crisp High-Altitude Azure (> 18°)
    const goldenT = THREE.MathUtils.clamp((sunEl - 2) / 17, 0, 1);
    const zen = new THREE.Color(0x22467a).lerp(new THREE.Color(0x2a66b0), goldenT);
    const hor = new THREE.Color(0xe6b586).lerp(new THREE.Color(0xbcd6ee), goldenT);
    const gnd = new THREE.Color(0x8c735b).lerp(new THREE.Color(0x8b7e6d), goldenT);
    const sunCol = new THREE.Color(0xffb562).lerp(new THREE.Color(0xfff4dc), goldenT);

    this.skyUniforms.uZenithColor.value.copy(zen);
    this.skyUniforms.uHorizonColor.value.copy(hor);
    this.skyUniforms.uGroundColor.value.copy(gnd);
    this.skyUniforms.uSunColor.value.copy(sunCol);
    this.skyUniforms.uOvercast.value = 0.0;
    this.skyUniforms.uCloudOpacity.value = 0.28;

    this.scene.background = hor.clone();
    this.scene.fog = new THREE.FogExp2(hor.getHex(), 0.0017);
    this.nearMountains.material.color.copy(new THREE.Color(0x755e50).lerp(new THREE.Color(0x5c6876), goldenT));
    this.farMountains.material.color.copy(new THREE.Color(0xa68978).lerp(new THREE.Color(0x8ba6c2), goldenT));

    this.bakeSafeCourtyardIBL(`clear_${Math.round(goldenT * 5)}_${Math.round(sunAzRad * 2)}`, {
      zenithHex: `#${zen.getHexString()}`,
      horizonHex: `#${hor.getHexString()}`,
      groundHex: '#a38d75',
      sunHex: `#${sunCol.getHexString()}`,
      sunAzRad,
      isOvercast: false,
    });
  }
}
