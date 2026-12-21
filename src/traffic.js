import * as THREE from 'three';
import { LANE_X, PALETTE, ROAD } from './config.js';

// Object-pooled oncoming traffic vehicles with distinct cyberpunk silhouettes:
// sports car, futuristic taxi, neon truck, and cyber interceptor SUV.

const VEHICLE_VARIANTS = [
  { type: 'sports', halfW: 0.96, halfL: 2.15, speedBonus: 18 },
  { type: 'taxi',   halfW: 0.98, halfL: 2.25, speedBonus: 8 },
  { type: 'suv',    halfW: 1.08, halfL: 2.38, speedBonus: 10 },
  { type: 'truck',  halfW: 1.24, halfL: 3.9,  speedBonus: 2 },
];

const SPORTS_COLORS = [0xff2e93, 0x00e5ff, 0x8b5cf6, 0x2563eb, 0xf43f5e];

function makeUnderglowTex() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 64, 6, 32, 64, 56);
  g.addColorStop(0, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  return new THREE.CanvasTexture(c);
}

export class TrafficManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.underglowTex = makeUnderglowTex();
    this.pool = [];
    this.buildPool();
  }

  buildPool() {
    // 5 sports cars, 4 taxis, 4 SUVs, 3 neon trucks = 16 pooled oncoming vehicles
    const plan = [
      'sports', 'sports', 'sports', 'sports', 'sports',
      'taxi', 'taxi', 'taxi', 'taxi',
      'suv', 'suv', 'suv', 'suv',
      'truck', 'truck', 'truck',
    ];

    plan.forEach((type, idx) => {
      const spec = VEHICLE_VARIANTS.find((v) => v.type === type);
      const mesh = this.createVehicleMesh(type, idx);
      mesh.visible = false;
      this.group.add(mesh);

      this.pool.push({
        mesh,
        type,
        active: false,
        lane: 0,
        x: 0,
        z: -300,
        speedBonus: spec.speedBonus,
        halfW: spec.halfW,
        halfL: spec.halfL,
        nearMissed: false,
        beacons: mesh.userData.beacons || [],
      });
    });
  }

  createVehicleMesh(type, idx) {
    const g = new THREE.Group();
    const beacons = [];

    const darkTrim = new THREE.MeshStandardMaterial({ color: 0x090d1a, roughness: 0.65, metalness: 0.5 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a1628, metalness: 0.92, roughness: 0.12 });
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.3, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0d1018, roughness: 0.85 });

    // Vehicles face +Z (toward the player camera!)
    const addHeadlights = (y, z, xSpan, color = 0xe0f7ff) => {
      const hlMat = new THREE.MeshBasicMaterial({ color });
      [-xSpan, xSpan].forEach((sx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.12), hlMat);
        hl.position.set(sx, y, z);
        g.add(hl);
      });
    };

    const addUnderglow = (w, l, color) => {
      const ug = new THREE.Mesh(
        new THREE.PlaneGeometry(w, l),
        new THREE.MeshBasicMaterial({
          map: this.underglowTex,
          color,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ug.rotation.x = -Math.PI / 2;
      ug.position.set(0, 0.03, 0);
      g.add(ug);
    };

    if (type === 'sports') {
      const accentColor = SPORTS_COLORS[idx % SPORTS_COLORS.length];
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x11182d,
        metalness: 0.86,
        roughness: 0.25,
      });
      const accentMat = new THREE.MeshBasicMaterial({ color: accentColor });

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.45, 4.35), bodyMat);
      base.position.set(0, 0.52, 0);
      g.add(base);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 1.85), glassMat);
      cabin.position.set(0, 0.94, -0.15);
      g.add(cabin);

      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 1.3), bodyMat);
      hood.position.set(0, 0.68, 1.32);
      hood.rotation.x = 0.14;
      g.add(hood);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.07, 4.1), accentMat);
      stripe.position.set(0, 0.42, 0);
      g.add(stripe);

      // Front lightbar
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 0.08), accentMat);
      bar.position.set(0, 0.64, 2.18);
      g.add(bar);

      addHeadlights(0.54, 2.2, 0.68, 0xf8fafc);
      addUnderglow(2.9, 5.4, accentColor);

      [-0.95, 0.95].forEach((sx) => {
        [-1.3, 1.3].forEach((sz) => {
          const w = new THREE.Mesh(wheelGeo, wheelMat);
          w.position.set(sx, 0.36, sz);
          g.add(w);
        });
      });
    } else if (type === 'taxi') {
      const yellowMat = new THREE.MeshStandardMaterial({
        color: 0xe6b422,
        metalness: 0.65,
        roughness: 0.32,
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.72, 4.5), yellowMat);
      body.position.set(0, 0.68, 0);
      g.add(body);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.6, 2.45), darkTrim);
      cabin.position.set(0, 1.28, -0.15);
      g.add(cabin);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.46, 0.15), glassMat);
      windshield.position.set(0, 1.26, 1.06);
      g.add(windshield);

      // Glowing black/gold side stripe
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.02, 0.16, 4.2),
        new THREE.MeshBasicMaterial({ color: 0x111111 })
      );
      stripe.position.set(0, 0.64, 0);
      g.add(stripe);

      // Glowing rooftop TAXI beacon
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.24, 0.36),
        new THREE.MeshBasicMaterial({ color: PALETTE.gold })
      );
      sign.position.set(0, 1.72, -0.05);
      g.add(sign);
      beacons.push(sign);

      addHeadlights(0.62, 2.27, 0.68, 0xfff5d6);
      addUnderglow(2.9, 5.5, PALETTE.gold);

      [-0.98, 0.98].forEach((sx) => {
        [-1.36, 1.36].forEach((sz) => {
          const w = new THREE.Mesh(wheelGeo, wheelMat);
          w.position.set(sx, 0.36, sz);
          g.add(w);
        });
      });
    } else if (type === 'suv') {
      const armorMat = new THREE.MeshStandardMaterial({
        color: 0x181f38,
        metalness: 0.78,
        roughness: 0.34,
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.88, 4.75), armorMat);
      body.position.set(0, 0.78, 0);
      g.add(body);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.68, 3.05), darkTrim);
      cabin.position.set(0, 1.5, -0.25);
      g.add(cabin);

      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.5, 0.14), glassMat);
      ws.position.set(0, 1.48, 1.24);
      g.add(ws);

      // Cyber interceptor roof lightbar (cyan + pink)
      const lbL = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.14, 0.22),
        new THREE.MeshBasicMaterial({ color: PALETTE.cyan })
      );
      lbL.position.set(-0.36, 1.92, 0.45);
      const lbR = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.14, 0.22),
        new THREE.MeshBasicMaterial({ color: PALETTE.pink })
      );
      lbR.position.set(0.36, 1.92, 0.45);
      g.add(lbL, lbR);
      beacons.push(lbL, lbR);

      // Front bullbar glow
      const bullbar = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.18, 0.22),
        new THREE.MeshBasicMaterial({ color: PALETTE.blue })
      );
      bullbar.position.set(0, 0.52, 2.44);
      g.add(bullbar);

      addHeadlights(0.84, 2.4, 0.76, 0xd8f3ff);
      addUnderglow(3.1, 5.8, PALETTE.blue);

      [-1.06, 1.06].forEach((sx) => {
        [-1.48, 1.48].forEach((sz) => {
          const w = new THREE.Mesh(wheelGeo, wheelMat);
          w.scale.set(1.15, 1.15, 1.15);
          w.position.set(sx, 0.41, sz);
          g.add(w);
        });
      });
    } else {
      // NEON TRUCK — Massive cyber hauler with glowing cargo stripes
      const cabMat = new THREE.MeshStandardMaterial({
        color: 0x101830,
        metalness: 0.75,
        roughness: 0.3,
      });
      const cargoMat = new THREE.MeshStandardMaterial({
        color: 0x0b1224,
        metalness: 0.65,
        roughness: 0.38,
      });
      const neonColor = idx % 2 === 0 ? PALETTE.purple : PALETTE.cyan;
      const neonMat = new THREE.MeshBasicMaterial({ color: neonColor });

      // Cab at front (+Z)
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.05, 2.15), cabMat);
      cab.position.set(0, 1.38, 2.65);
      g.add(cab);

      const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.68, 0.15), glassMat);
      cabWin.position.set(0, 1.72, 3.72);
      g.add(cabWin);

      // Cargo container behind cab (-Z)
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.48, 2.75, 5.4), cargoMat);
      cargo.position.set(0, 1.82, -1.15);
      g.add(cargo);

      // Glowing neon cargo trim strips
      [-1.26, 1.26].forEach((sx) => {
        const sTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 5.35), neonMat);
        sTop.position.set(sx, 3.12, -1.15);
        const sMid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 5.35), neonMat);
        sMid.position.set(sx, 1.8, -1.15);
        const sBot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 5.35), neonMat);
        sBot.position.set(sx, 0.68, -1.15);
        g.add(sTop, sMid, sBot);
      });

      // Cab forehead lightbar
      const forehead = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.16), neonMat);
      forehead.position.set(0, 2.38, 3.72);
      g.add(forehead);
      beacons.push(forehead);

      // Bumper grill glow
      const grill = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.12), neonMat);
      grill.position.set(0, 0.85, 3.74);
      g.add(grill);

      addHeadlights(0.8, 3.76, 0.88, 0xffffff);
      addUnderglow(3.6, 9.2, neonColor);

      [-1.2, 1.2].forEach((sx) => {
        [2.75, -0.25, -2.55].forEach((sz) => {
          const w = new THREE.Mesh(wheelGeo, wheelMat);
          w.scale.set(1.25, 1.25, 1.25);
          w.position.set(sx, 0.45, sz);
          g.add(w);
        });
      });
    }

    g.userData.beacons = beacons;
    return g;
  }

  spawn(lane, z = ROAD.spawnZ, preferredType = null) {
    const candidates = this.pool.filter(
      (v) => !v.active && (!preferredType || v.type === preferredType)
    );
    const chosen = candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : this.pool.find((v) => !v.active);

    if (!chosen) return null;

    chosen.active = true;
    chosen.lane = lane;
    chosen.x = LANE_X[lane];
    chosen.z = z;
    chosen.nearMissed = false;
    chosen.mesh.position.set(chosen.x, 0, z);
    chosen.mesh.visible = true;
    return chosen;
  }

  isLaneOccupiedNear(lane, z, minGap = 24) {
    for (let i = 0; i < this.pool.length; i++) {
      const v = this.pool[i];
      if (v.active && v.lane === lane && Math.abs(v.z - z) < minGap) {
        return true;
      }
    }
    return false;
  }

  update(dt, worldSpeed, time) {
    const flash = Math.sin(time * 12) > 0;
    for (let i = 0; i < this.pool.length; i++) {
      const v = this.pool[i];
      if (!v.active) continue;

      // Oncoming traffic moves toward the player at road speed + its own velocity
      v.z += (worldSpeed + v.speedBonus) * dt;
      v.mesh.position.z = v.z;

      if (v.beacons.length === 2) {
        v.beacons[0].visible = flash;
        v.beacons[1].visible = !flash;
      } else if (v.beacons.length === 1) {
        v.beacons[0].visible = true;
      }

      if (v.z > ROAD.despawnZ) {
        v.active = false;
        v.mesh.visible = false;
      }
    }
  }

  clearAll() {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
      this.pool[i].mesh.visible = false;
    }
  }

  getActive() {
    return this.pool.filter((v) => v.active);
  }
}
