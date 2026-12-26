import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import earthBlueMarbleUrl from "../assets/images/earth_blue_marble_1798274052363.jpg";
import earthCloudsUrl from "../assets/images/earth_clouds_clean_1798274069348.jpg";

export type GlobeRegionId = "tashkent" | "europe" | "asia" | "mideast";

export interface GlobeController {
  focusRegion: (id: GlobeRegionId) => void;
  setAutoRotate: (enabled: boolean) => void;
  resetView: () => void;
  dispose: () => void;
}

interface HubDef {
  id: string;
  name: string;
  lat: number;
  lon: number;
  primary?: boolean;
}

const HUBS: HubDef[] = [
  { id: "tashkent", name: "Toshkent", lat: 41.3, lon: 69.2, primary: true },
  { id: "istanbul", name: "Istanbul", lat: 41.0, lon: 28.9 },
  { id: "baku", name: "Boku", lat: 40.4, lon: 49.9 },
  { id: "warsaw", name: "Varshava", lat: 52.2, lon: 21.0 },
  { id: "hamburg", name: "Gamburg", lat: 53.5, lon: 10.0 },
  { id: "rotterdam", name: "Rotterdam", lat: 51.9, lon: 4.5 },
  { id: "dubai", name: "Dubay", lat: 25.2, lon: 55.3 },
  { id: "almaty", name: "Almati", lat: 43.2, lon: 76.9 },
  { id: "yiwu", name: "Yivu", lat: 29.3, lon: 120.1 },
  { id: "shanghai", name: "Shanxay", lat: 31.2, lon: 121.5 },
  { id: "seoul", name: "Seul", lat: 37.6, lon: 127.0 },
];

const REGION_COORDS: Record<GlobeRegionId, { lat: number; lon: number; dist: number }> = {
  tashkent: { lat: 34, lon: 62, dist: 5.55 },
  europe: { lat: 47, lon: 16, dist: 5.1 },
  asia: { lat: 32, lon: 108, dist: 5.2 },
  mideast: { lat: 27, lon: 49, dist: 5.0 },
};

const GLOBE_R = 1.95;

// Pre-allocated math helpers for zero GC inside render loop
const _vPos = new THREE.Vector3();
const _vNext = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vNormal = new THREE.Vector3();
const _vCamTarget = new THREE.Vector3();
const _mLook = new THREE.Matrix4();
const _qLook = new THREE.Quaternion();

function latLonToVec3(
  lat: number,
  lon: number,
  radius: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Immediate lightweight fallback color texture while bundled Blue Marble decodes */
function createFallbackTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#10325a");
  g.addColorStop(0.5, "#08244a");
  g.addColorStop(1, "#123254");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Derive pixel-exact ocean roughness and topographic mountain bump maps from satellite albedo */
function deriveEarthSurfaceMaps(
  img: HTMLImageElement,
  maxAniso: number
): { roughnessMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 512;

  const src = document.createElement("canvas");
  src.width = w;
  src.height = h;
  const sCtx = src.getContext("2d")!;
  sCtx.drawImage(img, 0, 0, w, h);
  const pixels = sCtx.getImageData(0, 0, w, h).data;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext("2d")!;
  const rData = rCtx.createImageData(w, h);

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;
  const bData = bCtx.createImageData(w, h);

  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const r = pixels[p];
    const g = pixels[p + 1];
    const b = pixels[p + 2];

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const isSnow = r > 175 && g > 178 && b > 178;
    // Deep sapphire oceans & turquoise shelves have blue significantly higher than red
    const blueExcess = b - r;
    const isWater = !isSnow && blueExcess > 18 && b > 52 && r < 115;

    let rough: number;
    let bump: number;
    if (isWater) {
      // Smooth glossy water so sun casts realistic specular ocean glint
      const shelfT = Math.min(1, Math.max(0, (g - 55) / 110));
      rough = 68 + shelfT * 32; // ~0.27 - 0.39
      bump = 10;
    } else if (isSnow) {
      // Polar ice / high peaks: crisp matte diffuse + elevated relief
      rough = 218;
      bump = 195 + Math.min(55, (lum - 175) * 0.7);
    } else {
      // Continents: high matte roughness; deserts/mountains raised above plains
      const aridity = Math.min(1, Math.max(0, (r - g + 15) / 70));
      const heightBoost = aridity * 55 + Math.max(0, lum - 70) * 0.9;
      rough = 224 + Math.min(26, aridity * 22); // ~0.88 - 0.98
      bump = Math.min(255, Math.max(92, 98 + heightBoost));
    }

    const rv = Math.round(rough);
    const bv = Math.round(bump);
    rData.data[p] = rv;
    rData.data[p + 1] = rv;
    rData.data[p + 2] = rv;
    rData.data[p + 3] = 255;

    bData.data[p] = bv;
    bData.data[p + 1] = bv;
    bData.data[p + 2] = bv;
    bData.data[p + 3] = 255;
  }

  rCtx.putImageData(rData, 0, 0);
  bCtx.putImageData(bData, 0, 0);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAniso;
  roughnessMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAniso;
  bumpMap.needsUpdate = true;

  return { roughnessMap, bumpMap };
}

