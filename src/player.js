import * as THREE from 'three';
import { CAR_THEMES, PALETTE, PLAYER_PHYSICS, ROAD } from './config.js';

// Detailed futuristic cyberpunk sports car with rotating wheels, steering animation,
// neon underglow, LED lightbars, nitro flame cones, shield dome, and magnet ring.

export class PlayerCar {
  constructor(scene, themeId = 'cyan') {
    this.scene = scene;
    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);
    this.scene.add(this.root);

    this.x = 0;
    this.vx = 0;
    this.tiltZ = 0;
    this.yawY = 0;
    this.pitchX = 0;
    this.bobTime = 0;

    this.wheels = [];
    this.frontWheelPivots = [];
    this.accentMeshes = [];
    this.secondaryMeshes = [];
    this.brakeMeshes = [];
    this.flameMeshes = [];
    this.bodyMaterials = [];
    this.rimMaterials = [];

    this.theme = CAR_THEMES.find((t) => t.id === themeId) || CAR_THEMES[0];

    this.buildCar();
    this.buildEffectsAttachments();
    this.applyTheme(this.theme.id);
  }

  buildCar() {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: this.theme.body,
      metalness: this.theme.bodyMetalness,
      roughness: this.theme.bodyRoughness,
    });
    this.bodyMaterials.push(bodyMat);

    const trimDarkMat = new THREE.MeshStandardMaterial({
      color: 0x070a14,
      metalness: 0.6,
      roughness: 0.55,
    });

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x081326,
      metalness: 0.96,
      roughness: 0.08,
      emissive: 0x0b1f3a,
      emissiveIntensity: 0.35,
    });

    const accentMat = new THREE.MeshBasicMaterial({ color: this.theme.accent });
    const secondaryMat = new THREE.MeshBasicMaterial({ color: this.theme.secondary });

    // 1. Lower sculpted chassis / splitter
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.34, 4.5), trimDarkMat);
    chassis.position.set(0, 0.36, 0);
    this.bodyGroup.add(chassis);

    // Front aggressive splitter lip
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.1, 0.65), trimDarkMat);
    splitter.position.set(0, 0.22, -2.18);
    this.bodyGroup.add(splitter);

    const splitterGlow = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.05, 0.08), accentMat);
    splitterGlow.position.set(0, 0.22, -2.49);
    this.bodyGroup.add(splitterGlow);
    this.accentMeshes.push(splitterGlow);

    // 2. Main wedge body deck
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.38, 4.15), bodyMat);
    mainBody.position.set(0, 0.6, 0.05);
    this.bodyGroup.add(mainBody);

    // Sloped front hood
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.22, 1.55), bodyMat);
    hood.position.set(0, 0.69, -1.35);
    hood.rotation.x = 0.18;
    this.bodyGroup.add(hood);

    // Hood neon spine stripe
    const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 1.48), accentMat);
    hoodStripe.position.set(0, 0.81, -1.32);
    hoodStripe.rotation.x = 0.18;
    this.bodyGroup.add(hoodStripe);
    this.accentMeshes.push(hoodStripe);

    // Front wheel haunches
    [-0.86, 0.86].forEach((sx) => {
      const fFender = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 1.35), bodyMat);
      fFender.position.set(sx, 0.72, -1.25);
      fFender.rotation.x = 0.08;
      this.bodyGroup.add(fFender);

      // Rear widebody haunches
      const rFender = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 1.55), bodyMat);
      rFender.position.set(sx * 1.03, 0.76, 1.15);
      this.bodyGroup.add(rFender);

      // Side skirt neon accent blade
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.2), accentMat);
      skirt.position.set(sx * 1.2, 0.28, -0.02);
      this.bodyGroup.add(skirt);
      this.accentMeshes.push(skirt);

      // Side intake accent line
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.85), secondaryMat);
      vent.position.set(sx * 1.18, 0.64, 0.45);
      this.bodyGroup.add(vent);
      this.secondaryMeshes.push(vent);
    });

    // 3. Sleek cockpit canopy
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.46, 1.85), glassMat);
    cabin.position.set(0, 1.0, 0.18);
    this.bodyGroup.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.38, 0.88), glassMat);
    windshield.position.set(0, 0.96, -0.78);
    windshield.rotation.x = 0.52;
    this.bodyGroup.add(windshield);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 1.12), bodyMat);
    roofCap.position.set(0, 1.24, 0.2);
    this.bodyGroup.add(roofCap);

    // Roof glowing cyber strips
    [-0.5, 0.5].forEach((sx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 1.05), accentMat);
      strip.position.set(sx, 1.29, 0.2);
      this.bodyGroup.add(strip);
      this.accentMeshes.push(strip);
    });

    // Fastback rear deck slope
    const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 1.35), bodyMat);
    rearDeck.position.set(0, 0.88, 1.35);
    rearDeck.rotation.x = -0.18;
    this.bodyGroup.add(rearDeck);

    // Engine louvers on rear deck
    for (let i = 0; i < 4; i++) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.1), accentMat);
      louver.position.set(0, 1.04 - i * 0.045, 1.02 + i * 0.24);
      this.bodyGroup.add(louver);
      this.accentMeshes.push(louver);
    }

    // 4. Aggressive GT rear wing
    [-0.68, 0.68].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.52, 0.34), trimDarkMat);
      strut.position.set(sx, 1.08, 1.88);
      strut.rotation.x = 0.22;
      this.bodyGroup.add(strut);
    });
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.07, 0.42), bodyMat);
    wingBlade.position.set(0, 1.35, 1.98);
    wingBlade.rotation.x = -0.12;
    this.bodyGroup.add(wingBlade);

    const wingEdge = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.04, 0.05), accentMat);
    wingEdge.position.set(0, 1.37, 2.18);
    this.bodyGroup.add(wingEdge);
    this.accentMeshes.push(wingEdge);

    [-1.07, 1.07].forEach((sx) => {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.54), bodyMat);
      endplate.position.set(sx, 1.31, 1.96);
      this.bodyGroup.add(endplate);
      const endGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.5), accentMat);
      endGlow.position.set(sx, 1.44, 1.96);
      this.bodyGroup.add(endGlow);
      this.accentMeshes.push(endGlow);
    });

    // 5. Twin razor headlights
    [-0.68, 0.68].forEach((sx) => {
      const hl = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.08, 0.14),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      );
      hl.position.set(sx, 0.62, -2.14);
      this.bodyGroup.add(hl);
    });

    // Subtle headlight projection glow on wet road ahead
    this.headlightPool = new THREE.PointLight(0xdff9ff, 2.6, 26, 1.8);
    this.headlightPool.position.set(0, 1.1, -3.6);
    this.root.add(this.headlightPool);

    // 6. Full-width signature LED rear taillight bar
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2e63 });
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.11, 0.08), tailMat);
    tailBar.position.set(0, 0.72, 2.14);
    this.bodyGroup.add(tailBar);
    this.brakeMeshes.push(tailBar);

    [-0.78, 0.78].forEach((sx) => {
      const tailVert = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.09), tailMat);
      tailVert.position.set(sx, 0.65, 2.14);
      this.bodyGroup.add(tailVert);
      this.brakeMeshes.push(tailVert);
    });

    // Rear diffuser + twin exhaust nozzles
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 0.25), trimDarkMat);
    diffuser.position.set(0, 0.3, 2.18);
    this.bodyGroup.add(diffuser);

    [-0.45, 0.45].forEach((sx) => {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.14, 0.22, 12),
        trimDarkMat
      );
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx, 0.36, 2.25);
      this.bodyGroup.add(pipe);

      const core = new THREE.Mesh(
        new THREE.CircleGeometry(0.09, 12),
        new THREE.MeshBasicMaterial({ color: this.theme.flame })
      );
      core.position.set(sx, 0.36, 2.365);
      this.bodyGroup.add(core);
      this.accentMeshes.push(core);

      // Animated nitro flame cone
      const flameGeo = new THREE.ConeGeometry(0.13, 1.85, 10);
      flameGeo.rotateX(Math.PI / 2);
      flameGeo.translate(0, 0, 0.92);
      const flameMat = new THREE.MeshBasicMaterial({
        color: this.theme.flame,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(sx, 0.36, 2.32);
      this.bodyGroup.add(flame);
      this.flameMeshes.push(flame);
    });

    // 7. Detailed rotating wheels with front steering pivots
    const wheelPositions = [
      { x: -1.0, z: -1.35, front: true },
      { x: 1.0, z: -1.35, front: true },
      { x: -1.04, z: 1.28, front: false },
      { x: 1.04, z: 1.28, front: false },
    ];

    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d14,
      roughness: 0.85,
      metalness: 0.1,
    });
    const rimMat = new THREE.MeshBasicMaterial({ color: this.theme.accent });
    this.rimMaterials.push(rimMat);

    const tireGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.34, 18);
    tireGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12);
    hubGeo.rotateZ(Math.PI / 2);
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.9,
      roughness: 0.25,
    });
    const ringGeo = new THREE.TorusGeometry(0.26, 0.025, 8, 18);
    ringGeo.rotateY(Math.PI / 2);

    wheelPositions.forEach((wp) => {
      const pivot = new THREE.Group();
      pivot.position.set(wp.x, 0.39, wp.z);

      const spinGroup = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, tireMat);
      const hub = new THREE.Mesh(hubGeo, hubMat);
      const outerSide = wp.x > 0 ? 0.175 : -0.175;
      const ring = new THREE.Mesh(ringGeo, rimMat);
      ring.position.x = outerSide;

      // Cross spokes so wheel rotation reads clearly
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.44), rimMat);
      spinGroup.add(tire, hub, ring, spoke);

      pivot.add(spinGroup);
      this.bodyGroup.add(pivot);
      this.wheels.push(spinGroup);
      if (wp.front) this.frontWheelPivots.push(pivot);
    });
  }

  buildEffectsAttachments() {
    // Soft glowing neon underglow plane on wet asphalt
    const ugCanvas = document.createElement('canvas');
    ugCanvas.width = 256;
    ugCanvas.height = 512;
    const ctx = ugCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 256, 20, 128, 256, 220);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.35)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);
    const ugTex = new THREE.CanvasTexture(ugCanvas);

    this.underglowMat = new THREE.MeshBasicMaterial({
      map: ugTex,
      color: this.theme.underglow,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const underglow = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 6.2), this.underglowMat);
    underglow.rotation.x = -Math.PI / 2;
    underglow.position.set(0, 0.035, 0.1);
    this.root.add(underglow);

    // Real soft underglow point light reflecting off nearby asphalt
    this.underglowLight = new THREE.PointLight(this.theme.underglow, 2.2, 8.5, 2);
    this.underglowLight.position.set(0, 0.55, 0.2);
    this.root.add(this.underglowLight);

    // Shield bubble dome
    this.shieldMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.85, 1),
      new THREE.MeshBasicMaterial({
        color: PALETTE.cyan,
        transparent: true,
        opacity: 0.22,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.shieldMesh.scale.set(0.88, 0.62, 1.08);
    this.shieldMesh.position.set(0, 0.8, 0);
    this.shieldMesh.visible = false;
    this.root.add(this.shieldMesh);

    this.shieldCore = new THREE.Mesh(
      new THREE.SphereGeometry(2.75, 20, 14),
      new THREE.MeshBasicMaterial({
        color: PALETTE.blue,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.shieldCore.scale.set(0.88, 0.62, 1.08);
    this.shieldCore.position.set(0, 0.8, 0);
    this.shieldCore.visible = false;
    this.root.add(this.shieldCore);

    // Magnet field orbiting ring
    this.magnetRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.07, 10, 36),
      new THREE.MeshBasicMaterial({
        color: PALETTE.gold,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.magnetRing.rotation.x = Math.PI / 2;
    this.magnetRing.position.set(0, 0.55, 0);
    this.magnetRing.visible = false;
    this.root.add(this.magnetRing);

    this.magnetRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.95, 0.05, 8, 36),
      new THREE.MeshBasicMaterial({
        color: PALETTE.pink,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.magnetRing2.rotation.x = Math.PI / 2;
    this.magnetRing2.position.set(0, 0.9, 0);
    this.magnetRing2.visible = false;
    this.root.add(this.magnetRing2);
  }

  applyTheme(themeId) {
    const found = CAR_THEMES.find((t) => t.id === themeId) || CAR_THEMES[0];
    this.theme = found;

    this.bodyMaterials.forEach((m) => {
      m.color.setHex(found.body);
      m.metalness = found.bodyMetalness;
      m.roughness = found.bodyRoughness;
    });
    this.accentMeshes.forEach((mesh) => {
      mesh.material.color.setHex(found.accent);
    });
    this.secondaryMeshes.forEach((mesh) => {
      mesh.material.color.setHex(found.secondary);
    });
    this.rimMaterials.forEach((m) => {
      m.color.setHex(found.accent);
    });
    this.underglowMat.color.setHex(found.underglow);
    this.underglowLight.color.setHex(found.underglow);
    this.flameMeshes.forEach((f) => {
      f.material.color.setHex(found.flame);
    });
  }

  reset() {
    this.x = 0;
    this.vx = 0;
    this.tiltZ = 0;
    this.yawY = 0;
    this.pitchX = 0;
    this.root.position.set(0, 0, ROAD.playerZ);
    this.bodyGroup.rotation.set(0, 0, 0);
    this.bodyGroup.position.set(0, 0, 0);
    this.root.visible = true;
    this.shieldMesh.visible = false;
    this.shieldCore.visible = false;
    this.magnetRing.visible = false;
    this.magnetRing2.visible = false;
    this.flameMeshes.forEach((f) => (f.material.opacity = 0));
  }

  update(dt, input, speed, options = {}) {
    const { isRacing = true, isNitro = false, isBraking = false, hasShield = false, hasMagnet = false, invulnTimer = 0 } = options;
    this.bobTime += dt;

    // Horizontal steering physics
    const steerInput = isRacing ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
    const targetVx = steerInput * PLAYER_PHYSICS.steerSpeed;
    this.vx += (targetVx - this.vx) * Math.min(1, dt * PLAYER_PHYSICS.steerResponse);

    this.x += this.vx * dt;
    if (this.x < ROAD.minX) {
      this.x = ROAD.minX;
      this.vx = Math.max(0, this.vx);
    } else if (this.x > ROAD.maxX) {
      this.x = ROAD.maxX;
      this.vx = Math.min(0, this.vx);
    }

    this.root.position.set(this.x, 0, ROAD.playerZ);

    // Expressive body roll, yaw & pitch
    const targetTilt = -steerInput * 0.14;
    const targetYaw = -steerInput * 0.11;
    const targetPitch = isNitro ? -0.045 : isBraking ? 0.045 : 0;

    this.tiltZ += (targetTilt - this.tiltZ) * Math.min(1, dt * 11);
    this.yawY += (targetYaw - this.yawY) * Math.min(1, dt * 11);
    this.pitchX += (targetPitch - this.pitchX) * Math.min(1, dt * 9);

    this.bodyGroup.rotation.set(this.pitchX, this.yawY, this.tiltZ);
    this.bodyGroup.position.y = Math.sin(this.bobTime * 18) * (isNitro ? 0.025 : 0.011);

    // Rotate wheels proportional to forward speed
    const wheelDelta = (speed / 0.39) * dt;
    for (let i = 0; i < this.wheels.length; i++) {
      this.wheels[i].rotation.x -= wheelDelta;
    }

    // Turn front wheels visually
    const steerAngle = -steerInput * 0.34;
    for (let i = 0; i < this.frontWheelPivots.length; i++) {
      this.frontWheelPivots[i].rotation.y += (steerAngle - this.frontWheelPivots[i].rotation.y) * Math.min(1, dt * 14);
    }

    // Brake light glow boost
    const brakeColor = isBraking ? 0xff0033 : 0xd92657;
    this.brakeMeshes.forEach((m) => m.material.color.setHex(brakeColor));

    // Nitro exhaust flames
    const flicker = 0.85 + Math.random() * 0.45;
    this.flameMeshes.forEach((f) => {
      if (isNitro && isRacing) {
        f.material.opacity = 0.92;
        f.scale.set(1.15, 1.15, (1.1 + Math.random() * 0.65) * flicker);
      } else if (isRacing && speed > PLAYER_PHYSICS.baseSpeed * 1.15) {
        f.material.opacity = 0.42;
        f.scale.set(0.65, 0.65, 0.48 * flicker);
      } else {
        f.material.opacity = 0.0;
      }
    });

    // Shield dome animation
    this.shieldMesh.visible = hasShield;
    this.shieldCore.visible = hasShield;
    if (hasShield) {
      this.shieldMesh.rotation.y += dt * 1.4;
      this.shieldMesh.rotation.z += dt * 0.5;
      const pulse = 1 + Math.sin(this.bobTime * 6) * 0.04;
      this.shieldMesh.scale.set(0.88 * pulse, 0.62 * pulse, 1.08 * pulse);
    }

    // Magnet ring pulse
    this.magnetRing.visible = hasMagnet;
    this.magnetRing2.visible = hasMagnet;
    if (hasMagnet) {
      const p1 = 0.88 + ((this.bobTime * 1.6) % 1) * 0.55;
      const p2 = 0.88 + (((this.bobTime * 1.6) + 0.5) % 1) * 0.55;
      this.magnetRing.scale.setScalar(p1);
      this.magnetRing.material.opacity = (1 - (p1 - 0.88) / 0.55) * 0.85;
      this.magnetRing2.scale.setScalar(p2);
      this.magnetRing2.material.opacity = (1 - (p2 - 0.88) / 0.55) * 0.65;
    }

    // Invulnerability blink after shield absorb
    if (invulnTimer > 0) {
      this.bodyGroup.visible = Math.floor(invulnTimer * 16) % 2 === 0;
    } else {
      this.bodyGroup.visible = true;
    }
  }

  getHitbox() {
    return {
      x: this.x,
      z: ROAD.playerZ,
      halfW: PLAYER_PHYSICS.width * 0.42, // Slight arcade forgiveness
      halfL: PLAYER_PHYSICS.length * 0.42,
    };
  }
}
