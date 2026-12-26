import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  DEPOT_BOXES,
  DEPOT_COLORS,
  DEPOT_SIZES,
  type CardRect,
  type DepotBoxId,
  type DepotBoxSpec,
} from "./depotData";
import { buildSemiTruck } from "./buildSemiTruck";
import {
  createBgShuttle,
  createCraneWorkLight,
  createDustBurstPool,
  createSunMotes,
} from "./buildDepotEffects";

const WALL_T = 4;
const FRAME_F = 7;
const REST_CABLE_LEN = 118;
const SPREADER_H = 24;
const BOLT_COUNT = 140;
const BOLT_STEP = 72;

// Pre-allocated math helpers for zero GC in render loop
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _qA = new THREE.Quaternion();
const _qId = new THREE.Quaternion();
const _eA = new THREE.Euler(0, 0, 0, "XYZ");
const _mA = new THREE.Matrix4();
const _ndc = new THREE.Vector2();

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function easeOutQuad(t: number): number {
  return 1 - (1 - t) * (1 - t);
}
function easeInQuad(t: number): number {
  return t * t;
}
function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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

interface LayoutMetrics {
  vw: number;
  vh: number;
  k: number;
  n: number;
  tx: number;
  ty: number;
  portrait: boolean;
  railScreenY: number;
  railWorldY: number;
  wordTop: number;
  centerWorld: THREE.Vector3;
}

interface DropTarget {
  id: DepotBoxId;
  dropY: number;
  addRotZ: number;
  addRotX: number;
}

const DROP_RULES: Record<string, DropTarget[]> = {
  about: [{ id: "kit", dropY: 90, addRotZ: 0, addRotX: 0 }],
  work: [
    { id: "about", dropY: 194, addRotZ: 0, addRotX: 0 },
    { id: "kit", dropY: 194, addRotZ: 0, addRotX: 0 },
    { id: "hello", dropY: 126, addRotZ: 0.3, addRotX: -0.05 },
  ],
};

interface ContainerRig {
  spec: DepotBoxSpec;
  L: number;
  H: number;
  D: number;
  group: THREE.Group;
  doorLeft: THREE.Group;
  doorRight: THREE.Group;
  labelMat: THREE.MeshBasicMaterial;
  homePos: THREE.Vector3;
  homeQuat: THREE.Quaternion;
  homeEuler: THREE.Euler;
  currentDropOffset: THREE.Vector3;
  currentDropEuler: THREE.Euler;
  castMeshes: THREE.Mesh[];
  // Active drop tween state
  dropStartPos: number;
  dropTargetPos: number;
  dropStartRZ: number;
  dropTargetRZ: number;
  dropStartRX: number;
  dropTargetRX: number;
  dropDelay: number;
  dropDuration: number;
  dropTime: number;
  dropMode: "idle" | "down" | "up";
  bounceTime: number;
  hoverAmount: number;
  hoverTiltX: number;
  hoverTiltY: number;
  introOffsetY: number;
  introDelay: number;
}

export interface DepotCallbacks {
  onCardState: (state: {
    boxId: DepotBoxId | null;
    rect: CardRect | null;
    visible: boolean;
    pillHidden: boolean;
  }) => void;
  onAutoTourChange?: (active: boolean) => void;
}

export interface DepotController {
  pickById: (id: DepotBoxId) => void;
  closeIfOpen: () => void;
  setAutoTour: (active: boolean) => void;
  dispose: () => void;
}

type AnimState =
  | { phase: "idle" }
  | {
      phase: "travel";
      id: DepotBoxId;
      t: number;
      dur: number;
      fromX: number;
      toX: number;
    }
  | {
      phase: "lowerCable";
      id: DepotBoxId;
      t: number;
      dur: number;
      fromLen: number;
      toLen: number;
    }
  | { phase: "grabPause"; id: DepotBoxId; t: number; dur: number }
  | {
      phase: "hoist";
      id: DepotBoxId;
      t: number;
      dur: number;
      dropsTriggered: boolean;
      targetPos: THREE.Vector3;
      targetScale: number;
    }
  | {
      phase: "opening";
      id: DepotBoxId;
      t: number;
      swingT: number;
      cardPlaced: boolean;
      cardShown: boolean;
      targetPos: THREE.Vector3;
      targetScale: number;
    }
  | {
      phase: "open";
      id: DepotBoxId;
      targetPos: THREE.Vector3;
      targetScale: number;
    }
  | {
      phase: "closingDoors";
      id: DepotBoxId;
      t: number;
      dur: number;
      targetPos: THREE.Vector3;
      targetScale: number;
    }
  | { phase: "closePause"; id: DepotBoxId; t: number; dur: number }
  | {
      phase: "lowering";
      id: DepotBoxId;
      t: number;
      dur: number;
      fromPos: THREE.Vector3;
      fromScale: number;
      restoreTriggered: boolean;
    }
  | { phase: "landBounce"; id: DepotBoxId; t: number; dur: number }
  | {
      phase: "retractCable";
      t: number;
      dur: number;
      fromLen: number;
    };

