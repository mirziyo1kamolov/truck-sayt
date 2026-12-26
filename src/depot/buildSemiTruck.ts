import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DEPOT_COLORS } from "./depotData";

const CONTAINER_LOAD_COLORS = [
  DEPOT_COLORS.mustard,
  DEPOT_COLORS.sky,
  DEPOT_COLORS.ivory,
  DEPOT_COLORS.navy,
];

interface Puff {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
}

export interface SemiTruckRig {
  group: THREE.Group;
  update: (dt: number, minX: number, maxX: number) => void;
  dispose: () => void;
}

export function buildSemiTruck(normalTex: THREE.CanvasTexture): SemiTruckRig {
  const disposables: { dispose: () => void }[] = [];
  const group = new THREE.Group();
  const bodyBounceGroup = new THREE.Group();
  group.add(bodyBounceGroup);

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Materials
  const navyMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(DEPOT_COLORS.navy),
      roughness: 0.42,
      metalness: 0.08,
    })
  );
  const cobaltMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2f63ff"),
      roughness: 0.35,
      metalness: 0.12,
    })
  );
  const darkMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(DEPOT_COLORS.inside),
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  const glassMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0f1524"),
      roughness: 0.14,
      metalness: 0.45,
    })
  );
  const steelMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(DEPOT_COLORS.steel),
      roughness: 0.32,
      metalness: 0.35,
    })
  );
  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#eceae4"),
      roughness: 0.22,
      metalness: 0.65,
    })
  );
  const headlightMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#fff7dc"),
      emissive: new THREE.Color("#ffe599"),
      emissiveIntensity: 1.1,
      roughness: 0.2,
    })
  );
  const tailMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(DEPOT_COLORS.accent),
      emissive: new THREE.Color(DEPOT_COLORS.accent),
      emissiveIntensity: 0.75,
      roughness: 0.28,
    })
  );
  const beaconMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(DEPOT_COLORS.mustard),
      emissive: new THREE.Color(DEPOT_COLORS.mustard),
      emissiveIntensity: 0.9,
      roughness: 0.25,
    })
  );

  // Soft grounded contact shadow texture directly under tires
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 256;
  shadowCanvas.height = 64;
  const sCtx = shadowCanvas.getContext("2d")!;
  const grad = sCtx.createRadialGradient(128, 32, 12, 128, 32, 120);
  grad.addColorStop(0, "rgba(26, 20, 18, 0.34)");
  grad.addColorStop(0.7, "rgba(26, 20, 18, 0.14)");
  grad.addColorStop(1, "rgba(26, 20, 18, 0)");
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 256, 64);
  const shadowTex = track(new THREE.CanvasTexture(shadowCanvas));
  shadowTex.colorSpace = THREE.SRGBColorSpace;
  const contactGeo = track(new THREE.PlaneGeometry(310, 62));
  const contactMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    })
  );
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(-10, 0.8, 0);
  group.add(contactShadow);

  // Truck faces +X (drives left -> right)
  const wheelR = 11.5;
  const axleXs = [92, 34, -84, -110];
  const wheels: THREE.Group[] = [];
  const tireGeo = track(new THREE.CylinderGeometry(wheelR, wheelR, 8, 18));
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = track(new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, 8.8, 14));
  rimGeo.rotateX(Math.PI / 2);
  const spokeGeo = track(new THREE.BoxGeometry(wheelR * 0.9, 2.2, 9.4));

  for (const ax of axleXs) {
    for (const sz of [-20, 20]) {
      const wGroup = new THREE.Group();
      wGroup.position.set(ax, wheelR, sz);
      wGroup.add(new THREE.Mesh(tireGeo, darkMat));
      wGroup.add(new THREE.Mesh(rimGeo, steelMat));
      const spokeA = new THREE.Mesh(spokeGeo, darkMat);
      const spokeB = new THREE.Mesh(spokeGeo, darkMat);
      spokeB.rotation.z = Math.PI / 2;
      wGroup.add(spokeA, spokeB);
      group.add(wGroup);
      wheels.push(wGroup);
    }
  }

  // Chassis rails + flatbed trailer deck
  const deckGeo = track(new RoundedBoxGeometry(205, 7, 46, 2, 2));
  const deck = new THREE.Mesh(deckGeo, darkMat);
  deck.position.set(-48, wheelR + 7, 0);
  bodyBounceGroup.add(deck);

  const railGeo = track(new THREE.BoxGeometry(236, 6, 30));
  const rail = new THREE.Mesh(railGeo, darkMat);
  rail.position.set(-2, wheelR + 3.5, 0);
  bodyBounceGroup.add(rail);

  // Fifth-wheel coupler
  const couplerGeo = track(new THREE.BoxGeometry(16, 4, 24));
  const coupler = new THREE.Mesh(couplerGeo, steelMat);
  coupler.position.set(34, wheelR + 8, 0);
  bodyBounceGroup.add(coupler);

  // Cab body
  const cabGeo = track(new RoundedBoxGeometry(46, 46, 44, 3, 5));
  const cab = new THREE.Mesh(cabGeo, navyMat);
  cab.position.set(76, wheelR + 32, 0);
  bodyBounceGroup.add(cab);

  // Roof fairing
  const fairingGeo = track(new RoundedBoxGeometry(32, 12, 42, 3, 4));
  const fairing = new THREE.Mesh(fairingGeo, navyMat);
  fairing.position.set(66, wheelR + 57, 0);
  fairing.rotation.z = -0.18;
  bodyBounceGroup.add(fairing);

  // Hood / nose
  const hoodGeo = track(new RoundedBoxGeometry(32, 25, 40, 3, 4));
  const hood = new THREE.Mesh(hoodGeo, navyMat);
  hood.position.set(106, wheelR + 21, 0);
  bodyBounceGroup.add(hood);

  // Cobalt accent stripe along cab sides
  const stripeGeo = track(new THREE.BoxGeometry(48, 5, 45));
  const stripe = new THREE.Mesh(stripeGeo, cobaltMat);
  stripe.position.set(76, wheelR + 24, 0);
  bodyBounceGroup.add(stripe);

  // Windshield + side windows
  const windGeo = track(new THREE.BoxGeometry(5, 19, 36));
  const wind = new THREE.Mesh(windGeo, glassMat);
  wind.position.set(97.8, wheelR + 40, 0);
  wind.rotation.z = 0.08;
  bodyBounceGroup.add(wind);

  const sideWinGeo = track(new THREE.BoxGeometry(20, 15, 45.2));
  const sideWin = new THREE.Mesh(sideWinGeo, glassMat);
  sideWin.position.set(82, wheelR + 40, 0);
  bodyBounceGroup.add(sideWin);

  // Radiator grille + bumper
  const grilleGeo = track(new THREE.BoxGeometry(3, 18, 26));
  const grille = new THREE.Mesh(grilleGeo, chromeMat);
  grille.position.set(121.6, wheelR + 20, 0);
  bodyBounceGroup.add(grille);

  const bumperGeo = track(new RoundedBoxGeometry(8, 8, 46, 2, 2));
  const bumper = new THREE.Mesh(bumperGeo, steelMat);
  bumper.position.set(121, wheelR + 9, 0);
  bodyBounceGroup.add(bumper);

  // Headlights + soft light cone
  const hlGeo = track(new THREE.BoxGeometry(2, 5, 7));
  for (const hz of [-14, 14]) {
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.position.set(124.5, wheelR + 13, hz);
    bodyBounceGroup.add(hl);
  }
  const beamGeo = track(new THREE.ConeGeometry(16, 76, 12, 1, true));
  beamGeo.rotateZ(Math.PI / 2);
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#fff3c9"),
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(162, wheelR + 11, 0);
  bodyBounceGroup.add(beam);

  // Taillights
  const tlGeo = track(new THREE.BoxGeometry(2, 4.5, 40));
  const tl = new THREE.Mesh(tlGeo, tailMat);
  tl.position.set(-150.5, wheelR + 7.5, 0);
  bodyBounceGroup.add(tl);

  // Amber roof beacon
  const beaconGeo = track(new THREE.CylinderGeometry(3.2, 3.8, 5, 10));
  const beacon = new THREE.Mesh(beaconGeo, beaconMat);
  beacon.position.set(82, wheelR + 62, 0);
  bodyBounceGroup.add(beacon);

  // Chrome vertical exhaust stack
  const pipeGeo = track(new THREE.CylinderGeometry(2.1, 2.1, 46, 10));
  const pipe = new THREE.Mesh(pipeGeo, chromeMat);
  pipe.position.set(52, wheelR + 36, -21);
  bodyBounceGroup.add(pipe);

  // Side mirrors
  const mirrorGeo = track(new THREE.BoxGeometry(3, 10, 4));
  for (const mz of [-25, 25]) {
    const mirror = new THREE.Mesh(mirrorGeo, steelMat);
    mirror.position.set(92, wheelR + 38, mz);
    bodyBounceGroup.add(mirror);
  }

  // Corrugated freight container on trailer flatbed
  let loadIndex = 0;
  const loadMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(CONTAINER_LOAD_COLORS[loadIndex]),
      roughness: 0.58,
      metalness: 0,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(0.55, 0.55),
    })
  );
  const cargoGeo = track(new RoundedBoxGeometry(176, 54, 44, 2, 1.5));
  const cargo = new THREE.Mesh(cargoGeo, loadMat);
  cargo.position.set(-54, wheelR + 37.5, 0);
  bodyBounceGroup.add(cargo);

  // Corner frame trim bars on hauled container
  const trimMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(DEPOT_COLORS.steel),
      roughness: 0.4,
      metalness: 0.2,
    })
  );
  const vTrimGeo = track(new THREE.BoxGeometry(4, 55, 45));
  for (const tx of [-141, 33]) {
    const vt = new THREE.Mesh(vTrimGeo, trimMat);
    vt.position.set(tx, wheelR + 37.5, 0);
    bodyBounceGroup.add(vt);
  }

  // Exhaust puff pool
  const puffGeo = track(new THREE.SphereGeometry(4, 8, 8));
  const puffs: Puff[] = [];
  for (let i = 0; i < 6; i++) {
    const mat = track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color("#f6ede1"),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(puffGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    puffs.push({ mesh, mat, age: 99, maxAge: 1.2, vx: -22, vy: 28 });
  }
  let puffTimer = 0;
  let nextPuff = 0;

  let elapsed = 0;
  let distTravelled = 0;
  let truckX = -320;
  let pauseTimer = 0;
  const speed = 155; // design px per second

  return {
    group,
    update: (dt: number, minX: number, maxX: number) => {
      elapsed += dt;

      // Smooth amber roof beacon pulse
      beaconMat.emissiveIntensity = 0.45 + 0.85 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 7.5), 2);

      if (pauseTimer > 0) {
        pauseTimer -= dt;
        return;
      }

      const dx = speed * dt;
      truckX += dx;
      distTravelled += dx;
      group.position.x = truckX;

      // Cycle load color and respawn off-screen left after crossing
      if (truckX > maxX + 260) {
        truckX = minX - 260;
        group.position.x = truckX;
        loadIndex = (loadIndex + 1) % CONTAINER_LOAD_COLORS.length;
        loadMat.color.set(CONTAINER_LOAD_COLORS[loadIndex]);
        pauseTimer = 1.6;
      }

      // Physical tire spin matched to distance travelled
      const spinAngle = -distTravelled / wheelR;
      for (const w of wheels) {
        w.rotation.z = spinAngle;
      }

      // Realistic gentle chassis suspension bounce
      bodyBounceGroup.position.y = Math.sin(distTravelled * 0.085) * 1.15 + Math.sin(elapsed * 11) * 0.3;
      bodyBounceGroup.rotation.z = Math.sin(distTravelled * 0.042) * 0.004;

      // Spawn & advance soft exhaust puffs
      puffTimer += dt;
      if (puffTimer >= 0.18) {
        puffTimer = 0;
        const p = puffs[nextPuff];
        nextPuff = (nextPuff + 1) % puffs.length;
        p.age = 0;
        p.maxAge = 0.95 + Math.random() * 0.35;
        p.vx = -42 - Math.random() * 18;
        p.vy = 26 + Math.random() * 16;
        p.mesh.position.set(52, wheelR + 61, -21);
        p.mesh.scale.setScalar(0.5);
        p.mesh.visible = true;
      }

      for (const p of puffs) {
        if (p.age >= p.maxAge) {
          p.mesh.visible = false;
          continue;
        }
        p.age += dt;
        const k = p.age / p.maxAge;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.scale.setScalar(0.5 + k * 2.1);
        p.mat.opacity = (1 - k) * 0.28;
      }
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
