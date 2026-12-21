import * as THREE from 'three';

// Object-pooled particle bursts, nitro trail sparks, shockwave rings, speed lines, and neon rain

export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.particleScale = 1;

    // 1. General particle pool (sparks, coin bursts, exhaust, shield shards)
    this.poolSize = 240;
    this.particles = [];
    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    const sparkGeo = new THREE.BoxGeometry(0.16, 0.16, 0.42);
    for (let i = 0; i < this.poolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        active: false,
        life: 0,
        maxLife: 1,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 0,
        spin: 0,
        baseScale: 1,
        stretchZ: 1,
      });
    }

    // 2. Shockwave rings pool
    this.rings = [];
    const ringGeo = new THREE.RingGeometry(0.7, 1.0, 32);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({
        mesh,
        active: false,
        life: 0,
        maxLife: 0.55,
        maxRadius: 6,
      });
    }

    // 3. Speed lines (subtle peripheral streaks rushing past camera during high speed / nitro)
    this.speedLineCount = 42;
    this.speedLines = [];
    this.speedLineGroup = new THREE.Group();
    this.scene.add(this.speedLineGroup);
    const lineGeo = new THREE.BoxGeometry(0.05, 0.05, 6.5);
    for (let i = 0; i < this.speedLineCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x00e5ff : 0xff2e93,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(lineGeo, mat);
      this.resetSpeedLine(mesh, true);
      this.speedLineGroup.add(mesh);
      this.speedLines.push({
        mesh,
        speedMult: 0.8 + Math.random() * 0.65,
      });
    }

    // 4. Atmospheric rain / light-mist streaks
    this.rainMax = 220;
    this.rainActiveCount = 220;
    const rainPositions = new Float32Array(this.rainMax * 2 * 3);
    this.rainData = [];
    for (let i = 0; i < this.rainMax; i++) {
      const x = (Math.random() - 0.5) * 44;
      const y = Math.random() * 22;
      const z = -Math.random() * 140 + 16;
      const len = 0.8 + Math.random() * 1.1;
      this.rainData.push({ x, y, z, len, vy: 18 + Math.random() * 12 });
      const idx = i * 6;
      rainPositions[idx] = x;
      rainPositions[idx + 1] = y;
      rainPositions[idx + 2] = z;
      rainPositions[idx + 3] = x;
      rainPositions[idx + 4] = y + len;
      rainPositions[idx + 5] = z + len * 0.35;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.scene.add(this.rainLines);
  }

  setQuality(preset) {
    this.particleScale = preset.particleScale;
    this.rainActiveCount = preset.rainCount;
    this.rainLines.visible = preset.rainCount > 0;
    this.rainGeo.setDrawRange(0, preset.rainCount * 2);
  }

  resetSpeedLine(mesh, randomZ = false) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side * (6.2 + Math.random() * 11);
    const y = 1.0 + Math.random() * 7.5;
    const z = randomZ ? -Math.random() * 110 + 10 : -95 - Math.random() * 45;
    mesh.position.set(x, y, z);
  }

  getParticle() {
    for (let i = 0; i < this.poolSize; i++) {
      if (!this.particles[i].active) return this.particles[i];
    }
    return null;
  }

  spawnBurst(x, y, z, color, count = 14, options = {}) {
    const scaled = Math.max(3, Math.round(count * this.particleScale));
    const speed = options.speed ?? 12;
    const gravity = options.gravity ?? -18;
    const maxLife = options.life ?? 0.55;
    const baseScale = options.scale ?? 1;
    const stretchZ = options.stretchZ ?? 1.2;

    for (let i = 0; i < scaled; i++) {
      const p = this.getParticle();
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const elev = Math.random() * 0.9 + 0.15;
      const spd = speed * (0.45 + Math.random() * 0.85);

      p.active = true;
      p.life = 0;
      p.maxLife = maxLife * (0.65 + Math.random() * 0.6);
      p.vx = Math.cos(angle) * spd;
      p.vy = elev * spd * 0.85;
      p.vz = Math.sin(angle) * spd + (options.vzBias ?? 0);
      p.gravity = gravity;
      p.spin = (Math.random() - 0.5) * 14;
      p.baseScale = baseScale * (0.6 + Math.random() * 0.8);
      p.stretchZ = stretchZ;

      p.mesh.position.set(x, y, z);
      p.mesh.material.color.setHex(color);
      p.mesh.material.opacity = 1;
      p.mesh.scale.set(p.baseScale, p.baseScale, p.baseScale * p.stretchZ);
      p.mesh.visible = true;
    }
  }

  spawnExhaustSpark(x, y, z, color, isNitro) {
    const count = isNitro ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const p = this.getParticle();
      if (!p) break;
      p.active = true;
      p.life = 0;
      p.maxLife = isNitro ? 0.28 + Math.random() * 0.18 : 0.16 + Math.random() * 0.12;
      p.vx = (Math.random() - 0.5) * (isNitro ? 1.8 : 0.8);
      p.vy = (Math.random() - 0.2) * (isNitro ? 1.2 : 0.5);
      p.vz = isNitro ? 28 + Math.random() * 14 : 12 + Math.random() * 6;
      p.gravity = 0;
      p.spin = 0;
      p.baseScale = isNitro ? 0.85 + Math.random() * 0.6 : 0.42;
      p.stretchZ = isNitro ? 3.2 : 1.8;

      p.mesh.position.set(x + (Math.random() - 0.5) * 0.25, y, z);
      p.mesh.material.color.setHex(color);
      p.mesh.material.opacity = isNitro ? 0.95 : 0.55;
      p.mesh.scale.set(p.baseScale, p.baseScale, p.baseScale * p.stretchZ);
      p.mesh.visible = true;
    }
  }

  spawnShockwave(x, y, z, color, maxRadius = 7) {
    const ring = this.rings.find((r) => !r.active) || this.rings[0];
    ring.active = true;
    ring.life = 0;
    ring.maxLife = 0.52;
    ring.maxRadius = maxRadius;
    ring.mesh.position.set(x, y, z);
    ring.mesh.scale.setScalar(0.3);
    ring.mesh.material.color.setHex(color);
    ring.mesh.material.opacity = 0.95;
    ring.mesh.visible = true;
  }

  update(dt, worldSpeed, isNitro, isRacing) {
    // Update particles
    for (let i = 0; i < this.poolSize; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.vy += p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.08, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += (p.vz + (p.gravity !== 0 ? worldSpeed * 0.25 : 0)) * dt;
      if (p.spin !== 0) {
        p.mesh.rotation.x += p.spin * dt;
        p.mesh.rotation.y += p.spin * dt;
      }
      const s = p.baseScale * (1 - t * 0.72);
      p.mesh.scale.set(s, s, s * p.stretchZ);
      p.mesh.material.opacity = (1 - t) * (1 - t * 0.2);
    }

    // Update shockwave rings
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.life += dt;
      if (r.life >= r.maxLife) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(0.4 + eased * r.maxRadius);
      r.mesh.material.opacity = (1 - t) * 0.9;
    }

    // Update speed lines
    const speedFactor = isRacing ? Math.max(0, (worldSpeed - 58) / 55) : 0;
    const targetOpacity = isNitro ? 0.58 : speedFactor * 0.28;
    for (let i = 0; i < this.speedLineCount; i++) {
      const sl = this.speedLines[i];
      sl.mesh.material.opacity += (targetOpacity - sl.mesh.material.opacity) * Math.min(1, dt * 8);
      if (sl.mesh.material.opacity > 0.01) {
        sl.mesh.position.z += (worldSpeed * (isNitro ? 2.4 : 1.7) * sl.speedMult) * dt;
        if (sl.mesh.position.z > 18) {
          this.resetSpeedLine(sl.mesh, false);
        }
      }
    }

    // Update neon rain
    if (this.rainLines.visible) {
      const posAttr = this.rainGeo.getAttribute('position');
      const arr = posAttr.array;
      const rainSpeedZ = worldSpeed * 0.85;
      for (let i = 0; i < this.rainActiveCount; i++) {
        const d = this.rainData[i];
        d.y -= d.vy * dt;
        d.z += rainSpeedZ * dt;
        if (d.y < 0 || d.z > 18) {
          d.x = (Math.random() - 0.5) * 44;
          d.y = 14 + Math.random() * 10;
          d.z = -120 - Math.random() * 20;
        }
        const idx = i * 6;
        arr[idx] = d.x;
        arr[idx + 1] = d.y;
        arr[idx + 2] = d.z;
        arr[idx + 3] = d.x;
        arr[idx + 4] = d.y + d.len;
        arr[idx + 5] = d.z - (isNitro ? d.len * 1.4 : d.len * 0.55);
      }
      posAttr.needsUpdate = true;
    }
  }

  clearDynamic() {
    for (let i = 0; i < this.poolSize; i++) {
      this.particles[i].active = false;
      this.particles[i].mesh.visible = false;
    }
    for (let i = 0; i < this.rings.length; i++) {
      this.rings[i].active = false;
      this.rings[i].mesh.visible = false;
    }
  }
}
