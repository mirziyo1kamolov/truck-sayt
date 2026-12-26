import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DEPOT_COLORS } from "./depotData";

interface DustPuff {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
}

export interface DustBurstPool {
  burst: (x: number, y: number, z: number, count?: number, spread?: number) => void;
  update: (dt: number) => boolean;
  dispose: () => void;
}

/** Pooled soft 3D dust bursts triggered when containers land or drop */
export function createDustBurstPool(scene: THREE.Scene): DustBurstPool {
  const geo = new THREE.SphereGeometry(5.5, 8, 8);
  const puffs: DustPuff[] = [];
  const total = 32;
  let cursor = 0;

  for (let i = 0; i < total; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#f6ede1"),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    scene.add(mesh);
    puffs.push({ mesh, mat, age: 99, maxAge: 0.7, vx: 0, vy: 0, vz: 0 });
  }

  return {
    burst: (x, y, z, count = 8, spread = 85) => {
      for (let i = 0; i < count; i++) {
        const p = puffs[cursor];
        cursor = (cursor + 1) % total;
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 28 + Math.random() * 44;
        p.age = 0;
        p.maxAge = 0.55 + Math.random() * 0.35;
        p.vx = Math.cos(angle) * speed;
        p.vy = 14 + Math.random() * 28;
        p.vz = Math.sin(angle) * speed * 0.45;
        p.mesh.position.set(
          x + (Math.random() - 0.5) * spread,
          y,
          z + (Math.random() - 0.5) * 32
        );
        p.mesh.scale.setScalar(0.55 + Math.random() * 0.4);
        p.mesh.visible = true;
      }
    },
    update: (dt) => {
      let alive = false;
      for (const p of puffs) {
        if (p.age >= p.maxAge) {
          p.mesh.visible = false;
          continue;
        }
        alive = true;
        p.age += dt;
        const t = p.age / p.maxAge;
        const drag = Math.max(0, 1 - dt * 2.2);
        p.vx *= drag;
        p.vz *= drag;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.setScalar(0.6 + t * 2.3);
        p.mat.opacity = (1 - t) * (1 - t) * 0.36;
      }
      return alive;
    },
    dispose: () => {
      for (const p of puffs) {
        scene.remove(p.mesh);
        p.mat.dispose();
      }
      geo.dispose();
    },
  };
}

export interface SunMotes {
  update: (dt: number) => void;
  dispose: () => void;
}

/** Floating warm sunlit dust motes giving atmospheric 3D depth across the depot */
export function createSunMotes(scene: THREE.Scene): SunMotes {
  const count = 52;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = Math.random() * 1700 - 130;
    positions[i * 3 + 1] = -Math.random() * 880 - 60;
    positions[i * 3 + 2] = Math.random() * 420 - 180;
    speeds[i] = 10 + Math.random() * 18;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, "rgba(246, 237, 225, 0.95)");
  grad.addColorStop(0.45, "rgba(246, 237, 225, 0.35)");
  grad.addColorStop(1, "rgba(246, 237, 225, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);

  const spriteTex = new THREE.CanvasTexture(canvas);
  spriteTex.colorSpace = THREE.SRGBColorSpace;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    map: spriteTex,
    size: 13,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  let elapsed = 0;
  return {
    update: (dt) => {
      elapsed += dt;
      const attr = geo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        let x = attr.getX(i) + speeds[i] * dt * 0.45;
        let y = attr.getY(i) + Math.sin(elapsed * 0.9 + phases[i]) * 7 * dt;
        const z = attr.getZ(i) + Math.cos(elapsed * 0.65 + phases[i]) * 5 * dt;
        if (x > 1620) x = -140;
        if (y > -50) y = -860;
        if (y < -900) y = -90;
        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
    },
    dispose: () => {
      scene.remove(points);
      geo.dispose();
      mat.dispose();
      spriteTex.dispose();
    },
  };
}

export interface CraneWorkLight {
  update: (elapsed: number, activeWork: boolean) => void;
  dispose: () => void;
}

/** Amber strobe beacon on top of gantry trolley + subtle downward work-light cone */
export function createCraneWorkLight(trolleyGroup: THREE.Group): CraneWorkLight {
  const beaconGeo = new THREE.CylinderGeometry(4.2, 5.2, 7, 12);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEPOT_COLORS.mustard),
    emissive: new THREE.Color(DEPOT_COLORS.mustard),
    emissiveIntensity: 0.65,
    roughness: 0.22,
  });
  const beacon = new THREE.Mesh(beaconGeo, beaconMat);
  beacon.position.set(16, 18.5, 4);
  trolleyGroup.add(beacon);

  // Subtle downward translucent guide beam
  const coneGeo = new THREE.ConeGeometry(88, 220, 18, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#fff3d1"),
    transparent: true,
    opacity: 0.04,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(0, -135, 0);
  trolleyGroup.add(cone);

  return {
    update: (elapsed, activeWork) => {
      const freq = activeWork ? 11.0 : 4.2;
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(elapsed * freq), 2.4);
      beaconMat.emissiveIntensity = (activeWork ? 0.55 : 0.28) + pulse * (activeWork ? 1.5 : 0.75);
      const targetOp = activeWork ? 0.085 : 0.032;
      coneMat.opacity += (targetOp - coneMat.opacity) * 0.1;
    },
    dispose: () => {
      trolleyGroup.remove(beacon, cone);
      beaconGeo.dispose();
      beaconMat.dispose();
      coneGeo.dispose();
      coneMat.dispose();
    },
  };
}

