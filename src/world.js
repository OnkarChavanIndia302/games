import * as THREE from 'three';
import { PALETTE, ROAD } from './config.js';

// Generates procedural textures for the wet asphalt road, glowing skyscrapers, and neon billboards

function createRoadTextures() {
  const w = 1024;
  const h = 1024;

  // Color + lane markings canvas
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  // Deep wet midnight asphalt base
  ctx.fillStyle = '#070b18';
  ctx.fillRect(0, 0, w, h);

  // Subtle asphalt grain + tire wear streaks
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = 10 + Math.floor(Math.random() * 20);
    ctx.fillStyle = `rgba(${v}, ${v + 8}, ${v + 24}, 0.25)`;
    ctx.fillRect(x, y, 2 + Math.random() * 2, 2 + Math.random() * 4);
  }

  // Slight wet reflection pools along lanes
  const laneCenters = [0.18, 0.4, 0.6, 0.82];
  laneCenters.forEach((norm) => {
    const cx = norm * w;
    const grad = ctx.createLinearGradient(cx - 80, 0, cx + 80, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(18, 32, 68, 0.35)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 80, 0, 160, h);
  });

  // Outer shoulder strips
  const leftEdge = 0.08 * w;
  const rightEdge = 0.92 * w;
  ctx.fillStyle = '#0f162c';
  ctx.fillRect(0, 0, leftEdge, h);
  ctx.fillRect(rightEdge, 0, w - rightEdge, h);

  // Crisp glowing outer edge lines (cyan left, pink right for iconic cyberpunk vibe)
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(leftEdge - 6, 0, 12, h);
  ctx.fillStyle = '#ff2e93';
  ctx.fillRect(rightEdge - 6, 0, 12, h);

  // Dashed inner lane dividers
  const dividers = [0.29, 0.5, 0.71];
  dividers.forEach((norm, idx) => {
    const x = norm * w;
    const isCenter = idx === 1;
    const dashCount = 4;
    const step = h / dashCount;
    for (let d = 0; d < dashCount; d++) {
      const y = d * step + 28;
      const dh = step * 0.48;
      ctx.fillStyle = isCenter ? 'rgba(0, 229, 255, 0.85)' : 'rgba(248, 250, 252, 0.58)';
      ctx.fillRect(x - (isCenter ? 5 : 4), y, isCenter ? 10 : 8, dh);
      if (isCenter) {
        ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
        ctx.fillRect(x - 16, y - 6, 32, dh + 12);
      }
    }
  });

  // Roughness map (darker = wetter/mirror-like puddles)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#555555';
  rctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 65; i++) {
    const rx = Math.random() * 512;
    const ry = Math.random() * 512;
    const rad = 18 + Math.random() * 68;
    const rg = rctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
    rg.addColorStop(0, '#141414');
    rg.addColorStop(1, 'rgba(85,85,85,0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(rx, ry, rad, 0, Math.PI * 2);
    rctx.fill();
  }

  // Emissive map for glowing lane markings
  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = w;
  emissiveCanvas.height = h;
  const ectx = emissiveCanvas.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  ectx.fillStyle = '#00e5ff';
  ectx.fillRect(leftEdge - 6, 0, 12, h);
  ectx.fillStyle = '#ff2e93';
  ectx.fillRect(rightEdge - 6, 0, 12, h);

  dividers.forEach((norm, idx) => {
    const x = norm * w;
    const isCenter = idx === 1;
    const dashCount = 4;
    const step = h / dashCount;
    for (let d = 0; d < dashCount; d++) {
      const y = d * step + 28;
      const dh = step * 0.48;
      ectx.fillStyle = isCenter ? '#00c8ff' : '#3a4a6e';
      ectx.fillRect(x - (isCenter ? 5 : 3), y, isCenter ? 10 : 6, dh);
    }
  });

  const makeTex = (canvas, isColor = true) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 10);
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: makeTex(colorCanvas, true),
    roughnessMap: makeTex(roughCanvas, false),
    emissiveMap: makeTex(emissiveCanvas, true),
  };
}