function createCorrugatedNormalCanvas(): HTMLCanvasElement {
  const w = 64;
  const h = 4;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  for (let x = 0; x < w; x++) {
    const u = x / w;
    const nx = Math.cos(Math.PI * 2 * u) * 0.62;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx));
    const r = Math.round((nx * 0.5 + 0.5) * 255);
    const g = 128;
    const b = Math.round((nz * 0.5 + 0.5) * 255);
    for (let y = 0; y < h; y++) {
      const idx = (y * w + x) * 4;
      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function createLabelTexture(
  lines: string[],
  ink: string,
  maxAniso: number
): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);

  const baseFs = lines.length === 1 ? H * 0.3 : H * 0.27;
  const fontSpec = (fs: number) => `900 ${fs}px "Archivo X", "Archivo", sans-serif`;
  ctx.font = fontSpec(baseFs);
  let maxW = 0;
  for (const line of lines) {
    const m = ctx.measureText(line);
    if (m.width > maxW) maxW = m.width;
  }
  const maxAllowedW = W * 0.82;
  const fs = maxW > maxAllowedW ? baseFs * (maxAllowedW / maxW) : baseFs;

  ctx.font = fontSpec(fs);
  ctx.fillStyle = ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const lineH = fs * 0.9;
  const metrics = ctx.measureText(lines[0]);
  const capH = metrics.actualBoundingBoxAscent || fs * 0.72;
  const totalBlockH = capH + (lines.length - 1) * lineH;
  const startBaseline = (H - totalBlockH) / 2 + capH;
  const xLeft = W * 0.075;

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], xLeft, startBaseline + i * lineH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function buildDepotScene(
  stageEl: HTMLElement,
  canvasHost: HTMLElement,
  wordEl: HTMLElement,
  pillEl: HTMLElement,
  callbacks: DepotCallbacks
): DepotController {
  const isSoftwareGl = detectSoftwareWebGL();
  const prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  canvasHost.appendChild(renderer.domElement);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 16 / 9, 100, 12000);

  // Lights matching exact depot specification so rendered hexes stay faithful
  const ambient = new THREE.AmbientLight(0xffffff, 2.2);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight(0xffffff, 0xd27a5e, 0.22);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffaf4, 0.78);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
  keyLight.shadow.radius = 6;
  keyLight.shadow.bias = -0.0006;
  keyLight.shadow.normalBias = 0.6;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const fillLight = new THREE.DirectionalLight(0xffe6d8, 0.35);
  scene.add(fillLight);

  // Floor shadow catcher under the pile at world y = -742
  const shadowGeo = new THREE.PlaneGeometry(6000, 3000);
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.22 });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(720, -742, 0);
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  // Reusable normal map base canvas
  const normalCanvas = createCorrugatedNormalCanvas();
  const normalTexCache = new Map<string, THREE.CanvasTexture>();
  const matCache = new Map<string, THREE.MeshStandardMaterial>();
  const disposables: { dispose: () => void }[] = [shadowGeo, shadowMat];

  const insideMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEPOT_COLORS.inside),
    roughness: 0.72,
    metalness: 0,
  });
  disposables.push(insideMat);

  function getNormalMap(repeatX: number, rotated: boolean): THREE.CanvasTexture {
    const key = `${repeatX}_${rotated ? "r" : "n"}`;
    const cached = normalTexCache.get(key);
    if (cached) return cached;
    const tex = new THREE.CanvasTexture(normalCanvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.NoColorSpace;
    tex.repeat.set(repeatX, 1);
    if (rotated) {
      tex.center.set(0.5, 0.5);
      tex.rotation = Math.PI / 2;
    }
    tex.needsUpdate = true;
    normalTexCache.set(key, tex);
    disposables.push(tex);
    return tex;
  }

  function getOuterCorrugatedMat(
    hex: string,
    faceLen: number,
    rotated = false
  ): THREE.MeshStandardMaterial {
    const rep = Math.max(1, Math.round(faceLen / 10));
    const key = `${hex}_${rep}_${rotated ? "r" : "n"}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      roughness: 0.6,
      metalness: 0,
      normalMap: getNormalMap(rep, rotated),
      normalScale: new THREE.Vector2(0.55, 0.55),
    });
    matCache.set(key, mat);
    disposables.push(mat);
    return mat;
  }

  function getFrameMat(hex: string): THREE.MeshStandardMaterial {
    const key = `frame_${hex}`;
    const cached = matCache.get(key);
    if (cached) return cached;
    const col = new THREE.Color(hex).multiplyScalar(0.9);
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.45,
      metalness: 0,
    });
    matCache.set(key, mat);
    disposables.push(mat);
    return mat;
  }

  const lockRodMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEPOT_COLORS.lockRods),
    roughness: 0.4,
    metalness: 0.25,
  });
  disposables.push(lockRodMat);

  // Build 7 containers
  const rigs = new Map<DepotBoxId, ContainerRig>();
  const pickTargets: THREE.Object3D[] = [];

  for (const spec of DEPOT_BOXES) {
    const { L, H, D } = DEPOT_SIZES[spec.size];
    const hex = DEPOT_COLORS[spec.color];
    const frameMat = getFrameMat(hex);
    const longOuter = getOuterCorrugatedMat(hex, L, false);
    const shortOuter = getOuterCorrugatedMat(hex, D, false);
    const roofOuter = getOuterCorrugatedMat(hex, L, true);

    const group = new THREE.Group();
    const castMeshes: THREE.Mesh[] = [];

    const addBoxMesh = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent: THREE.Object3D = group) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.boxId = spec.id;
      parent.add(m);
      castMeshes.push(m);
      pickTargets.push(m);
      disposables.push(geo);
      return m;
    };

    // Back wall (+z faces inside)
    addBoxMesh(
      new THREE.BoxGeometry(L, H, WALL_T),
      [longOuter, longOuter, longOuter, longOuter, insideMat, longOuter],
      0,
      0,
      -D / 2 + WALL_T / 2
    );

    // Roof (-y faces inside)
    addBoxMesh(
      new THREE.BoxGeometry(L, WALL_T, D),
      [roofOuter, roofOuter, roofOuter, insideMat, roofOuter, roofOuter],
      0,
      H / 2 - WALL_T / 2,
      0
    );

    // Floor (+y faces inside)
    addBoxMesh(
      new THREE.BoxGeometry(L, WALL_T, D),
      [roofOuter, roofOuter, insideMat, roofOuter, roofOuter, roofOuter],
      0,
      -H / 2 + WALL_T / 2,
      0
    );

    // Left end wall (+x faces inside)
    addBoxMesh(
      new THREE.BoxGeometry(WALL_T, H, D),
      [insideMat, shortOuter, shortOuter, shortOuter, shortOuter, shortOuter],
      -L / 2 + WALL_T / 2,
      0,
      0
    );

    // Right end wall (-x faces inside)
    addBoxMesh(
      new THREE.BoxGeometry(WALL_T, H, D),
      [shortOuter, insideMat, shortOuter, shortOuter, shortOuter, shortOuter],
      L / 2 - WALL_T / 2,
      0,
      0
    );

    // Frame bars sitting 0.5px proud
    const postGeo = new THREE.BoxGeometry(FRAME_F, H + 1, FRAME_F);
    const longRailGeo = new THREE.BoxGeometry(L + 1, FRAME_F, FRAME_F);
    const shortRailGeo = new THREE.BoxGeometry(FRAME_F, FRAME_F, D + 1);
    disposables.push(postGeo, longRailGeo, shortRailGeo);

    const px = L / 2 - FRAME_F / 2 + 0.5;
    const py = H / 2 - FRAME_F / 2 + 0.5;
    const pz = D / 2 - FRAME_F / 2 + 0.5;

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, frameMat);
        post.position.set(sx * px, 0, sz * pz);
        post.castShadow = true;
        post.receiveShadow = true;
        post.userData.boxId = spec.id;
        group.add(post);
        castMeshes.push(post);
        pickTargets.push(post);
      }
      for (const sy of [-1, 1]) {
        const sRail = new THREE.Mesh(shortRailGeo, frameMat);
        sRail.position.set(sx * px, sy * py, 0);
        sRail.castShadow = true;
        sRail.receiveShadow = true;
        sRail.userData.boxId = spec.id;
        group.add(sRail);
        castMeshes.push(sRail);
        pickTargets.push(sRail);
      }
    }
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lRail = new THREE.Mesh(longRailGeo, frameMat);
        lRail.position.set(0, sy * py, sz * pz);
        lRail.castShadow = true;
        lRail.receiveShadow = true;
        lRail.userData.boxId = spec.id;
        group.add(lRail);
        castMeshes.push(lRail);
        pickTargets.push(lRail);
      }
    }

    // Two gatefold front doors
    const dW = L / 2 - FRAME_F;
    const dH = H - 2 * FRAME_F;
    const doorOuter = getOuterCorrugatedMat(hex, dW, false);
    const doorGeo = new THREE.BoxGeometry(dW, dH, WALL_T);
    const rodGeo = new THREE.CylinderGeometry(1.4, 1.4, dH * 0.92, 8);
    disposables.push(doorGeo, rodGeo);

    const doorLeft = new THREE.Group();
    doorLeft.position.set(-(L / 2 - FRAME_F), 0, D / 2 - FRAME_F / 2);
    const leftMesh = new THREE.Mesh(doorGeo, [
      doorOuter,
      doorOuter,
      doorOuter,
      doorOuter,
      doorOuter,
      insideMat,
    ]);
    leftMesh.position.set(dW / 2, 0, 0);
    leftMesh.castShadow = true;
    leftMesh.receiveShadow = true;
    leftMesh.userData.boxId = spec.id;
    doorLeft.add(leftMesh);
    castMeshes.push(leftMesh);
    pickTargets.push(leftMesh);
    for (const frac of [0.32, 0.72]) {
      const rod = new THREE.Mesh(rodGeo, lockRodMat);
      rod.position.set(dW * frac, 0, -WALL_T / 2 - 1.5);
      rod.userData.boxId = spec.id;
      doorLeft.add(rod);
    }
    group.add(doorLeft);

    const doorRight = new THREE.Group();
    doorRight.position.set(L / 2 - FRAME_F, 0, D / 2 - FRAME_F / 2);
    const rightMesh = new THREE.Mesh(doorGeo, [
      doorOuter,
      doorOuter,
      doorOuter,
      doorOuter,
      doorOuter,
      insideMat,
    ]);
    rightMesh.position.set(-dW / 2, 0, 0);
    rightMesh.castShadow = true;
    rightMesh.receiveShadow = true;
    rightMesh.userData.boxId = spec.id;
    doorRight.add(rightMesh);
    castMeshes.push(rightMesh);
    pickTargets.push(rightMesh);
    for (const frac of [0.32, 0.72]) {
      const rod = new THREE.Mesh(rodGeo, lockRodMat);
      rod.position.set(-dW * frac, 0, -WALL_T / 2 - 1.5);
      rod.userData.boxId = spec.id;
      doorRight.add(rod);
    }
    group.add(doorRight);

    // Front stencil label plane
    const labelTex = createLabelTexture(spec.labelLines, spec.ink, maxAniso);
    const labelGeo = new THREE.PlaneGeometry(L - 2 * FRAME_F, H - 2 * FRAME_F);
    const labelMat = new THREE.MeshBasicMaterial({
      map: labelTex,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.position.set(0, 0, D / 2 - FRAME_F / 2 + WALL_T / 2 + 2.2);
    labelMesh.userData.boxId = spec.id;
    group.add(labelMesh);
    pickTargets.push(labelMesh);
    disposables.push(labelTex, labelGeo, labelMat);

    const homePos = new THREE.Vector3(spec.pos[0], -spec.pos[1], spec.pos[2]);
    const homeEuler = new THREE.Euler(spec.rot[0], spec.rot[1], spec.rot[2], "XYZ");
    const homeQuat = new THREE.Quaternion().setFromEuler(homeEuler);

    group.position.copy(homePos);
    group.quaternion.copy(homeQuat);
    scene.add(group);

    rigs.set(spec.id, {
      spec,
      L,
      H,
      D,
      group,
      doorLeft,
      doorRight,
      labelMat,
      homePos,
      homeQuat,
      homeEuler,
      currentDropOffset: new THREE.Vector3(),
      currentDropEuler: new THREE.Euler(0, 0, 0, "XYZ"),
      castMeshes,
      dropStartPos: 0,
      dropTargetPos: 0,
      dropStartRZ: 0,
      dropTargetRZ: 0,
      dropStartRX: 0,
      dropTargetRX: 0,
      dropDelay: 0,
      dropDuration: 0.38,
      dropTime: 0,
      dropMode: "idle",
      bounceTime: -1,
      hoverAmount: 0,
      hoverTiltX: 0,
      hoverTiltY: 0,
      introOffsetY: 0,
      introDelay: 0,
    });
  }

  // Animated foreground semi-truck driving across the lower depot apron
  const truckNormal = getNormalMap(18, false);
  const semiTruck = buildSemiTruck(truckNormal);
  semiTruck.group.position.set(160, -830, 175);
  scene.add(semiTruck.group);

  // Opposite-direction background 3D cargo shuttle for multi-plane parallax
  const bgShuttle = createBgShuttle(truckNormal);
  bgShuttle.group.position.set(1320, -685, -180);
  bgShuttle.group.scale.setScalar(0.56);
  scene.add(bgShuttle.group);

  // Soft 3D landing dust bursts & sunlit atmospheric motes
  const dustPool = createDustBurstPool(scene);
  const sunMotes = createSunMotes(scene);

  // Warm interior PointLight that lights the open container's corrugated inner walls
  const cabinLight = new THREE.PointLight(0xffead2, 0, 520, 1.3);
  scene.add(cabinLight);

  // Build Overhead Gantry Crane (steel #E4E1DC, roughness .38, metalness .1)
  const steelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEPOT_COLORS.steel),
    roughness: 0.38,
    metalness: 0.1,
  });
  const boltMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEPOT_COLORS.bolts),
    roughness: 0.5,
    metalness: 0.2,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEPOT_COLORS.cable),
    roughness: 0.55,
    metalness: 0.15,
  });
  disposables.push(steelMat, boltMat, cableMat);

  const railGeo = new THREE.CylinderGeometry(6.5, 6.5, 9000, 14);
  railGeo.rotateZ(Math.PI / 2);
  const railMesh = new THREE.Mesh(railGeo, steelMat);
  railMesh.position.set(720, -73, -10);
  scene.add(railMesh);
  disposables.push(railGeo);

  const boltGeo = new THREE.SphereGeometry(2.2, 8, 8);
  const boltsMesh = new THREE.InstancedMesh(boltGeo, boltMat, BOLT_COUNT);
  for (let i = 0; i < BOLT_COUNT; i++) {
    const bx = 720 + (i - BOLT_COUNT / 2) * BOLT_STEP;
    _mA.makeTranslation(bx, -73, -3.5);
    boltsMesh.setMatrixAt(i, _mA);
  }
  boltsMesh.instanceMatrix.needsUpdate = true;
  boltsMesh.computeBoundingSphere();
  scene.add(boltsMesh);
  disposables.push(boltGeo);

  const trolleyGroup = new THREE.Group();
  const trolleyBodyGeo = new RoundedBoxGeometry(62, 30, 30, 4, 7);
  const trolleyBody = new THREE.Mesh(trolleyBodyGeo, steelMat);
  trolleyGroup.add(trolleyBody);

  const wheelGeo = new THREE.CylinderGeometry(6, 6, 36, 12);
  wheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-17, 17]) {
    const wheel = new THREE.Mesh(wheelGeo, steelMat);
    wheel.position.set(wx, 10, 0);
    trolleyGroup.add(wheel);
  }

  const hubGeo = new RoundedBoxGeometry(22, 16, 20, 3, 5);
  const hub = new THREE.Mesh(hubGeo, steelMat);
  hub.position.set(0, -22, 0);
  trolleyGroup.add(hub);
  const craneWorkLight = createCraneWorkLight(trolleyGroup);
  scene.add(trolleyGroup);
  disposables.push(trolleyBodyGeo, wheelGeo, hubGeo);

  // Cable unit cylinder (scaled in Y)
  const cableGeo = new THREE.CylinderGeometry(2.4, 2.4, 1, 8);
  const cableMesh = new THREE.Mesh(cableGeo, cableMat);
  scene.add(cableMesh);
  disposables.push(cableGeo);

  // Spreader assembly (height ~24)
  const spreaderGroup = new THREE.Group();
  const spreaderPlateGeo = new RoundedBoxGeometry(58, 22, 30, 3, 5);
  const spreaderPlate = new THREE.Mesh(spreaderPlateGeo, steelMat);
  spreaderGroup.add(spreaderPlate);

  const knobGeo = new THREE.CylinderGeometry(7, 7, 12, 12);
  const knob = new THREE.Mesh(knobGeo, steelMat);
  knob.position.set(0, 11, 0);
  spreaderGroup.add(knob);

  const barGeo = new THREE.BoxGeometry(90, 6, 10);
  const bar = new THREE.Mesh(barGeo, steelMat);
  bar.position.set(0, -10, 0);
  spreaderGroup.add(bar);
  scene.add(spreaderGroup);
  disposables.push(spreaderPlateGeo, knobGeo, barGeo);

  // Layout / camera state
  let layout: LayoutMetrics = {
    vw: 1440,
    vh: 900,
    k: 1,
    n: 1,
    tx: 0,
    ty: 0,
    portrait: false,
    railScreenY: 73,
    railWorldY: -73,
    wordTop: 711,
    centerWorld: new THREE.Vector3(720, -450, 0),
  };

  let trolleyX = 720;
  let lastTrolleyX = 720;
  let cableLen = REST_CABLE_LEN;
  let cableZ = 6;
  let swayAngle = 0;
  let ambientTime = 0;
  let hoveredId: DepotBoxId | null = null;
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let parallaxX = 0;
  let parallaxY = 0;
  let distDCache = 2500;
  let depotVisible = true;
  let autoTourActive = false;
  let autoTourDwell = 0;
  let autoTourIndex = 0;
  let introPlayed = false;
  let introElapsed = 0;
  let introRunning = false;
  let cabinLightTarget = 0;
  const TOUR_ORDER: DepotBoxId[] = [
    "about",
    "do",
    "work",
    "process",
    "kit",
    "archive",
    "hello",
  ];

  // Measure giant word exact baseline using canvas measureText
  const wordMeasureCanvas = document.createElement("canvas");
  const wordMeasureCtx = wordMeasureCanvas.getContext("2d")!;

  function positionWordAndGetTop(vw: number, vh: number, n: number, portrait: boolean): number {
    const text = wordEl.textContent || "TRUK DEPO";
    const testFs = 200;
    wordMeasureCtx.font = `900 ${testFs}px "Archivo X", "Archivo", sans-serif`;
    const m0 = wordMeasureCtx.measureText(text);
    const trackingAdj = text.length * -0.035 * testFs;
    const rawW = Math.max(100, m0.width + trackingAdj);
    const fs = (vw * 1.005 * testFs) / rawW;

    wordMeasureCtx.font = `900 ${fs}px "Archivo X", "Archivo", sans-serif`;
    const m = wordMeasureCtx.measureText(text);
    const fA = m.fontBoundingBoxAscent || fs * 0.85;
    const fD = m.fontBoundingBoxDescent || fs * 0.15;
    const aA = m.actualBoundingBoxAscent || fs * 0.72;

    const kRef = portrait ? vw / 1130 : Math.min(vw / 1440, vh / 900);
    const baseGap = portrait ? 34 * n : 35 * kRef;
    const bottom = baseGap - ((fs - (fA + fD)) / 2 + fD);

    stageEl.style.setProperty("--wordFS", `${fs.toFixed(2)}px`);
    stageEl.style.setProperty("--wordX", `${(-vw * 0.004).toFixed(2)}px`);
    stageEl.style.setProperty("--wordB", `${bottom.toFixed(2)}px`);

    return vh - baseGap - aA;
  }

  function updateCraneTransforms() {
    const railY = layout.railWorldY;
    railMesh.position.set(layout.centerWorld.x, railY, -10);

    for (let i = 0; i < BOLT_COUNT; i++) {
      const bx = layout.centerWorld.x + (i - BOLT_COUNT / 2) * BOLT_STEP;
      _mA.makeTranslation(bx, railY, -3.5);
      boltsMesh.setMatrixAt(i, _mA);
    }
    boltsMesh.instanceMatrix.needsUpdate = true;

    trolleyGroup.position.set(trolleyX, railY - 6, 6);

    const safeLen = Math.max(8, cableLen);
    cableMesh.scale.set(1, safeLen, 1);
    const cableTopY = railY - 31;
    const halfShiftX = Math.sin(swayAngle) * (safeLen * 0.5);
    const dropY = Math.cos(swayAngle) * safeLen;
    cableMesh.position.set(trolleyX + halfShiftX, cableTopY - dropY * 0.5, cableZ);
    cableMesh.rotation.z = swayAngle;

    const fullShiftX = Math.sin(swayAngle) * safeLen;
    spreaderGroup.position.set(
      trolleyX + fullShiftX,
      cableTopY - dropY - SPREADER_H / 2 + 4,
      cableZ
    );
    spreaderGroup.rotation.z = swayAngle * 0.7;
  }

  function getHangTarget(rig: ContainerRig): { pos: THREE.Vector3; scale: number } {
    const { vw, vh, k, railWorldY, centerWorld, portrait } = layout;
    if (!portrait) {
      const bodyH = Math.max(218 * k, Math.min(170, vh * 0.42)) / k;
      const fitH = bodyH;
      const fitW = 2.5 * bodyH;
      const s = Math.min(fitW / rig.L, fitH / rig.H);
      const y = railWorldY - 48 * Math.min(1, bodyH / 218) - (rig.H * s) / 2;
      return {
        pos: new THREE.Vector3(centerWorld.x, y, 70),
        scale: s,
      };
    } else {
      const pileTopY = -360;
      const topLimit = railWorldY - 40;
      const botLimit = pileTopY + 30;
      const gap = Math.max(180, topLimit - botLimit);
      const fitW = (vw * (vw < 360 ? 0.93 : 0.86)) / k;
      const fitH = Math.min(0.62 * fitW, gap * 0.8);
      const s = Math.min(fitW / rig.L, fitH / rig.H);
      const y = (topLimit + botLimit) / 2 + 10;
      return {
        pos: new THREE.Vector3(centerWorld.x, y, 70),
        scale: s,
      };
    }
  }

  function getContainerAttachWorld(rig: ContainerRig, out: THREE.Vector3): THREE.Vector3 {
    out.set(0, rig.H / 2, 0);
    rig.group.updateMatrixWorld(true);
    return out.applyMatrix4(rig.group.matrixWorld);
  }

  function projectInteriorCardRect(
    rig: ContainerRig,
    targetPos: THREE.Vector3,
    targetScale: number
  ): CardRect {
    const halfW = (rig.L / 2 - FRAME_F) * targetScale;
    const halfH = (rig.H / 2 - FRAME_F) * targetScale;
    const backZ = (-rig.D / 2 + WALL_T) * targetScale + targetPos.z;

    const corners: [number, number][] = [
      [-halfW, halfH],
      [halfW, halfH],
      [-halfW, -halfH],
      [halfW, -halfH],
    ];

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    camera.updateMatrixWorld(true);
    for (const [cx, cy] of corners) {
      _vC.set(targetPos.x + cx, targetPos.y + cy, backZ).project(camera);
      const sx = ((_vC.x + 1) / 2) * layout.vw;
      const sy = ((-_vC.y + 1) / 2) * layout.vh;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }

    const width = Math.max(40, maxX - minX);
    const height = Math.max(40, maxY - minY);
    const scaleC = Math.min(height / 200, width / 480);
    return {
      left: minX,
      top: minY,
      width,
      height,
      scaleC,
      tight: height < 112,
    };
  }

  function checkPillOverlap(rig: ContainerRig, rect: CardRect): boolean {
    const pillRect = pillEl.getBoundingClientRect();
    const stageRect = stageEl.getBoundingClientRect();
    if (pillRect.width === 0 || pillRect.height === 0) return false;
    const pLeft = pillRect.left - stageRect.left;
    const pRight = pillRect.right - stageRect.left;
    const pTop = pillRect.top - stageRect.top;
    const pBottom = pillRect.bottom - stageRect.top;

    // Expand horizontal bounds slightly to account for open gatefold doors
    const extraW = rect.width * (layout.portrait ? 0.14 : 0.24);
    const bLeft = rect.left - extraW;
    const bRight = rect.left + rect.width + extraW;
    const bTop = rect.top - 16;
    const bBottom = rect.top + rect.height + 16;

    return !(bRight < pLeft || bLeft > pRight || bBottom < pTop || bTop > pBottom);
  }

  function setBoxShadows(rig: ContainerRig, enabled: boolean) {
    for (const m of rig.castMeshes) {
      m.castShadow = enabled;
    }
  }

  // Trigger dependent boxes falling down or riding back up
  function triggerDrops(liftedId: DepotBoxId, mode: "down" | "up") {
    const rules = DROP_RULES[liftedId];
    if (!rules) return;
    for (const rule of rules) {
      const r = rigs.get(rule.id);
      if (!r) continue;
      r.dropMode = mode;
      r.dropTime = 0;
      r.dropDelay = mode === "down" ? 0 : 0;
      r.dropDuration = mode === "down" ? 0.38 : 0.3;
      r.dropStartPos = r.currentDropOffset.y;
      r.dropTargetPos = mode === "down" ? -rule.dropY : 0;
      r.dropStartRZ = r.currentDropEuler.z;
      r.dropTargetRZ = mode === "down" ? rule.addRotZ : 0;
      r.dropStartRX = r.currentDropEuler.x;
      r.dropTargetRX = mode === "down" ? rule.addRotX : 0;
      if (prefersReduced) {
        r.currentDropOffset.y = r.dropTargetPos;
        r.currentDropEuler.z = r.dropTargetRZ;
        r.currentDropEuler.x = r.dropTargetRX;
        r.dropMode = "idle";
        applyRigRestPose(r);
      }
    }
  }

  function applyRigRestPose(rig: ContainerRig) {
    let bounceY = 0;
    if (rig.bounceTime >= 0) {
      const bt = clamp(rig.bounceTime / 0.18, 0, 1);
      bounceY = Math.sin(Math.PI * bt) * (1 - bt) * 4;
    }
    const hoverLift = rig.hoverAmount * 6.5;
    rig.group.position.set(
      rig.homePos.x,
      rig.homePos.y + rig.currentDropOffset.y + bounceY + hoverLift + rig.introOffsetY,
      rig.homePos.z + rig.hoverAmount * 6
    );
    _eA.set(
      rig.homeEuler.x + rig.currentDropEuler.x + rig.hoverTiltX,
      rig.homeEuler.y + rig.hoverTiltY,
      rig.homeEuler.z + rig.currentDropEuler.z,
      "XYZ"
    );
    rig.group.quaternion.setFromEuler(_eA);
    rig.group.scale.setScalar(1 + rig.hoverAmount * 0.025);
  }

  function updateAllDrops(dt: number): boolean {
    let active = false;
    for (const rig of rigs.values()) {
      if (rig.dropMode !== "idle") {
        active = true;
        rig.dropTime += dt;
        const p = clamp(rig.dropTime / rig.dropDuration, 0, 1);
        const e = rig.dropMode === "down" ? easeInQuad(p) : easeOutQuad(p);
        rig.currentDropOffset.y = lerp(rig.dropStartPos, rig.dropTargetPos, e);
        rig.currentDropEuler.z = lerp(rig.dropStartRZ, rig.dropTargetRZ, e);
        rig.currentDropEuler.x = lerp(rig.dropStartRX, rig.dropTargetRX, e);
        if (p >= 1) {
          if (rig.dropMode === "down") {
            rig.bounceTime = 0;
            dustPool.burst(
              rig.homePos.x,
              rig.homePos.y + rig.currentDropOffset.y - rig.H * 0.45,
              rig.homePos.z + 18,
              7,
              rig.L * 0.55
            );
          }
          rig.dropMode = "idle";
        }
        applyRigRestPose(rig);
      } else if (rig.bounceTime >= 0) {
        active = true;
        rig.bounceTime += dt;
        applyRigRestPose(rig);
        if (rig.bounceTime >= 0.18) {
          rig.bounceTime = -1;
          applyRigRestPose(rig);
        }
      }
    }
    return active;
  }

  function attachCraneToRig(rig: ContainerRig) {
    getContainerAttachWorld(rig, _vA);
    trolleyX = _vA.x;
    cableZ = _vA.z;
    const cableTopY = layout.railWorldY - 31;
    cableLen = Math.max(8, cableTopY - (_vA.y + SPREADER_H - 4));
    updateCraneTransforms();
  }

  // State machine
  let anim: AnimState = { phase: "idle" };
  let queuedId: DepotBoxId | null = null;
  let lastOpenId: DepotBoxId | null = null;

  function emitClosedCard() {
    callbacks.onCardState({
      boxId: null,
      rect: null,
      visible: false,
      pillHidden: false,
    });
  }

  function startPick(id: DepotBoxId) {
    const rig = rigs.get(id);
    if (!rig) return;

    if (prefersReduced) {
      // Close any currently open container immediately
      for (const other of rigs.values()) {
        other.doorLeft.rotation.y = 0;
        other.doorRight.rotation.y = 0;
        other.labelMat.opacity = 1;
        other.currentDropOffset.set(0, 0, 0);
        other.currentDropEuler.set(0, 0, 0);
        other.dropMode = "idle";
        other.bounceTime = -1;
        applyRigRestPose(other);
        setBoxShadows(other, true);
      }
      triggerDrops(id, "down");
      const target = getHangTarget(rig);
      rig.group.position.copy(target.pos);
      rig.group.quaternion.copy(_qId);
      rig.group.scale.setScalar(target.scale);
      setBoxShadows(rig, false);
      const openTheta = THREE.MathUtils.degToRad(layout.portrait ? 98 : 122);
      rig.doorLeft.rotation.y = -openTheta;
      rig.doorRight.rotation.y = openTheta;
      rig.labelMat.opacity = 0;
      attachCraneToRig(rig);
      const rect = projectInteriorCardRect(rig, target.pos, target.scale);
      const pillHidden = checkPillOverlap(rig, rect);
      anim = { phase: "open", id, targetPos: target.pos.clone(), targetScale: target.scale };
      lastOpenId = id;
      callbacks.onCardState({ boxId: id, rect, visible: true, pillHidden });
      requestDraw();
      return;
    }

    getContainerAttachWorld(rig, _vB);
    const dist = Math.abs(_vB.x - trolleyX);
    anim = {
      phase: "travel",
      id,
      t: 0,
      dur: 0.22 + dist / 2600,
      fromX: trolleyX,
      toX: _vB.x,
    };
    requestDraw();
  }

  function startClose(id: DepotBoxId, targetPos: THREE.Vector3, targetScale: number) {
    if (prefersReduced) {
      const rig = rigs.get(id);
      if (rig) {
        rig.doorLeft.rotation.y = 0;
        rig.doorRight.rotation.y = 0;
        rig.labelMat.opacity = 1;
        setBoxShadows(rig, true);
        applyRigRestPose(rig);
      }
      triggerDrops(id, "up");
      trolleyX = layout.centerWorld.x;
      cableZ = 6;
      cableLen = REST_CABLE_LEN;
      updateCraneTransforms();
      emitClosedCard();
      lastOpenId = null;
      anim = { phase: "idle" };
      if (queuedId && queuedId !== id) {
        const next = queuedId;
        queuedId = null;
        startPick(next);
      } else {
        queuedId = null;
      }
      requestDraw();
      return;
    }

    callbacks.onCardState({
      boxId: id,
      rect: null,
      visible: false,
      pillHidden: false,
    });
    anim = {
      phase: "closingDoors",
      id,
      t: 0,
      dur: 0.17,
      targetPos: targetPos.clone(),
      targetScale,
    };
    requestDraw();
  }

  function setAutoTour(active: boolean) {
    autoTourActive = active;
    autoTourDwell = 0;
    callbacks.onAutoTourChange?.(active);
    if (active) {
      if (anim.phase === "idle") {
        const nextId = TOUR_ORDER[autoTourIndex % TOUR_ORDER.length];
        autoTourIndex = (autoTourIndex + 1) % TOUR_ORDER.length;
        startPick(nextId);
      }
      requestDraw();
    }
  }

  function pickById(id: DepotBoxId, fromTour = false) {
    if (!fromTour && autoTourActive) {
      autoTourActive = false;
      callbacks.onAutoTourChange?.(false);
    }
    if (anim.phase === "idle") {
      queuedId = null;
      startPick(id);
      return;
    }
    if (anim.phase === "open") {
      if (anim.id === id) {
        queuedId = null;
        startClose(anim.id, anim.targetPos, anim.targetScale);
      } else {
        queuedId = id;
        startClose(anim.id, anim.targetPos, anim.targetScale);
      }
      return;
    }
    // Keep only latest click during animation
    queuedId = id;
  }

  function closeIfOpen() {
    if (autoTourActive) {
      autoTourActive = false;
      callbacks.onAutoTourChange?.(false);
    }
    if (anim.phase === "open") {
      queuedId = null;
      startClose(anim.id, anim.targetPos, anim.targetScale);
    }
  }

  function updateLayout() {
    const rect = stageEl.getBoundingClientRect();
    const vw = Math.max(320, rect.width || window.innerWidth);
    const vh = Math.max(320, rect.height || window.innerHeight);
    const portrait = vw / vh < 1.05;

    let k: number;
    let n: number;
    let tx: number;
    let ty: number;
    let wordTop: number;

    if (!portrait) {
      k = Math.min(vw / 1440, vh / 900);
      n = Math.max(0.62, k);
      tx = (vw - 1440 * k) / 2;
      ty = vh - 900 * k;
      wordTop = positionWordAndGetTop(vw, vh, n, false);
    } else {
      n = Math.min(1, Math.max(0.62, vw / 560));
      wordTop = positionWordAndGetTop(vw, vh, n, true);
      k = vw / 1130;
      tx = vw / 2 - 768 * k;
      ty = wordTop - 716 * k;
    }

    const railScreenY = Math.max(73 * k, 73 * n);
    const railWorldY = -(railScreenY - ty) / k;
    const centerWorld = new THREE.Vector3(
      (vw / 2 - tx) / k,
      -(vh / 2 - ty) / k,
      0
    );

    layout = {
      vw,
      vh,
      k,
      n,
      tx,
      ty,
      portrait,
      railScreenY,
      railWorldY,
      wordTop,
      centerWorld,
    };

    stageEl.style.setProperty("--k", String(k));
    stageEl.style.setProperty("--n", String(n));
    stageEl.style.setProperty("--rail", `${railScreenY.toFixed(2)}px`);

    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    const halfWorldH = vh / k / 2;
    const distD = halfWorldH / Math.tan(THREE.MathUtils.degToRad(10));
    distDCache = distD;
    camera.near = 0.3 * distD;
    camera.far = 3 * distD;
    const pitch = THREE.MathUtils.degToRad(8);
    camera.position.set(
      centerWorld.x + parallaxX,
      centerWorld.y + Math.sin(pitch) * distD + parallaxY,
      centerWorld.z + Math.cos(pitch) * distD
    );
    camera.lookAt(centerWorld);
    camera.updateProjectionMatrix();

    // Update lighting rig & shadow frustum relative to center
    keyLight.position.set(centerWorld.x - 500, centerWorld.y + 1500, 1100);
    keyLight.target.position.copy(centerWorld);
    const shadowHalf = (Math.max(vw, vh) / k) * 0.75;
    keyLight.shadow.camera.left = -shadowHalf;
    keyLight.shadow.camera.right = shadowHalf;
    keyLight.shadow.camera.top = shadowHalf;
    keyLight.shadow.camera.bottom = -shadowHalf;
    keyLight.shadow.camera.near = 100;
    keyLight.shadow.camera.far = 4200;
    keyLight.shadow.camera.updateProjectionMatrix();

    fillLight.position.set(centerWorld.x + 900, centerWorld.y + 200, 900);
    shadowPlane.position.set(centerWorld.x, -742, 0);

    // Re-place open container & card cleanly on resize
    if (anim.phase === "open") {
      const rig = rigs.get(anim.id);
      if (rig) {
        const target = getHangTarget(rig);
        anim.targetPos.copy(target.pos);
        anim.targetScale = target.scale;
        rig.group.position.copy(target.pos);
        rig.group.scale.setScalar(target.scale);
        const openTheta = THREE.MathUtils.degToRad(portrait ? 98 : 122);
        rig.doorLeft.rotation.y = -openTheta;
        rig.doorRight.rotation.y = openTheta;
        attachCraneToRig(rig);
        const cardRect = projectInteriorCardRect(rig, target.pos, target.scale);
        const pillHidden = checkPillOverlap(rig, cardRect);
        callbacks.onCardState({
          boxId: anim.id,
          rect: cardRect,
          visible: true,
          pillHidden,
        });
      }
    } else if (anim.phase === "idle") {
      updateCraneTransforms();
    }
  }

  function stepAnimation(dt: number): boolean {
    const dropsActive = updateAllDrops(dt);
    const dustActive = dustPool.update(dt);
    let active = dropsActive || dustActive || (!prefersReduced && depotVisible);

    // One-shot staggered 3D drop-in cascade when depot enters view
    if (introRunning && !prefersReduced) {
      active = true;
      introElapsed += dt;
      let anyLeft = false;
      for (const rig of rigs.values()) {
        const localT = introElapsed - rig.introDelay;
        if (localT < 0) {
          anyLeft = true;
          continue;
        }
        const p = clamp(localT / 0.52, 0, 1);
        const eased = easeOutCubic(p);
        const prevOffset = rig.introOffsetY;
        rig.introOffsetY = (1 - eased) * 56;
        if (prevOffset > 2 && rig.introOffsetY <= 2) {
          dustPool.burst(
            rig.homePos.x,
            rig.homePos.y - rig.H * 0.46,
            rig.homePos.z + 16,
            5,
            rig.L * 0.42
          );
        }
        applyRigRestPose(rig);
        if (p < 1) anyLeft = true;
      }
      if (!anyLeft) introRunning = false;
    }

    // Living ambient depot updates (paused only under reduced motion or off-screen)
    if (!prefersReduced && depotVisible) {
      ambientTime += dt;

      // Drive the foreground 3D semi-truck across the lower cream word apron
      const minX = layout.centerWorld.x - layout.vw / layout.k / 2;
      const maxX = layout.centerWorld.x + layout.vw / layout.k / 2;
      semiTruck.group.position.y = layout.portrait ? -822 : -834;
      semiTruck.group.scale.setScalar(layout.portrait ? 0.78 : 0.92);
      semiTruck.update(dt, minX, maxX);

      // Drive the opposite-direction background 3D shuttle behind the pile
      bgShuttle.group.position.y = layout.portrait ? -692 : -686;
      bgShuttle.update(dt, minX, maxX);

      // Sunlit floating dust motes & overhead crane strobe + light cone
      sunMotes.update(dt);
      const craneBusy = anim.phase !== "idle" && anim.phase !== "open";
      craneWorkLight.update(ambientTime, craneBusy);

      // Smooth warm interior PointLight inside the open container
      cabinLight.intensity = THREE.MathUtils.damp(
        cabinLight.intensity,
        cabinLightTarget,
        6,
        dt
      );

      // Gentle camera parallax driven by pointer position
      parallaxX = THREE.MathUtils.damp(parallaxX, pointerTargetX * 22, 3.2, dt);
      parallaxY = THREE.MathUtils.damp(parallaxY, pointerTargetY * 12, 3.2, dt);
      const pitch = THREE.MathUtils.degToRad(8);
      camera.position.set(
        layout.centerWorld.x + parallaxX,
        layout.centerWorld.y + Math.sin(pitch) * distDCache + parallaxY,
        layout.centerWorld.z + Math.cos(pitch) * distDCache
      );
      camera.lookAt(layout.centerWorld);
    }

    // Tactile hover lift + magnetic 3D tilt on resting containers
    for (const rig of rigs.values()) {
      const isLifted =
        (anim.phase === "hoist" ||
          anim.phase === "opening" ||
          anim.phase === "open" ||
          anim.phase === "closingDoors" ||
          anim.phase === "closePause" ||
          anim.phase === "lowering" ||
          anim.phase === "landBounce") &&
        anim.id === rig.spec.id;
      if (isLifted) {
        rig.hoverAmount = 0;
        rig.hoverTiltX = 0;
        rig.hoverTiltY = 0;
        continue;
      }
      const isHovered = !prefersReduced && hoveredId === rig.spec.id && anim.phase === "idle";
      const targetHover = isHovered ? 1 : 0;
      const targetTiltX = isHovered ? -pointerTargetY * 0.045 : 0;
      const targetTiltY = isHovered ? pointerTargetX * 0.055 : 0;
      if (
        Math.abs(rig.hoverAmount - targetHover) > 0.002 ||
        Math.abs(rig.hoverTiltX - targetTiltX) > 0.001 ||
        Math.abs(rig.hoverTiltY - targetTiltY) > 0.001
      ) {
        rig.hoverAmount = THREE.MathUtils.damp(rig.hoverAmount, targetHover, 9, dt);
        rig.hoverTiltX = THREE.MathUtils.damp(rig.hoverTiltX, targetTiltX, 7.5, dt);
        rig.hoverTiltY = THREE.MathUtils.damp(rig.hoverTiltY, targetTiltY, 7.5, dt);
        applyRigRestPose(rig);
        active = true;
      }
    }

    const openTheta = THREE.MathUtils.degToRad(layout.portrait ? 98 : 122);

    switch (anim.phase) {
      case "idle":
        if (!prefersReduced && depotVisible) {
          // Gentle gantry patrol & velocity-coupled pendulum sway
          const patrolX = layout.centerWorld.x + Math.sin(ambientTime * 0.42) * 200;
          trolleyX = THREE.MathUtils.damp(trolleyX, patrolX, 2.2, dt);
          const vx = (trolleyX - lastTrolleyX) / Math.max(0.001, dt);
          lastTrolleyX = trolleyX;
          const targetSway = clamp(-vx * 0.00055, -0.09, 0.09) + Math.sin(ambientTime * 1.4) * 0.018;
          swayAngle = THREE.MathUtils.damp(swayAngle, targetSway, 5.5, dt);
          updateCraneTransforms();
        }
        if (autoTourActive) {
          const nextId = TOUR_ORDER[autoTourIndex % TOUR_ORDER.length];
          autoTourIndex = (autoTourIndex + 1) % TOUR_ORDER.length;
          startPick(nextId);
        }
        break;

      case "travel": {
        active = true;
        swayAngle = THREE.MathUtils.damp(swayAngle, 0, 8, dt);
        anim.t += dt;
        const p = clamp(anim.t / anim.dur, 0, 1);
        trolleyX = lerp(anim.fromX, anim.toX, easeInOutCubic(p));
        lastTrolleyX = trolleyX;
        updateCraneTransforms();
        if (p >= 1) {
          const rig = rigs.get(anim.id)!;
          getContainerAttachWorld(rig, _vA);
          const targetLen = Math.max(
            8,
            layout.railWorldY - 31 - (_vA.y + SPREADER_H - 4)
          );
          cableZ = _vA.z;
          anim = {
            phase: "lowerCable",
            id: anim.id,
            t: 0,
            dur: 0.36,
            fromLen: cableLen,
            toLen: targetLen,
          };
        }
        break;
      }

      case "lowerCable": {
        active = true;
        anim.t += dt;
        const p = clamp(anim.t / anim.dur, 0, 1);
        cableLen = lerp(anim.fromLen, anim.toLen, easeOutQuad(p));
        updateCraneTransforms();
        if (p >= 1) {
          anim = { phase: "grabPause", id: anim.id, t: 0, dur: 0.08 };
        }
        break;
      }

      case "grabPause": {
        active = true;
        anim.t += dt;
        if (anim.t >= anim.dur) {
          const rig = rigs.get(anim.id)!;
          setBoxShadows(rig, false);
          const target = getHangTarget(rig);
          anim = {
            phase: "hoist",
            id: anim.id,
            t: 0,
            dur: 0.55,
            dropsTriggered: false,
            targetPos: target.pos,
            targetScale: target.scale,
          };
        }
        break;
      }

      case "hoist": {
        active = true;
        anim.t += dt;
        if (!anim.dropsTriggered && anim.t >= 0.12) {
          anim.dropsTriggered = true;
          triggerDrops(anim.id, "down");
        }
        const rig = rigs.get(anim.id)!;
        const p = clamp(anim.t / anim.dur, 0, 1);
        const e = easeOutQuad(p);
        rig.group.position.lerpVectors(rig.homePos, anim.targetPos, e);
        _qA.copy(rig.homeQuat).slerp(_qId, e);
        rig.group.quaternion.copy(_qA);
        rig.group.scale.setScalar(lerp(1, anim.targetScale, e));
        attachCraneToRig(rig);

        if (p >= 1) {
          anim = {
            phase: "opening",
            id: anim.id,
            t: 0,
            swingT: 0,
            cardPlaced: false,
            cardShown: false,
            targetPos: anim.targetPos,
            targetScale: anim.targetScale,
          };
        }
        break;
      }

      case "opening": {
        active = true;
        anim.t += dt;
        anim.swingT += dt;
        const rig = rigs.get(anim.id)!;

        // Doors open over 0.42s ease-out cubic
        const dp = clamp(anim.t / 0.42, 0, 1);
        const da = easeOutCubic(dp);
        rig.doorLeft.rotation.y = -openTheta * da;
        rig.doorRight.rotation.y = openTheta * da;
        rig.labelMat.opacity = clamp(1 - 8 * da, 0, 1);

        // Aim & warm up interior cabin light while doors swing open
        cabinLight.position.set(anim.targetPos.x, anim.targetPos.y + 10, anim.targetPos.z + 115);
        cabinLightTarget = 1.6;

        // Settling swing over 0.7s
        const sp = clamp(anim.swingT / 0.7, 0, 1);
        const rz = 0.03 * Math.sin(3 * Math.PI * sp) * (1 - sp);
        _eA.set(0, 0, rz, "XYZ");
        rig.group.quaternion.setFromEuler(_eA);
        attachCraneToRig(rig);

        if (!anim.cardPlaced && anim.t >= 0.05) {
          anim.cardPlaced = true;
          const cardRect = projectInteriorCardRect(rig, anim.targetPos, anim.targetScale);
          const pillHidden = checkPillOverlap(rig, cardRect);
          callbacks.onCardState({
            boxId: anim.id,
            rect: cardRect,
            visible: false,
            pillHidden,
          });
        }

        if (!anim.cardShown && anim.t >= 0.2) {
          anim.cardShown = true;
          const cardRect = projectInteriorCardRect(rig, anim.targetPos, anim.targetScale);
          const pillHidden = checkPillOverlap(rig, cardRect);
          callbacks.onCardState({
            boxId: anim.id,
            rect: cardRect,
            visible: true,
            pillHidden,
          });
        }

        if (anim.swingT >= 0.7 && dp >= 1 && anim.cardShown) {
          rig.group.quaternion.copy(_qId);
          attachCraneToRig(rig);
          lastOpenId = anim.id;
          anim = {
            phase: "open",
            id: anim.id,
            targetPos: anim.targetPos,
            targetScale: anim.targetScale,
          };
        }
        break;
      }

      case "open":
        if (autoTourActive) {
          active = true;
          autoTourDwell += dt;
          if (autoTourDwell >= 3.4) {
            autoTourDwell = 0;
            const nextId = TOUR_ORDER[autoTourIndex % TOUR_ORDER.length];
            autoTourIndex = (autoTourIndex + 1) % TOUR_ORDER.length;
            queuedId = nextId;
            startClose(anim.id, anim.targetPos, anim.targetScale);
          }
        }
        break;

      case "closingDoors": {
        active = true;
        anim.t += dt;
        const rig = rigs.get(anim.id)!;
        const p = clamp(anim.t / anim.dur, 0, 1);
        const a = 1 - easeInQuad(p);
        rig.doorLeft.rotation.y = -openTheta * a;
        rig.doorRight.rotation.y = openTheta * a;
        rig.labelMat.opacity = clamp(1 - 8 * a, 0, 1);
        cabinLightTarget = 0;
        if (p >= 1) {
          rig.doorLeft.rotation.y = 0;
          rig.doorRight.rotation.y = 0;
          rig.labelMat.opacity = 1;
          anim = { phase: "closePause", id: anim.id, t: 0, dur: 0.06 };
        }
        break;
      }

      case "closePause": {
        active = true;
        anim.t += dt;
        if (anim.t >= anim.dur) {
          const rig = rigs.get(anim.id)!;
          anim = {
            phase: "lowering",
            id: anim.id,
            t: 0,
            dur: 0.42,
            fromPos: rig.group.position.clone(),
            fromScale: rig.group.scale.x,
            restoreTriggered: false,
          };
        }
        break;
      }

      case "lowering": {
        active = true;
        anim.t += dt;
        if (!anim.restoreTriggered && anim.t >= 0.24) {
          anim.restoreTriggered = true;
          triggerDrops(anim.id, "up");
        }
        const rig = rigs.get(anim.id)!;
        const p = clamp(anim.t / anim.dur, 0, 1);
        const e = easeInOutQuad(p);
        rig.group.position.lerpVectors(anim.fromPos, rig.homePos, e);
        _qA.copy(_qId).slerp(rig.homeQuat, e);
        rig.group.quaternion.copy(_qA);
        rig.group.scale.setScalar(lerp(anim.fromScale, 1, e));
        attachCraneToRig(rig);

        if (p >= 1) {
          setBoxShadows(rig, true);
          dustPool.burst(
            rig.homePos.x,
            rig.homePos.y - rig.H * 0.45,
            rig.homePos.z + 20,
            9,
            rig.L * 0.6
          );
          anim = { phase: "landBounce", id: anim.id, t: 0, dur: 0.2 };
        }
        break;
      }

      case "landBounce": {
        active = true;
        anim.t += dt;
        const rig = rigs.get(anim.id)!;
        const p = clamp(anim.t / anim.dur, 0, 1);
        const bounce = Math.sin(Math.PI * p) * (1 - p) * 5;
        rig.group.position.set(rig.homePos.x, rig.homePos.y + bounce, rig.homePos.z);
        if (p >= 1) {
          applyRigRestPose(rig);
          lastOpenId = null;
          anim = {
            phase: "retractCable",
            t: 0,
            dur: 0.3,
            fromLen: cableLen,
          };
        }
        break;
      }

      case "retractCable": {
        active = true;
        anim.t += dt;
        const p = clamp(anim.t / anim.dur, 0, 1);
        cableLen = lerp(anim.fromLen, REST_CABLE_LEN, easeOutQuad(p));
        updateCraneTransforms();
        if (p >= 1) {
          cableLen = REST_CABLE_LEN;
          updateCraneTransforms();
          anim = { phase: "idle" };
          if (queuedId && queuedId !== lastOpenId) {
            const next = queuedId;
            queuedId = null;
            startPick(next);
          } else {
            queuedId = null;
          }
        }
        break;
      }
    }

    return active;
  }

  // Coalesced on-demand render loop (software-WebGL safe)
  let frameId = 0;
  let timerId = 0;
  let renderBusy = false;
  let renderDirty = false;
  let destroyed = false;
  let lastTickMs = performance.now();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== "function") {
      timerId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (destroyed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        timerId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        timerId = window.setTimeout(cb, 80);
      }
    };
    timerId = window.setTimeout(poll, 5);
  }

  function requestDraw() {
    if (destroyed) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = requestAnimationFrame((now) => {
      if (destroyed) return;
      renderDirty = false;
      const dt = clamp((now - lastTickMs) / 1000, 0.001, 0.05);
      lastTickMs = now;
      const stillActive = stepAnimation(dt);
      renderer.render(scene, camera);
      const done = () => {
        renderBusy = false;
        if (stillActive || renderDirty) {
          requestDraw();
        }
      };
      if (isSoftwareGl && stillActive) {
        afterDraw(done);
      } else {
        done();
      }
    });
  }

  // Raycasting interaction
  const raycaster = new THREE.Raycaster();
  let lastHoverCheck = 0;

  function pickAtEvent(e: MouseEvent | PointerEvent): DepotBoxId | null {
    const rect = renderer.domElement.getBoundingClientRect();
    _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(_ndc, camera);
    const hits = raycaster.intersectObjects(pickTargets, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.boxId as DepotBoxId) || null;
    }
    return null;
  }

  const onPointerMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerTargetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerTargetY = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
    }
    const now = performance.now();
    if (now - lastHoverCheck < 40) return;
    lastHoverCheck = now;
    const hit = pickAtEvent(e);
    hoveredId = hit;
    renderer.domElement.style.cursor = hit ? "pointer" : "default";
  };

  const onPointerLeave = () => {
    hoveredId = null;
    pointerTargetX = 0;
    pointerTargetY = 0;
  };

  const onClick = (e: MouseEvent) => {
    const hit = pickAtEvent(e);
    if (hit) {
      pickById(hit);
    } else if (anim.phase === "open") {
      closeIfOpen();
    }
  };

  renderer.domElement.addEventListener("pointermove", onPointerMove, { passive: true });
  renderer.domElement.addEventListener("pointerleave", onPointerLeave, { passive: true });
  renderer.domElement.addEventListener("click", onClick);

  const onResize = () => {
    updateLayout();
    requestDraw();
  };
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("orientationchange", onResize, { passive: true });

  // Pause continuous depot loop when scrolled out of view + trigger 3D entrance cascade once
  let visObserver: IntersectionObserver | null = null;
  if ("IntersectionObserver" in window) {
    visObserver = new IntersectionObserver(
      (entries) => {
        const nowVis = entries.some((entry) => entry.isIntersecting);
        depotVisible = nowVis;
        if (nowVis) {
          if (!introPlayed && !prefersReduced) {
            introPlayed = true;
            introRunning = true;
            introElapsed = 0;
            let idx = 0;
            for (const rig of rigs.values()) {
              rig.introOffsetY = 56;
              rig.introDelay = idx * 0.06;
              applyRigRestPose(rig);
              idx++;
            }
          }
          lastTickMs = performance.now();
          requestDraw();
        }
      },
      { threshold: 0.08 }
    );
    visObserver.observe(stageEl);
  }

  // Initial layout, shader compile (skip on software WebGL), and draw
  updateLayout();
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }
  requestDraw();

  return {
    pickById: (id) => pickById(id, false),
    closeIfOpen,
    setAutoTour,
    dispose: () => {
      destroyed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      visObserver?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("click", onClick);
      semiTruck.dispose();
      bgShuttle.dispose();
      dustPool.dispose();
      sunMotes.dispose();
      craneWorkLight.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === canvasHost) {
        canvasHost.removeChild(renderer.domElement);
      }
    },
  };
}
