import * as THREE from 'three';
import { LANE_X, PALETTE, PLAYER_PHYSICS, POWERUP_TYPES, ROAD } from './config.js';

// Object-pooled collectibles & power-ups:
// Energy Coins, Nitro Boost cells, Shield Orbs, Magnet Rings

export class PowerupManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.pool = [];
    this.buildPool();
  }

  buildPool() {
    // 26 coins + 4 nitro + 4 shield + 4 magnet
    for (let i = 0; i < 26; i++) this.addToPool(POWERUP_TYPES.COIN);
    for (let i = 0; i < 4; i++) this.addToPool(POWERUP_TYPES.NITRO);
    for (let i = 0; i < 4; i++) this.addToPool(POWERUP_TYPES.SHIELD);
    for (let i = 0; i < 4; i++) this.addToPool(POWERUP_TYPES.MAGNET);
  }

  addToPool(type) {
    const mesh = this.createMesh(type);
    mesh.visible = false;
    this.group.add(mesh);

    this.pool.push({
      mesh,
      type,
      active: false,
      x: 0,
      z: -300,
      baseY: type === POWERUP_TYPES.COIN ? 1.05 : 1.25,
      radius: type === POWERUP_TYPES.COIN ? 1.05 : 1.32,
      phase: Math.random() * Math.PI * 2,
    });
  }

  createMesh(type) {
    const g = new THREE.Group();

    if (type === POWERUP_TYPES.COIN) {
      // Faceted glowing golden energy coin
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.54, 0.14, 8),
        new THREE.MeshStandardMaterial({
          color: PALETTE.gold,
          emissive: PALETTE.gold,
          emissiveIntensity: 0.72,
          metalness: 0.9,
          roughness: 0.18,
        })
      );
      coin.rotation.x = Math.PI / 2;
      g.add(coin);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.66, 0.045, 6, 16),
        new THREE.MeshBasicMaterial({
          color: 0xffe99a,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
        })
      );
      g.add(ring);
    } else if (type === POWERUP_TYPES.NITRO) {
      // Electric cyan nitro energy capsule with rotating diamond ring
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.58, 0),
        new THREE.MeshBasicMaterial({ color: PALETTE.cyan })
      );
      core.scale.set(0.8, 1.35, 0.8);
      g.add(core);

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.88, 0.07, 8, 20),
        new THREE.MeshBasicMaterial({
          color: PALETTE.blue,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
        })
      );
      halo.rotation.x = Math.PI / 3;
      g.add(halo);
    } else if (type === POWERUP_TYPES.SHIELD) {
      // Translucent electric-blue shield orb inside double wireframe cage
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      g.add(orb);

      const cage = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.84, 0),
        new THREE.MeshBasicMaterial({
          color: PALETTE.cyan,
          wireframe: true,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
        })
      );
      g.add(cage);
    } else {
      // Magnet — Hot-pink & gold glowing torus coil
      const outer = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.14, 10, 20, Math.PI * 1.45),
        new THREE.MeshBasicMaterial({ color: PALETTE.pink })
      );
      outer.rotation.z = -Math.PI * 0.22;
      g.add(outer);

      const tip1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.34, 0.28),
        new THREE.MeshBasicMaterial({ color: PALETTE.gold })
      );
      tip1.position.set(0.52, 0.45, 0);
      const tip2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.34, 0.28),
        new THREE.MeshBasicMaterial({ color: PALETTE.gold })
      );
      tip2.position.set(-0.52, 0.45, 0);
      g.add(tip1, tip2);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.05, 6, 24),
        new THREE.MeshBasicMaterial({
          color: PALETTE.pink,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
        })
      );
      g.add(ring);
    }

    return g;
  }

  spawnCoinLine(lane, startZ = ROAD.spawnZ, count = 4, spacing = 6.2) {
    const x = LANE_X[lane];
    for (let i = 0; i < count; i++) {
      const p = this.pool.find((item) => !item.active && item.type === POWERUP_TYPES.COIN);
      if (!p) break;
      p.active = true;
      p.x = x;
      p.z = startZ - i * spacing;
      p.mesh.position.set(x, p.baseY, p.z);
      p.mesh.visible = true;
    }
  }

  spawnPowerup(type, lane, z = ROAD.spawnZ) {
    const p = this.pool.find((item) => !item.active && item.type === type);
    if (!p) return null;
    p.active = true;
    p.x = LANE_X[lane];
    p.z = z;
    p.mesh.position.set(p.x, p.baseY, z);
    p.mesh.visible = true;
    return p;
  }

  update(dt, worldSpeed, time, playerX, magnetActive) {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.z += worldSpeed * dt;

      // Magnetic attraction toward player for coins!
      if (magnetActive && p.type === POWERUP_TYPES.COIN) {
        const dx = playerX - p.x;
        const dz = ROAD.playerZ - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist < PLAYER_PHYSICS.magnetRadius && dz > -16 && dz < 8) {
          const pull = 28 * dt;
          p.x += (dx / Math.max(0.5, dist)) * pull;
          p.z += (dz / Math.max(0.5, dist)) * pull * 0.6;
        }
      }

      p.mesh.position.set(
        p.x,
        p.baseY + Math.sin(time * 4.2 + p.phase) * 0.22,
        p.z
      );
      p.mesh.rotation.y += dt * (p.type === POWERUP_TYPES.COIN ? 3.2 : 2.1);

      if (p.z > ROAD.despawnZ) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  collect(item) {
    item.active = false;
    item.mesh.visible = false;
  }

  clearAll() {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
      this.pool[i].mesh.visible = false;
    }
  }

  getActive() {
    return this.pool.filter((p) => p.active);
  }
}