/** Procedural realistic cratered Moon texture */
function createMoonTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const bCtx = b.getContext("2d")!;

  ctx.fillStyle = "#b4b7be";
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, w, h);

  // Subtle lunar maria patches
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 24; i++) {
    const x = rand() * w;
    const y = 30 + rand() * (h - 60);
    const rx = 20 + rand() * 52;
    const ry = 14 + rand() * 34;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, rx);
    grad.addColorStop(0, "rgba(105, 109, 118, 0.5)");
    grad.addColorStop(1, "rgba(105, 109, 118, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Impact craters
  for (let i = 0; i < 85; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 2 + rand() * 14;
    ctx.fillStyle = `rgba(92, 95, 102, ${0.18 + rand() * 0.25})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(218, 222, 228, ${0.22 + rand() * 0.22})`;
    ctx.lineWidth = Math.max(0.8, r * 0.12);
    ctx.beginPath();
    ctx.arc(x, y, r * 1.06, 0, Math.PI * 2);
    ctx.stroke();

    bCtx.fillStyle = "#525252";
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.strokeStyle = "#d0d0d0";
    bCtx.lineWidth = Math.max(1, r * 0.18);
    bCtx.beginPath();
    bCtx.arc(x, y, r * 1.05, 0, Math.PI * 2);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = maxAniso;
  return { map, bumpMap };
}

interface ArcRunner {
  curve: THREE.QuadraticBezierCurve3;
  pod: THREE.Group;
  t: number;
  speed: number;
}

export function buildGlobeScene(host: HTMLElement): GlobeController {
  const isSoftwareGl = detectSoftwareWebGL();
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const scene = new THREE.Scene();

  const width = Math.max(1, host.clientWidth);
  const height = Math.max(1, host.clientHeight);
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);

  const initialPos = latLonToVec3(
    REGION_COORDS.tashkent.lat,
    REGION_COORDS.tashkent.lon,
    REGION_COORDS.tashkent.dist
  );
  camera.position.copy(initialPos);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = false;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  host.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  const disposables: { dispose: () => void }[] = [envRT];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  // Cinematic solar lighting: strong warm sun key + subtle space fill + atmospheric rim
  const sunDir = new THREE.Vector3(7.5, 4.2, 6.2).normalize();
  const hemi = new THREE.HemisphereLight(0x8bbfff, 0x0b1120, 0.72);
  scene.add(hemi);

  const sunKey = new THREE.DirectionalLight(0xfff5e4, 2.75);
  sunKey.position.copy(sunDir).multiplyScalar(14);
  scene.add(sunKey);

  const spaceRim = new THREE.DirectionalLight(0x4b8dff, 0.85);
  spaceRim.position.set(-10, -3, -8);
  scene.add(spaceRim);

  // OrbitControls for interactive user exploration
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.minDistance = 3.0;
  controls.maxDistance = 9.0;
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.autoRotate = !prefersReduced;
  controls.autoRotateSpeed = 0.42;

  let flyActive = false;
  let savedAutoRotate = controls.autoRotate;
  controls.addEventListener("start", () => {
    flyActive = false;
  });

  // Main rotating Earth assembly
  const globeRoot = new THREE.Group();
  scene.add(globeRoot);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const fallbackMap = track(createFallbackTexture(maxAniso));

  // Realistic Earth Sphere (64x64 smooth curvature)
  const sphereGeo = track(new THREE.SphereGeometry(GLOBE_R, 72, 56));
  const earthMat = track(
    new THREE.MeshStandardMaterial({
      map: fallbackMap,
      roughness: 1.0,
      metalness: 0.06,
      bumpScale: 0.048,
      envMapIntensity: 0.42,
    })
  );
  const earth = new THREE.Mesh(sphereGeo, earthMat);
  globeRoot.add(earth);

  // Realistic drifting Cloud layer slightly above surface
  const cloudGeo = track(new THREE.SphereGeometry(GLOBE_R * 1.018, 64, 48));
  const cloudMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.25,
    })
  );
  const clouds = new THREE.Mesh(cloudGeo, cloudMat);
  clouds.renderOrder = 2;
  globeRoot.add(clouds);

  // Load bundled satellite Blue Marble texture & derive pixel-aligned ocean/land/mountain maps
  let disposed = false;
  const loader = new THREE.TextureLoader();

  loader.load(earthBlueMarbleUrl, (tex) => {
    if (disposed) {
      tex.dispose();
      return;
    }
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.wrapS = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    track(tex);

    const img = tex.image as HTMLImageElement;
    const { roughnessMap, bumpMap } = deriveEarthSurfaceMaps(img, maxAniso);
    track(roughnessMap);
    track(bumpMap);

    earthMat.map = tex;
    earthMat.roughnessMap = roughnessMap;
    earthMat.bumpMap = bumpMap;
    earthMat.needsUpdate = true;
  });

  // Load clean drifting global cloud wisps texture (used as alphaMap so black = transparent)
  loader.load(earthCloudsUrl, (cTex) => {
    if (disposed) {
      cTex.dispose();
      return;
    }
    cTex.anisotropy = maxAniso;
    cTex.wrapS = THREE.RepeatWrapping;
    cTex.needsUpdate = true;
    track(cTex);

    cloudMat.alphaMap = cTex;
    cloudMat.opacity = 0.62;
    cloudMat.needsUpdate = true;
  });

  // Inner atmospheric scattering haze (FrontSide blue rim brightest toward the sun)
  const innerAtmoGeo = track(new THREE.SphereGeometry(GLOBE_R * 1.028, 64, 48));
  const innerAtmoMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: sunDir.clone() },
      },
      vertexShader: `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(max(0.0, 1.0 - max(0.0, dot(N, V))), 3.4);
          float sunSide = smoothstep(-0.35, 0.75, dot(N, normalize(uSunDir)));
          vec3 dayGlow = vec3(0.42, 0.72, 1.0);
          vec3 duskGlow = vec3(0.18, 0.40, 0.92);
          vec3 col = mix(duskGlow, dayGlow, sunSide);
          float alpha = fresnel * (0.28 + 0.55 * sunSide);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    })
  );
  const innerAtmo = new THREE.Mesh(innerAtmoGeo, innerAtmoMat);
  innerAtmo.renderOrder = 3;
  globeRoot.add(innerAtmo);

  // Outer Rayleigh halo around the planet silhouette
  const outerAtmoGeo = track(new THREE.SphereGeometry(GLOBE_R * 1.15, 64, 48));
  const outerAtmoMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: sunDir.clone() },
      },
      vertexShader: `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float rim = pow(max(0.0, 0.68 - dot(-N, V)), 3.2);
          float sunFacing = smoothstep(-0.45, 0.8, dot(N, normalize(uSunDir)));
          vec3 col = mix(vec3(0.14, 0.34, 0.88), vec3(0.45, 0.78, 1.0), sunFacing);
          gl_FragColor = vec4(col, rim * (0.24 + 0.68 * sunFacing));
        }
      `,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
    })
  );
  const outerAtmo = new THREE.Mesh(outerAtmoGeo, outerAtmoMat);
  outerAtmo.renderOrder = 1;
  globeRoot.add(outerAtmo);

  // Realistic orbiting Moon with procedural craters
  const moonPivot = new THREE.Group();
  moonPivot.rotation.z = 0.14;
  scene.add(moonPivot);
  const { map: moonMap, bumpMap: moonBump } = createMoonTexture(maxAniso);
  track(moonMap);
  track(moonBump);
  const moon = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.24, 32, 24)),
    track(
      new THREE.MeshStandardMaterial({
        map: moonMap,
        bumpMap: moonBump,
        bumpScale: 0.018,
        roughness: 0.96,
        metalness: 0.0,
        envMapIntensity: 0.14,
      })
    )
  );
  moon.position.set(4.5, 0.9, -1.8);
  moonPivot.add(moon);

  // Subtle orbital freight arcs & satellite track rings
  const ringGroup = new THREE.Group();
  scene.add(ringGroup);

  const ringMat1 = track(
    new THREE.MeshStandardMaterial({
      color: 0x4b83ff,
      emissive: 0x2f63ff,
      emissiveIntensity: 0.38,
      roughness: 0.35,
      metalness: 0.75,
      transparent: true,
      opacity: 0.42,
    })
  );
  const ring1 = new THREE.Mesh(
    track(new THREE.TorusGeometry(GLOBE_R * 1.24, 0.007, 10, 128)),
    ringMat1
  );
  ring1.rotation.x = Math.PI * 0.44;
  ring1.rotation.y = 0.22;
  ringGroup.add(ring1);

  const ringMat2 = track(
    new THREE.MeshStandardMaterial({
      color: 0xe27657,
      emissive: 0xe27657,
      emissiveIntensity: 0.32,
      roughness: 0.3,
      metalness: 0.8,
      transparent: true,
      opacity: 0.34,
    })
  );
  const ring2 = new THREE.Mesh(
    track(new THREE.TorusGeometry(GLOBE_R * 1.37, 0.005, 10, 128)),
    ringMat2
  );
  ring2.rotation.x = Math.PI * 0.56;
  ring2.rotation.z = -0.34;
  ringGroup.add(ring2);

  // Orbiting 3-part satellite node on ring1
  const satGroup = new THREE.Group();
  const satBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.11, 0.05, 0.05)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xf6ede1,
        roughness: 0.25,
        metalness: 0.85,
      })
    )
  );
  const satWing = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.03, 0.015, 0.24)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x2f63ff,
        emissive: 0x1a3ca3,
        emissiveIntensity: 0.5,
        roughness: 0.3,
        metalness: 0.7,
      })
    )
  );
  satGroup.add(satBody, satWing);
  ring1.add(satGroup);

  // Composite 3-part Hub Pins on real geographic coordinates
  const stemGeo = track(new THREE.CylinderGeometry(0.012, 0.017, 0.14, 10));
  const tipGeo = track(new THREE.SphereGeometry(0.04, 14, 12));
  const tipGeoPrimary = track(new THREE.SphereGeometry(0.062, 16, 14));
  const haloGeo = track(new THREE.RingGeometry(0.055, 0.088, 24));
  const stemMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf6ede1, roughness: 0.3, metalness: 0.8 })
  );
  const tipMatBlue = track(
    new THREE.MeshStandardMaterial({
      color: 0xa6dcff,
      emissive: 0x2f63ff,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    })
  );
  const tipMatPrimary = track(
    new THREE.MeshStandardMaterial({
      color: 0xffd2b3,
      emissive: 0xe27657,
      emissiveIntensity: 1.45,
      roughness: 0.18,
    })
  );
  const haloMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x9fd8ff,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
  );
  const haloMatPrimary = track(
    new THREE.MeshBasicMaterial({
      color: 0xe27657,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    })
  );

  const pulseRings: { mesh: THREE.Mesh; phase: number; baseMat: THREE.MeshBasicMaterial }[] = [];

  for (let i = 0; i < HUBS.length; i++) {
    const h = HUBS[i];
    const pin = new THREE.Group();
    const pos = latLonToVec3(h.lat, h.lon, GLOBE_R + 0.008);
    pin.position.copy(pos);
    _vNormal.copy(pos).normalize();
    pin.quaternion.setFromUnitVectors(_vUp, _vNormal);

    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = h.primary ? 0.09 : 0.06;
    const tip = new THREE.Mesh(
      h.primary ? tipGeoPrimary : tipGeo,
      h.primary ? tipMatPrimary : tipMatBlue
    );
    tip.position.y = h.primary ? 0.18 : 0.13;

    const halo = new THREE.Mesh(
      haloGeo,
      h.primary ? haloMatPrimary.clone() : haloMat.clone()
    );
    track(halo.material as THREE.Material);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.014;
    if (h.primary) halo.scale.setScalar(1.35);

    pulseRings.push({
      mesh: halo,
      phase: i * 0.55,
      baseMat: halo.material as THREE.MeshBasicMaterial,
    });

    pin.add(stem, tip, halo);
    globeRoot.add(pin);
  }

  // Curved 3D freight arcs from Toshkent to global hubs + animated cargo container pods
  const originHub = HUBS[0];
  const pOrigin = latLonToVec3(originHub.lat, originHub.lon, GLOBE_R + 0.025);
  const runners: ArcRunner[] = [];

  const arcMatBlue = track(
    new THREE.MeshBasicMaterial({ color: 0x5698ff, transparent: true, opacity: 0.72 })
  );
  const arcMatTerra = track(
    new THREE.MeshBasicMaterial({ color: 0xff8964, transparent: true, opacity: 0.82 })
  );

  const podBoxGeo = track(new THREE.BoxGeometry(0.055, 0.04, 0.11));
  const podNoseGeo = track(new THREE.SphereGeometry(0.024, 10, 8));
  const podFinGeo = track(new THREE.BoxGeometry(0.095, 0.008, 0.032));
  const podMatIvory = track(
    new THREE.MeshStandardMaterial({
      color: 0xf6ede1,
      emissive: 0xffe4c4,
      emissiveIntensity: 0.6,
      roughness: 0.35,
      metalness: 0.3,
    })
  );
  const podMatTerra = track(
    new THREE.MeshStandardMaterial({
      color: 0xe27657,
      emissive: 0xe27657,
      emissiveIntensity: 0.7,
      roughness: 0.3,
      metalness: 0.35,
    })
  );
  const podGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xffe599 }));

  for (let i = 1; i < HUBS.length; i++) {
    const dest = HUBS[i];
    const pDest = latLonToVec3(dest.lat, dest.lon, GLOBE_R + 0.025);
    const dist = pOrigin.distanceTo(pDest);
    const mid = pOrigin.clone().add(pDest).multiplyScalar(0.5);
    mid.normalize().multiplyScalar(GLOBE_R + 0.3 + dist * 0.22);

    const curve = new THREE.QuadraticBezierCurve3(pOrigin.clone(), mid, pDest);
    const tubeGeo = track(new THREE.TubeGeometry(curve, 36, 0.008, 6, false));
    globeRoot.add(new THREE.Mesh(tubeGeo, i % 2 === 0 ? arcMatTerra : arcMatBlue));

    const pod = new THREE.Group();
    const hull = new THREE.Mesh(podBoxGeo, i % 2 === 0 ? podMatIvory : podMatTerra);
    const nose = new THREE.Mesh(podNoseGeo, podGlowMat);
    nose.position.z = 0.062;
    const fin = new THREE.Mesh(podFinGeo, podMatIvory);
    fin.position.z = -0.015;
    pod.add(hull, nose, fin);
    globeRoot.add(pod);

    runners.push({
      curve,
      pod,
      t: (i * 0.17) % 1,
      speed: 0.14 + (i % 4) * 0.035,
    });
  }

  // Deep realistic multi-temperature starfield (warm & cool stars)
  const starCount = 720;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 12 + Math.random() * 24;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = Math.random();
    if (tint < 0.22) {
      // Cool blue star
      starColors[i * 3] = 0.72;
      starColors[i * 3 + 1] = 0.85;
      starColors[i * 3 + 2] = 1.0;
    } else if (tint > 0.82) {
      // Warm amber star
      starColors[i * 3] = 1.0;
      starColors[i * 3 + 1] = 0.9;
      starColors[i * 3 + 2] = 0.74;
    } else {
      const b = 0.78 + Math.random() * 0.22;
      starColors[i * 3] = b;
      starColors[i * 3 + 1] = b;
      starColors[i * 3 + 2] = b;
    }
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
  const starMat = track(
    new THREE.PointsMaterial({
      size: 0.088,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
    })
  );
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let visible = true;
  let frameId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  const observer =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            visible = entries.some((e) => e.isIntersecting);
          },
          { threshold: 0.05 }
        )
      : null;
  observer?.observe(host);

  const onResize = () => {
    if (disposed) return;
    const nw = Math.max(1, host.clientWidth);
    const nh = Math.max(1, host.clientHeight);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh, false);
  };
  window.addEventListener("resize", onResize, { passive: true });

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  const animate = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (visible) {
      if (!prefersReduced) {
        elapsed += dt;

        if (flyActive) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _vCamTarget.x,
            4.2,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _vCamTarget.y,
            4.2,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _vCamTarget.z,
            4.2,
            dt
          );
          if (camera.position.distanceTo(_vCamTarget) < 0.04) {
            flyActive = false;
          }
        }

        // Independent atmospheric cloud drift over the continents & oceans
        clouds.rotation.y += dt * 0.032;

        // Orbiting Moon & subtle rotation
        moonPivot.rotation.y += dt * 0.065;
        moon.rotation.y += dt * 0.08;

        // Orbital rings & satellite
        ring1.rotation.z += dt * 0.13;
        ring2.rotation.y -= dt * 0.085;
        satGroup.position.set(
          Math.cos(elapsed * 0.85) * GLOBE_R * 1.24,
          Math.sin(elapsed * 0.85) * GLOBE_R * 1.24,
          0
        );
        satGroup.rotation.z = elapsed * 0.85;

        // Deep starfield gentle drift
        stars.rotation.y += dt * 0.009;

        // Expanding hub beacon rings
        for (const pr of pulseRings) {
          const p = (elapsed * 0.72 + pr.phase) % 1;
          const s = 0.8 + p * 2.1;
          pr.mesh.scale.setScalar(s);
          pr.baseMat.opacity = (1 - p) * 0.72;
        }

        // Animated 3D cargo pods flying smoothly along every curved route
        for (const rn of runners) {
          rn.t = (rn.t + dt * rn.speed) % 1;
          rn.curve.getPointAt(rn.t, _vPos);
          rn.curve.getPointAt(Math.min(0.999, rn.t + 0.015), _vNext);
          rn.pod.position.copy(_vPos);
          _vNormal.copy(_vPos).normalize();
          _mLook.lookAt(_vPos, _vNext, _vNormal);
          _qLook.setFromRotationMatrix(_mLook);
          rn.pod.quaternion.copy(_qLook);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }

    if (isSoftwareGl) {
      afterDraw(animate);
    } else {
      frameId = requestAnimationFrame(animate);
    }
  };

  animate();

  return {
    focusRegion: (id: GlobeRegionId) => {
      const cfg = REGION_COORDS[id];
      latLonToVec3(cfg.lat, cfg.lon, cfg.dist, _vCamTarget);
      flyActive = true;
      controls.autoRotate = false;
    },
    setAutoRotate: (enabled: boolean) => {
      savedAutoRotate = enabled;
      controls.autoRotate = enabled;
      if (enabled) flyActive = false;
    },
    resetView: () => {
      const cfg = REGION_COORDS.tashkent;
      latLonToVec3(cfg.lat, cfg.lon, cfg.dist, _vCamTarget);
      flyActive = true;
      controls.autoRotate = savedAutoRotate;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
      controls.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    },
  };
}