function createWindowTexture(seedColor = '#00e5ff', altColor = '#ff2e93') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#060a1c';
  ctx.fillRect(0, 0, 256, 512);

  const cols = 8;
  const rows = 24;
  const cw = 256 / cols;
  const ch = 512 / rows;

  for (let r = 0; r < rows; r++) {
    // Occasional dark floor bands
    if (Math.random() < 0.14) continue;
    for (let col = 0; col < cols; col++) {
      if (Math.random() < 0.42) continue;
      const pick = Math.random();
      if (pick < 0.55) ctx.fillStyle = seedColor;
      else if (pick < 0.82) ctx.fillStyle = altColor;
      else ctx.fillStyle = '#ffd166';
      ctx.globalAlpha = 0.28 + Math.random() * 0.62;
      ctx.fillRect(col * cw + 5, r * ch + 5, cw - 10, ch - 10);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createBillboardTexture(title, subtitle, accent = '#00e5ff', bg2 = '#1b0a33') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#070b1e');
  grad.addColorStop(1, bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 512, 2);

  // Neon frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);

  // Accent corner triangles
  ctx.fillStyle = accent;
  ctx.fillRect(24, 24, 68, 8);
  ctx.fillRect(420, 224, 68, 8);

  // Text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.shadowColor = accent;
  ctx.shadowBlur = 22;
  ctx.font = '900 72px "Orbitron", "Segoe UI", sans-serif';
  ctx.fillText(title, 256, 108);

  ctx.shadowBlur = 12;
  ctx.fillStyle = accent;
  ctx.font = '700 28px "Rajdhani", "Segoe UI", sans-serif';
  ctx.fillText(subtitle, 256, 178);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#02040d');
  g.addColorStop(0.45, '#070c24');
  g.addColorStop(0.72, '#1c0f3c');
  g.addColorStop(0.88, '#46164e');
  g.addColorStop(0.96, '#8b2467');
  g.addColorStop(1.0, '#00b4d8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Stars in upper sky
  for (let i = 0; i < 240; i++) {
    const sx = Math.random() * 512;
    const sy = Math.random() * 290;
    const r = Math.random() < 0.15 ? 1.8 : 1.0;
    ctx.fillStyle = `rgba(248, 250, 252, ${0.25 + Math.random() * 0.7})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHorizonSunTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(0, 56, 0, 456);
  grad.addColorStop(0.0, '#ffd166');
  grad.addColorStop(0.35, '#ff2e93');
  grad.addColorStop(0.82, '#8b5cf6');
  grad.addColorStop(1.0, '#00e5ff');

  ctx.save();
  ctx.beginPath();
  ctx.arc(256, 256, 200, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Classic retro-futuristic horizontal slice bands
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 7; i++) {
    const y = 250 + i * 28;
    const h = 4 + i * 2.2;
    ctx.fillRect(0, y, 512, h);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CyberWorld {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.scrollOffset = 0;
    this.roadTextures = null;

    this.buildings = [];
    this.lightPoles = [];
    this.gantries = [];
    this.distantTraffic = [];
    this.reflectionStrips = [];

    this.buildSkyAndHorizon();
    this.buildRoad();
    this.buildCitySkyline();
    this.buildStreetlights();
    this.buildGantries();
    this.buildDistantTraffic();
  }

  buildSkyAndHorizon() {
    // Sky dome backdrop plane behind horizon (lightweight, always crisp)
    const skyGeo = new THREE.SphereGeometry(380, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({
      map: createSkyTexture(),
      side: THREE.BackSide,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(this.skyDome);

    // Iconic glowing cyber sun on the far horizon
    const sunGeo = new THREE.PlaneGeometry(150, 150);
    const sunMat = new THREE.MeshBasicMaterial({
      map: createHorizonSunTexture(),
      transparent: true,
      fog: false,
      depthWrite: false,
    });
    this.horizonSun = new THREE.Mesh(sunGeo, sunMat);
    this.horizonSun.position.set(0, 48, -310);
    this.group.add(this.horizonSun);

    // Horizon glow haze bar
    const glowGeo = new THREE.PlaneGeometry(460, 75);
    const glowMat = new THREE.MeshBasicMaterial({
      color: PALETTE.pink,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      fog: false,
      depthWrite: false,
    });
    const horizonGlow = new THREE.Mesh(glowGeo, glowMat);
    horizonGlow.position.set(0, 16, -295);
    this.group.add(horizonGlow);

    // Distant silhouette skyline mountains/towers
    const silGroup = new THREE.Group();
    const silMat = new THREE.MeshBasicMaterial({ color: 0x050819, fog: false });
    for (let i = 0; i < 36; i++) {
      const bw = 10 + Math.random() * 18;
      const bh = 28 + Math.random() * 78;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 8), silMat);
      const x = (i - 18) * 14 + (Math.random() - 0.5) * 6;
      mesh.position.set(x, bh * 0.5 - 2, -280 - Math.random() * 12);
      silGroup.add(mesh);
    }
    this.group.add(silGroup);
  }

  buildRoad() {
    this.roadTextures = createRoadTextures();

    // Main wet reflective highway
    const roadGeo = new THREE.PlaneGeometry(ROAD.totalWidth, ROAD.length);
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTextures.map,
      roughnessMap: this.roadTextures.roughnessMap,
      emissiveMap: this.roadTextures.emissiveMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.85,
      roughness: 0.24,
      metalness: 0.58,
    });
    this.roadMesh = new THREE.Mesh(roadGeo, roadMat);
    this.roadMesh.rotation.x = -Math.PI / 2;
    this.roadMesh.position.set(0, 0, -ROAD.length / 2 + 45);
    this.group.add(this.roadMesh);

    // Infinite dark wet city ground plane flanking the road
    const groundGeo = new THREE.PlaneGeometry(420, ROAD.length);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x040713,
      roughness: 0.5,
      metalness: 0.4,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.06, -ROAD.length / 2 + 45);
    this.group.add(ground);

    // Glowing neon grid strips running beside shoulders for ultra speed sensation
    const shoulderX = ROAD.totalWidth / 2;
    [-1, 1].forEach((side) => {
      const railColor = side < 0 ? PALETTE.cyan : PALETTE.pink;

      // Raised concrete curb
      const curbGeo = new THREE.BoxGeometry(0.9, 0.72, ROAD.length);
      const curbMat = new THREE.MeshStandardMaterial({
        color: 0x0d142a,
        roughness: 0.45,
        metalness: 0.7,
      });
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(side * (shoulderX + 0.4), 0.36, -ROAD.length / 2 + 45);
      this.group.add(curb);

      // Continuous neon guardrail tube
      const tubeGeo = new THREE.BoxGeometry(0.18, 0.16, ROAD.length);
      const tubeMat = new THREE.MeshBasicMaterial({ color: railColor });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.position.set(side * (shoulderX + 0.05), 0.78, -ROAD.length / 2 + 45);
      this.group.add(tube);

      // Wet road edge reflection ribbon
      const refGeo = new THREE.PlaneGeometry(1.1, ROAD.length);
      const refMat = new THREE.MeshBasicMaterial({
        color: railColor,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ref = new THREE.Mesh(refGeo, refMat);
      ref.rotation.x = -Math.PI / 2;
      ref.position.set(side * (shoulderX - 1.15), 0.015, -ROAD.length / 2 + 45);
      this.group.add(ref);
    });

    // Scrolling specular light pools on the wet highway
    const stripGeo = new THREE.PlaneGeometry(1.9, 7.5);
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const mat = new THREE.MeshBasicMaterial({
        color: side < 0 ? PALETTE.cyan : PALETTE.pink,
        transparent: true,
        opacity: 0.09,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const strip = new THREE.Mesh(stripGeo, mat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(side * 5.8, 0.02, -i * 20 + 20);
      this.group.add(strip);
      this.reflectionStrips.push(strip);
    }
  }

  buildCitySkyline() {
    const winTextures = [
      createWindowTexture('#00e5ff', '#2563eb'),
      createWindowTexture('#ff2e93', '#8b5cf6'),
      createWindowTexture('#8b5cf6', '#00e5ff'),
      createWindowTexture('#00e5ff', '#ffd166'),
    ];

    const adTextures = [
      createBillboardTexture('CODEVERSE', 'RACE BEYOND THE LIMITS', '#00e5ff', '#0b1838'),
      createBillboardTexture('NEON RUSH', 'OVERDRIVE 2099', '#ff2e93', '#270a2e'),
      createBillboardTexture('HYPERION', 'TURBO SYSTEMS', '#8b5cf6', '#160936'),
      createBillboardTexture('SYNC // 04', 'NIGHT CITY CIRCUIT', '#ffd166', '#211408'),
    ];

    const spanZ = 320;
    const countPerSide = 22;

    for (let side of [-1, 1]) {
      for (let i = 0; i < countPerSide; i++) {
        const group = new THREE.Group();
        const isFrontRow = i % 2 === 0;
        const w = isFrontRow ? 9 + Math.random() * 6 : 12 + Math.random() * 10;
        const d = 10 + Math.random() * 8;
        const h = isFrontRow ? 26 + Math.random() * 42 : 44 + Math.random() * 64;

        const winTex = winTextures[(i + (side > 0 ? 1 : 0)) % winTextures.length];
        const bMat = new THREE.MeshStandardMaterial({
          color: 0x091026,
          map: winTex,
          emissiveMap: winTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.9,
          roughness: 0.35,
          metalness: 0.72,
        });

        const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
        tower.position.y = h / 2;
        group.add(tower);

        // Glowing roofline trim
        const roofColor = (i + (side > 0 ? 2 : 0)) % 3 === 0 ? PALETTE.pink :
          (i % 2 === 0 ? PALETTE.cyan : PALETTE.purple);
        const trimGeo = new THREE.BoxGeometry(w + 0.3, 0.55, d + 0.3);
        const trimMat = new THREE.MeshBasicMaterial({ color: roofColor });
        const trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position.y = h + 0.1;
        group.add(trim);

        // Occasional rooftop spire
        if (Math.random() < 0.4) {
          const spire = new THREE.Mesh(
            new THREE.CylinderGeometry(0.12, 0.3, 8 + Math.random() * 10, 6),
            new THREE.MeshBasicMaterial({ color: 0x1a264d })
          );
          spire.position.y = h + 4.5;
          group.add(spire);
          const beacon = new THREE.Mesh(
            new THREE.SphereGeometry(0.35, 8, 8),
            new THREE.MeshBasicMaterial({ color: side < 0 ? PALETTE.cyan : PALETTE.pink })
          );
          beacon.position.y = h + 9.2;
          group.add(beacon);
        }

        // Occasional glowing vertical neon ad / billboard on front-row towers
        if (isFrontRow && i % 4 === 0) {
          const adTex = adTextures[(Math.floor(i / 4) + (side > 0 ? 2 : 0)) % adTextures.length];
          const adMat = new THREE.MeshBasicMaterial({ map: adTex });
          const adMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 4.25), adMat);
          adMesh.position.set(-side * (w / 2 + 0.25), 11 + Math.random() * 10, 0);
          adMesh.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
          group.add(adMesh);
        }

        const xDist = isFrontRow
          ? ROAD.totalWidth / 2 + 9.5 + Math.random() * 4.5
          : ROAD.totalWidth / 2 + 24 + Math.random() * 16;
        const zPos = 24 - (i / countPerSide) * spanZ + (Math.random() - 0.5) * 6;
        group.position.set(side * xDist, 0, zPos);

        this.group.add(group);
        this.buildings.push({ group, spanZ });
      }
    }
  }

  buildStreetlights() {
    const spanZ = 320;
    const count = 12;
    const spacing = spanZ / count;
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x162040,
      roughness: 0.4,
      metalness: 0.85,
    });

    for (let i = 0; i < count; i++) {
      const z = 20 - i * spacing;
      [-1, 1].forEach((side) => {
        const g = new THREE.Group();
        const color = side < 0 ? PALETTE.cyan : PALETTE.pink;

        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.24, 9.2, 0.24), poleMat);
        mast.position.set(0, 4.6, 0);
        g.add(mast);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.22), poleMat);
        arm.position.set(-side * 1.5, 9.1, 0);
        g.add(arm);

        const lamp = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.14, 0.4),
          new THREE.MeshBasicMaterial({ color })
        );
        lamp.position.set(-side * 2.2, 8.95, 0);
        g.add(lamp);

        // Subtle glowing halo strip on pole
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 3.2, 0.28),
          new THREE.MeshBasicMaterial({ color })
        );
        strip.position.set(-side * 0.1, 2.2, 0);
        g.add(strip);

        g.position.set(side * (ROAD.totalWidth / 2 + 1.1), 0, z);
        this.group.add(g);
        this.lightPoles.push({ group: g, spanZ });
      });
    }
  }

  buildGantries() {
    const labels = [
      { title: 'CODEVERSE', sub: 'NEON RUSH CIRCUIT', color: '#00e5ff' },
      { title: 'OVERDRIVE', sub: 'SPEED LIMIT: NONE', color: '#ff2e93' },
      { title: 'SECTOR 09', sub: 'CYBER HIGHWAY', color: '#8b5cf6' },
    ];
    const spanZ = 330;
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f1730,
      metalness: 0.82,
      roughness: 0.35,
    });

    for (let i = 0; i < 3; i++) {
      const info = labels[i];
      const g = new THREE.Group();
      const hw = ROAD.totalWidth / 2 + 1.8;

      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 11, 0.65), frameMat);
      leftPillar.position.set(-hw, 5.5, 0);
      g.add(leftPillar);

      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 11, 0.65), frameMat);
      rightPillar.position.set(hw, 5.5, 0);
      g.add(rightPillar);

      const beam = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 1.4, 0.75, 0.85), frameMat);
      beam.position.set(0, 10.6, 0);
      g.add(beam);

      const signTex = createBillboardTexture(info.title, info.sub, info.color, '#0a0f26');
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(10.8, 2.8),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      sign.position.set(0, 10.8, 0.55);
      g.add(sign);

      // Glowing underside chevron light bar
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD.width + 1.2, 0.14, 0.25),
        new THREE.MeshBasicMaterial({ color: info.color })
      );
      bar.position.set(0, 9.95, 0);
      g.add(bar);

      g.position.set(0, 0, -60 - i * (spanZ / 3));
      this.group.add(g);
      this.gantries.push({ group: g, spanZ });
    }
  }

  buildDistantTraffic() {
    // Distant elevated light streaks moving across the skyline
    const geo = new THREE.BoxGeometry(1.8, 0.26, 0.35);
    for (let i = 0; i < 20; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const color = dir > 0 ? PALETTE.cyan : PALETTE.pink;
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const y = 18 + Math.random() * 24;
      const z = -90 - Math.random() * 145;
      const x = (Math.random() - 0.5) * 180;
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      this.distantTraffic.push({
        mesh,
        dir,
        speed: 18 + Math.random() * 28,
      });
    }
  }

  update(dt, worldSpeed) {
    // Scroll road texture smoothly (matching worldSpeed)
    const repeatPerUnit = 10 / ROAD.length;
    this.scrollOffset += worldSpeed * dt * repeatPerUnit;
    this.roadTextures.map.offset.y = this.scrollOffset;
    this.roadTextures.roughnessMap.offset.y = this.scrollOffset;
    this.roadTextures.emissiveMap.offset.y = this.scrollOffset;

    const dz = worldSpeed * dt;

    // Recycle reflection strips
    for (let i = 0; i < this.reflectionStrips.length; i++) {
      const s = this.reflectionStrips[i];
      s.position.z += dz;
      if (s.position.z > 28) s.position.z -= 320;
    }

    // Recycle buildings
    for (let i = 0; i < this.buildings.length; i++) {
      const b = this.buildings[i];
      b.group.position.z += dz;
      if (b.group.position.z > 36) b.group.position.z -= b.spanZ;
    }

    // Recycle streetlights
    for (let i = 0; i < this.lightPoles.length; i++) {
      const p = this.lightPoles[i];
      p.group.position.z += dz;
      if (p.group.position.z > 28) p.group.position.z -= p.spanZ;
    }

    // Recycle overhead gantries
    for (let i = 0; i < this.gantries.length; i++) {
      const gn = this.gantries[i];
      gn.group.position.z += dz;
      if (gn.group.position.z > 28) gn.group.position.z -= gn.spanZ;
    }

    // Move distant skyline sky-traffic
    for (let i = 0; i < this.distantTraffic.length; i++) {
      const dtItem = this.distantTraffic[i];
      dtItem.mesh.position.x += dtItem.dir * dtItem.speed * dt;
      if (dtItem.mesh.position.x > 110) dtItem.mesh.position.x = -110;
      if (dtItem.mesh.position.x < -110) dtItem.mesh.position.x = 110;
    }
  }
}