export interface BgShuttleRig {
  group: THREE.Group;
  update: (dt: number, minX: number, maxX: number) => void;
  dispose: () => void;
}

const BG_LOADS = [
  DEPOT_COLORS.sky,
  DEPOT_COLORS.ivory,
  DEPOT_COLORS.mustard,
  DEPOT_COLORS.navy,
];

/** Distant opposite-direction 3D cargo flatbed adding multi-plane parallax behind the pile */
export function createBgShuttle(normalTex: THREE.CanvasTexture): BgShuttleRig {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // Facing -X (drives right -> left behind the container pile)
  const cabMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2a3a6a"),
      roughness: 0.5,
      metalness: 0.06,
    })
  );
  const darkMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#212433"),
      roughness: 0.78,
    })
  );
  const steelMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(DEPOT_COLORS.steel),
      roughness: 0.4,
      metalness: 0.25,
    })
  );
  const tailMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(DEPOT_COLORS.accent),
      emissive: new THREE.Color(DEPOT_COLORS.accent),
      emissiveIntensity: 0.6,
    })
  );
  const hlMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#fff7dc"),
      emissive: new THREE.Color("#ffe599"),
      emissiveIntensity: 0.9,
    })
  );

  // Wheels
  const wheelR = 10;
  const wheels: THREE.Group[] = [];
  const tireGeo = track(new THREE.CylinderGeometry(wheelR, wheelR, 7, 14));
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = track(new THREE.CylinderGeometry(5.5, 5.5, 7.6, 10));
  rimGeo.rotateX(Math.PI / 2);
  for (const ax of [-82, -26, 76, 100]) {
    const w = new THREE.Group();
    w.position.set(ax, wheelR, 16);
    w.add(new THREE.Mesh(tireGeo, darkMat));
    w.add(new THREE.Mesh(rimGeo, steelMat));
    group.add(w);
    wheels.push(w);
  }

  // Chassis
  const deckGeo = track(new RoundedBoxGeometry(194, 6, 38, 2, 2));
  const deck = new THREE.Mesh(deckGeo, darkMat);
  deck.position.set(20, wheelR + 6, 0);
  body.add(deck);

  // Cab on -X front
  const cabGeo = track(new RoundedBoxGeometry(40, 40, 38, 3, 4));
  const cab = new THREE.Mesh(cabGeo, cabMat);
  cab.position.set(-72, wheelR + 28, 0);
  body.add(cab);

  const winGeo = track(new THREE.BoxGeometry(18, 13, 39));
  const win = new THREE.Mesh(winGeo, darkMat);
  win.position.set(-78, wheelR + 36, 0);
  body.add(win);

  const hlGeo = track(new THREE.BoxGeometry(2, 4.5, 6));
  const hl = new THREE.Mesh(hlGeo, hlMat);
  hl.position.set(-93, wheelR + 13, 12);
  body.add(hl);

  const tlGeo = track(new THREE.BoxGeometry(2, 4.5, 28));
  const tl = new THREE.Mesh(tlGeo, tailMat);
  tl.position.set(117.5, wheelR + 7, 0);
  body.add(tl);

  // Container cargo
  let loadIdx = 0;
  const loadMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(BG_LOADS[loadIdx]),
      roughness: 0.62,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(0.45, 0.45),
    })
  );
  const cargoGeo = track(new RoundedBoxGeometry(156, 48, 36, 2, 1.5));
  const cargo = new THREE.Mesh(cargoGeo, loadMat);
  cargo.position.set(34, wheelR + 33, 0);
  body.add(cargo);

  let x = 1480;
  let dist = 0;
  let wait = 0.8;
  const speed = 104;

  return {
    group,
    update: (dt, minX, maxX) => {
      if (wait > 0) {
        wait -= dt;
        return;
      }
      const dx = speed * dt;
      x -= dx;
      dist += dx;
      group.position.x = x;

      if (x < minX - 240) {
        x = maxX + 240;
        group.position.x = x;
        loadIdx = (loadIdx + 1) % BG_LOADS.length;
        loadMat.color.set(BG_LOADS[loadIdx]);
        wait = 2.4;
      }

      const spin = dist / wheelR;
      for (const w of wheels) {
        w.rotation.z = spin;
      }
      body.position.y = Math.sin(dist * 0.08) * 0.9;
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
