import * as THREE from 'three';
import { LANE_X, PALETTE, ROAD } from './config.js';

// Object-pooled road obstacles: Road Barriers, Roadblocks, and Laser Energy Barriers

function createHazardTexture(primary = '#ffd166', bg = '#12151f') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = primary;
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 48, 0);
    ctx.lineTo(x + 24, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ObstacleManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.amberHazard = createHazardTexture('#ffd166', '#141926');
    this.redHazard = createHazardTexture('#ff2e63', '#160d1c');
    this.pool = [];
    this.buildPool();
  }

  buildPool() {
    const plan = [
      'barrier', 'barrier', 'barrier', 'barrier',
      'roadblock', 'roadblock', 'roadblock',
      'energy', 'energy', 'energy', 'energy',
    ];

    plan.forEach((type) => {
      const mesh = this.createObstacleMesh(type);
      mesh.visible = false;
      this.group.add(mesh);
      this.pool.push({
        mesh,
        type,
        active: false,
        lane: 0,
        x: 0,
        z: -300,
        halfW: type === 'barrier' ? 1.25 : 1.48,
        halfL: type === 'energy' ? 0.45 : 0.72,
        nearMissed: false,
        pulseTargets: mesh.userData.pulseTargets || [],
      });
    });
  }

  createObstacleMesh(type) {
    const g = new THREE.Group();
    const pulseTargets = [];
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x1a2238,
      metalness: 0.8,
      roughness: 0.35,
    });

    if (type === 'barrier') {
      // Concrete/Steel Jersey Barrier with glowing amber hazard face & warning cones
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 0.85, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x202940, roughness: 0.7, metalness: 0.3 })
      );
      base.position.set(0, 0.42, 0);
      g.add(base);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.76, 0.32, 0.94),
        new THREE.MeshBasicMaterial({ map: this.amberHazard })
      );
      stripe.position.set(0, 0.72, 0);
      g.add(stripe);

      [-1.05, 1.05].forEach((sx) => {
        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 10, 10),
          new THREE.MeshBasicMaterial({ color: PALETTE.gold })
        );
        beacon.position.set(sx, 1.02, 0);
        g.add(beacon);
        pulseTargets.push(beacon);
      });
    } else if (type === 'roadblock') {
      // Full-lane steel truss roadblock with red/pink hazard bars & flashing beacons
      [-1.32, 1.32].forEach((sx) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.75, 0.28), steelMat);
        post.position.set(sx, 0.88, 0);
        g.add(post);

        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.95), steelMat);
        foot.position.set(sx, 0.07, 0);
        g.add(foot);

        const light = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.2, 0.28),
          new THREE.MeshBasicMaterial({ color: PALETTE.danger })
        );
        light.position.set(sx, 1.85, 0);
        g.add(light);
        pulseTargets.push(light);
      });

      const barTop = new THREE.Mesh(
        new THREE.BoxGeometry(2.96, 0.46, 0.18),
        new THREE.MeshBasicMaterial({ map: this.redHazard })
      );
      barTop.position.set(0, 1.32, 0);
      g.add(barTop);

      const barBot = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.28, 0.16),
        new THREE.MeshBasicMaterial({ map: this.amberHazard })
      );
      barBot.position.set(0, 0.65, 0);
      g.add(barBot);
    } else {
      // Energy Barrier — Dual futuristic pylons projecting a pulsing hot-pink laser wall
      const pylonMat = new THREE.MeshStandardMaterial({
        color: 0x0f162b,
        metalness: 0.9,
        roughness: 0.25,
      });
      [-1.42, 1.42].forEach((sx) => {
        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.2, 8), pylonMat);
        pylon.position.set(sx, 1.1, 0);
        g.add(pylon);

        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 10, 10),
          new THREE.MeshBasicMaterial({ color: PALETTE.pink })
        );
        cap.position.set(sx, 2.28, 0);
        g.add(cap);
        pulseTargets.push(cap);
      });

      // Shimmering forcefield plane
      const field = new THREE.Mesh(
        new THREE.PlaneGeometry(2.72, 1.82),
        new THREE.MeshBasicMaterial({
          color: PALETTE.pink,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      field.position.set(0, 1.12, 0);
      g.add(field);
      pulseTargets.push(field);

      // Horizontal laser beams
      [0.5, 1.12, 1.72].forEach((by) => {
        const beam = new THREE.Mesh(
          new THREE.BoxGeometry(2.82, 0.08, 0.08),
          new THREE.MeshBasicMaterial({ color: 0xff70b5 })
        );
        beam.position.set(0, by, 0);
        g.add(beam);
      });
    }

    g.userData.pulseTargets = pulseTargets;
    return g;
  }

  spawn(lane, z = ROAD.spawnZ, preferredType = null) {
    const candidates = this.pool.filter(
      (o) => !o.active && (!preferredType || o.type === preferredType)
    );
    const chosen = candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : this.pool.find((o) => !o.active);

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

  update(dt, worldSpeed, time) {
    const blink = Math.sin(time * 10) > 0;
    for (let i = 0; i < this.pool.length; i++) {
      const o = this.pool[i];
      if (!o.active) continue;

      o.z += worldSpeed * dt;
      o.mesh.position.z = o.z;

      if (o.type === 'energy' && o.pulseTargets[2]) {
        o.pulseTargets[2].material.opacity = 0.24 + Math.sin(time * 14 + i) * 0.14;
      } else if (o.pulseTargets.length >= 2) {
        o.pulseTargets[0].visible = blink;
        o.pulseTargets[1].visible = !blink;
      }

      if (o.z > ROAD.despawnZ) {
        o.active = false;
        o.mesh.visible = false;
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
    return this.pool.filter((o) => o.active);
  }
}
