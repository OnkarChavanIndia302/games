import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import {
  CAR_THEMES,
  DIFFICULTY_LEVELS,
  PALETTE,
  PLAYER_PHYSICS,
  POWERUP_TYPES,
  QUALITY_PRESETS,
  ROAD,
} from './config.js';
import { CyberWorld } from './world.js';
import { PlayerCar } from './player.js';
import { TrafficManager } from './traffic.js';
import { ObstacleManager } from './obstacles.js';
import { PowerupManager } from './powerups.js';
import { EffectsManager } from './effects.js';
import { Controls } from './controls.js';
import { SoundEngine } from './audio.js';
import {
  loadHighScore,
  loadSelectedThemeId,
  loadSettings,
  loadTotalCoins,
  saveHighScore,
  saveSelectedThemeId,
  saveSettings,
  saveTotalCoins,
} from './storage.js';

export const GAME_STATE = {
  MENU: 'menu',
  GARAGE: 'garage',
  COUNTDOWN: 'countdown',
  PLAYING: 'playing',
  PAUSED: 'paused',
  CRASH: 'crash',
  GAMEOVER: 'gameover',
};

export class NeonRushGame {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.settings = loadSettings();
    this.highScore = loadHighScore();
    this.totalCoins = loadTotalCoins();
    this.selectedThemeId = loadSelectedThemeId();

    this.state = GAME_STATE.MENU;
    this.previousState = GAME_STATE.MENU;
    this.elapsed = 0;
    this.rafId = null;
    this.lastFrameTime = 0;

    // Run stats
    this.score = 0;
    this.distance = 0;
    this.coinsRun = 0;
    this.speed = PLAYER_PHYSICS.baseSpeed;
    this.nitro = PLAYER_PHYSICS.nitroMax;
    this.isNitro = false;
    this.wasNitro = false;
    this.hasShield = false;
    this.magnetTimer = 0;
    this.invulnTimer = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.nearMissCount = 0;
    this.currentLevelIdx = 0;
    this.isNewRecord = false;

    // Spawning & camera juice
    this.spawnTimer = 0.8;
    this.powerupTimer = 5.5;
    this.coinTimer = 2.0;
    this.countdownTimer = 0;
    this.crashTimer = 0;
    this.hitStopTimer = 0;
    this.shakeAmount = 0;
    this.garageAngle = 0.65;
    this.camCurrentPos = new THREE.Vector3(0, 5.2, 11.2);
    this.camCurrentLook = new THREE.Vector3(0, 1.3, -18);

    this.initRenderer();
    this.initScene();
    this.initModules();
    this.applyQuality(this.settings.quality);

    this.resizeHandler = () => this.handleResize();
    window.addEventListener('resize', this.resizeHandler);
    this.handleResize();

    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'game-canvas';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.midnight);
    this.scene.fog = new THREE.FogExp2(PALETTE.midnight, 0.0068);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 460);
    this.camera.position.copy(this.camCurrentPos);

    // Optional Bloom Post-Processing
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.62,
      0.48,
      0.24
    );
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
  }

  initScene() {
    // Rich cyberpunk three-point + hemisphere lighting
    const hemi = new THREE.HemisphereLight(0x47d7ff, 0x2e0b44, 0.95);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xc2e9ff, 1.15);
    keyLight.position.set(14, 24, 18);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff2e93, 0.95);
    rimLight.position.set(-16, 12, -26);
    this.scene.add(rimLight);

    const ambient = new THREE.AmbientLight(0x131b3a, 0.65);
    this.scene.add(ambient);
  }

  initModules() {
    this.sound = new SoundEngine(this.settings);
    this.world = new CyberWorld(this.scene);
    this.player = new PlayerCar(this.scene, this.selectedThemeId);
    this.traffic = new TrafficManager(this.scene);
    this.obstacles = new ObstacleManager(this.scene);
    this.powerups = new PowerupManager(this.scene);
    this.effects = new EffectsManager(this.scene);

    this.controls = new Controls({
      onUserInteract: () => this.sound.unlock(),
      onPause: () => {
        if (this.state === GAME_STATE.PLAYING || this.state === GAME_STATE.COUNTDOWN) {
          this.pause();
        } else if (this.state === GAME_STATE.PAUSED) {
          this.resume();
        }
      },
      onRestart: () => {
        if (this.state === GAME_STATE.GAMEOVER || this.state === GAME_STATE.PAUSED) {
          this.startRace();
        }
      },
    });
  }

  applyQuality(qualityKey) {
    const preset = QUALITY_PRESETS[qualityKey] || QUALITY_PRESETS.high;
    this.qualityPreset = preset;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio));
    this.bloomPass.enabled = preset.bloom;
    this.bloomPass.strength = preset.bloomStrength;
    this.scene.fog.density = preset.fogDensity;
    this.effects.setQuality(preset);
    this.handleResize();
  }

  handleResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }

  // ---- PUBLIC API FOR UI ----

  unlockAudio() {
    this.sound.unlock();
  }

  setState(next) {
    this.previousState = this.state;
    this.state = next;
    this.callbacks.onStateChange?.(next, this.getSnapshot());
  }

  startRace() {
    this.sound.unlock();
    this.sound.playClick();
    this.controls.resetAll();

    this.score = 0;
    this.distance = 0;
    this.coinsRun = 0;
    this.speed = PLAYER_PHYSICS.baseSpeed * 0.72;
    this.nitro = PLAYER_PHYSICS.nitroMax;
    this.isNitro = false;
    this.wasNitro = false;
    this.hasShield = false;
    this.magnetTimer = 0;
    this.invulnTimer = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.nearMissCount = 0;
    this.currentLevelIdx = 0;
    this.isNewRecord = false;
    this.spawnTimer = 1.05;
    this.powerupTimer = 5.2;
    this.coinTimer = 1.3;
    this.shakeAmount = 0;
    this.hitStopTimer = 0;
    this.countdownTimer = 2.1; // Crisp 3-2-1-GO countdown while car revs

    this.player.reset();
    this.traffic.clearAll();
    this.obstacles.clearAll();
    this.powerups.clearAll();
    this.effects.clearDynamic();

    // Seed a welcoming coin trail ahead so the first second feels rewarding
    this.powerups.spawnCoinLine(1, -65, 5, 7);
    this.powerups.spawnCoinLine(2, -135, 5, 7);

    this.sound.setRacingState(true);
    this.setState(GAME_STATE.COUNTDOWN);
  }

  pause() {
    if (this.state !== GAME_STATE.PLAYING && this.state !== GAME_STATE.COUNTDOWN) return;
    this.sound.playClick();
    this.sound.updateDriving(0, false, true);
    this.setState(GAME_STATE.PAUSED);
  }

  resume() {
    if (this.state !== GAME_STATE.PAUSED) return;
    this.sound.playClick();
    this.lastFrameTime = performance.now();
    this.setState(this.previousState === GAME_STATE.COUNTDOWN ? GAME_STATE.COUNTDOWN : GAME_STATE.PLAYING);
  }

  goToMenu() {
    this.sound.unlock();
    this.sound.playClick();
    this.controls.resetAll();
    this.traffic.clearAll();
    this.obstacles.clearAll();
    this.powerups.clearAll();
    this.effects.clearDynamic();
    this.player.reset();
    this.speed = PLAYER_PHYSICS.baseSpeed * 0.65;
    this.sound.setRacingState(false);
    this.setState(GAME_STATE.MENU);
  }

  openGarage() {
    this.sound.unlock();
    this.sound.playClick();
    this.traffic.clearAll();
    this.obstacles.clearAll();
    this.powerups.clearAll();
    this.player.reset();
    this.garageAngle = 0.62;
    this.sound.setRacingState(false);
    this.setState(GAME_STATE.GARAGE);
  }

  selectTheme(themeId) {
    this.sound.unlock();
    this.sound.playClick();
    if (!CAR_THEMES.some((t) => t.id === themeId)) return;
    this.selectedThemeId = themeId;
    saveSelectedThemeId(themeId);
    this.player.applyTheme(themeId);
    this.effects.spawnShockwave(0, 0.25, 0, this.player.theme.accent, 5.2);
    this.callbacks.onThemeChange?.(this.player.theme);
  }

  updateSettings(partial) {
    this.settings = { ...this.settings, ...partial };
    saveSettings(this.settings);
    this.sound.updateSettings(this.settings);
    if (partial.quality) {
      this.applyQuality(partial.quality);
    }
    this.callbacks.onSettingsChange?.(this.settings);
  }

  resetHighScore() {
    this.sound.unlock();
    this.sound.playClick();
    this.highScore = saveHighScore(0);
    this.callbacks.onHudUpdate?.(this.getSnapshot());
  }

  toggleMute() {
    this.sound.unlock();
    this.updateSettings({ muted: !this.settings.muted });
    if (!this.settings.muted) this.sound.playClick();
  }

  getLevel() {
    return DIFFICULTY_LEVELS[this.currentLevelIdx];
  }

  getSnapshot() {
    const level = this.getLevel();
    return {
      state: this.state,
      score: Math.floor(this.score),
      highScore: this.highScore,
      isNewRecord: this.isNewRecord,
      distance: Math.floor(this.distance),
      speedKmh: Math.round(this.speed * PLAYER_PHYSICS.speedToKmh),
      coinsRun: this.coinsRun,
      totalCoins: this.totalCoins,
      nitro: this.nitro,
      isNitro: this.isNitro,
      hasShield: this.hasShield,
      magnetTimer: this.magnetTimer,
      magnetMax: PLAYER_PHYSICS.magnetDuration,
      combo: this.combo,
      level: level.level,
      levelName: level.name,
      scoreMult: level.scoreMult,
      nearMissCount: this.nearMissCount,
      theme: this.player.theme,
      countdownValue: Math.max(0, Math.ceil(this.countdownTimer / 0.7)),
    };
  }

  // ---- MAIN LOOP ----

  loop(now) {
    this.rafId = window.requestAnimationFrame((t) => this.loop(t));
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (this.state === GAME_STATE.PAUSED) {
      this.renderFrame();
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      this.renderFrame();
      return;
    }

    this.elapsed += rawDt;

    if (this.state === GAME_STATE.MENU) {
      this.updateMenu(rawDt);
    } else if (this.state === GAME_STATE.GARAGE) {
      this.updateGarage(rawDt);
    } else if (this.state === GAME_STATE.COUNTDOWN) {
      this.updateCountdown(rawDt);
    } else if (this.state === GAME_STATE.PLAYING) {
      this.updatePlaying(rawDt);
    } else if (this.state === GAME_STATE.CRASH) {
      this.updateCrash(rawDt);
    } else if (this.state === GAME_STATE.GAMEOVER) {
      this.updateGameOverIdle(rawDt);
    }

    this.renderFrame();
  }

  updateMenu(dt) {
    const cruiseSpeed = 38;
    this.world.update(dt, cruiseSpeed);
    this.player.update(dt, { left: false, right: false }, cruiseSpeed, { isRacing: false });
    this.effects.update(dt, cruiseSpeed, false, false);

    // Subtle cinematic hero sweep camera
    const targetX = Math.sin(this.elapsed * 0.28) * 3.4;
    const targetY = 3.2 + Math.sin(this.elapsed * 0.4) * 0.45;
    const targetZ = 8.4 + Math.cos(this.elapsed * 0.25) * 0.8;

    this.camCurrentPos.lerp(new THREE.Vector3(targetX, targetY, targetZ), dt * 2.5);
    this.camCurrentLook.lerp(new THREE.Vector3(0, 1.35, -18), dt * 2.5);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    this.camera.fov += (60 - this.camera.fov) * dt * 4;
    this.camera.updateProjectionMatrix();
  }

  updateGarage(dt) {
    const cruiseSpeed = 10;
    this.world.update(dt, cruiseSpeed);
    this.player.update(dt, { left: false, right: false }, cruiseSpeed * 1.4, { isRacing: false });
    this.effects.update(dt, cruiseSpeed, false, false);

    this.garageAngle += dt * 0.36;
    const rad = 6.2;
    const tx = Math.sin(this.garageAngle) * rad;
    const tz = Math.cos(this.garageAngle) * rad;
    this.camCurrentPos.lerp(new THREE.Vector3(tx, 2.35, tz), dt * 4.5);
    this.camCurrentLook.lerp(new THREE.Vector3(0, 0.78, 0), dt * 5);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    this.camera.fov += (50 - this.camera.fov) * dt * 5;
    this.camera.updateProjectionMatrix();
  }

  updateCountdown(dt) {
    const prevSec = Math.ceil(this.countdownTimer / 0.7);
    this.countdownTimer -= dt;
    const nextSec = Math.ceil(this.countdownTimer / 0.7);

    if (nextSec !== prevSec && nextSec >= 1 && nextSec <= 3) {
      this.sound.playHover();
    }

    this.speed += (PLAYER_PHYSICS.baseSpeed * 0.9 - this.speed) * dt * 3;
    this.world.update(dt, this.speed);
    this.powerups.update(dt, this.speed, this.elapsed, this.player.x, false);
    this.player.update(dt, this.controls.state, this.speed, { isRacing: true });
    this.effects.update(dt, this.speed, false, true);
    this.updateChaseCamera(dt, false, false);
    this.sound.updateDriving(0.35 + (1 - Math.max(0, this.countdownTimer) / 2.1) * 0.35, false, false);

    this.callbacks.onHudUpdate?.(this.getSnapshot());

    if (this.countdownTimer <= 0) {
      this.sound.playNitroBurst();
      this.callbacks.onToast?.('GO!', 'cyan');
      this.setState(GAME_STATE.PLAYING);
    }
  }

  updatePlaying(dt) {
    const input = this.controls.state;
    const level = this.getLevel();

    // Nitro logic
    const wantsNitro = input.nitro && this.nitro > (this.wasNitro ? 1.5 : 10);
    this.isNitro = wantsNitro;
    if (this.isNitro && !this.wasNitro) {
      this.sound.playNitroBurst();
      this.shakeAmount = Math.max(this.shakeAmount, 0.22);
      this.effects.spawnShockwave(this.player.x, 0.25, 2.2, this.player.theme.flame, 4.2);
    }
    this.wasNitro = this.isNitro;

    if (this.isNitro) {
      this.nitro = Math.max(0, this.nitro - PLAYER_PHYSICS.nitroDrainRate * dt);
    } else {
      this.nitro = Math.min(PLAYER_PHYSICS.nitroMax, this.nitro + PLAYER_PHYSICS.nitroRegenRate * dt);
    }

    // Speed calculation
    const levelBase = PLAYER_PHYSICS.baseSpeed + level.speedBonus;
    let targetSpeed = levelBase;
    if (input.up) targetSpeed = PLAYER_PHYSICS.maxCruiseSpeed + level.speedBonus;
    else if (input.down) targetSpeed = Math.max(PLAYER_PHYSICS.minSpeed, levelBase * 0.52);

    if (this.isNitro) {
      targetSpeed += PLAYER_PHYSICS.nitroBonusSpeed;
    }

    const rate = targetSpeed > this.speed
      ? (this.isNitro ? PLAYER_PHYSICS.accelRate * 1.9 : PLAYER_PHYSICS.accelRate)
      : (input.down ? PLAYER_PHYSICS.brakeRate : PLAYER_PHYSICS.coastDecel);
    this.speed += Math.sign(targetSpeed - this.speed) * Math.min(Math.abs(targetSpeed - this.speed), rate * dt);

    // Distance & Score progression
    const distStep = this.speed * dt * 0.46;
    this.distance += distStep;
    this.score += distStep * 3.2 * level.scoreMult * (this.isNitro ? 1.4 : 1) * (1 + (this.combo - 1) * 0.12);

    // Difficulty level-up check
    for (let i = DIFFICULTY_LEVELS.length - 1; i >= 0; i--) {
      if (this.distance >= DIFFICULTY_LEVELS[i].minDist) {
        if (i > this.currentLevelIdx) {
          this.currentLevelIdx = i;
          this.sound.playLevelUp();
          this.callbacks.onToast?.(`${DIFFICULTY_LEVELS[i].name}`, 'purple');
        }
        break;
      }
    }

    // Timers
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    // Update world, player, entities
    this.world.update(dt, this.speed);
    this.player.update(dt, input, this.speed, {
      isRacing: true,
      isNitro: this.isNitro,
      isBraking: input.down && !this.isNitro,
      hasShield: this.hasShield,
      hasMagnet: this.magnetTimer > 0,
      invulnTimer: this.invulnTimer,
    });

    // Exhaust glow & nitro flame sparks
    if (this.isNitro || Math.random() < 0.35) {
      const fx = this.player.x;
      this.effects.spawnExhaustSpark(fx - 0.45, 0.34, 2.35, this.player.theme.flame, this.isNitro);
      this.effects.spawnExhaustSpark(fx + 0.45, 0.34, 2.35, this.player.theme.flame, this.isNitro);
    }

    // Spawning waves
    this.updateSpawning(dt, level);

    this.traffic.update(dt, this.speed, this.elapsed);
    this.obstacles.update(dt, this.speed, this.elapsed);
    this.powerups.update(dt, this.speed, this.elapsed, this.player.x, this.magnetTimer > 0);
    this.effects.update(dt, this.speed, this.isNitro, true);

    // Collisions & pickups
    this.checkCollisions();
    this.checkPickups();

    // Camera & audio
    this.updateChaseCamera(dt, this.isNitro, input.down);
    const speedNorm = (this.speed - PLAYER_PHYSICS.minSpeed) / (PLAYER_PHYSICS.maxCruiseSpeed - PLAYER_PHYSICS.minSpeed);
    this.sound.updateDriving(speedNorm, this.isNitro, false);

    // Live high score indicator
    if (this.score > this.highScore) {
      this.highScore = Math.floor(this.score);
      this.isNewRecord = true;
    }

    this.callbacks.onHudUpdate?.(this.getSnapshot());
  }

  updateSpawning(dt, level) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = level.spawnInterval * (0.86 + Math.random() * 0.32);

      // Guaranteed fair wave spawning: always leave >= minClearLanes open
      const lanes = [0, 1, 2, 3];
      const maxBlocked = Math.max(1, ROAD.laneCount - level.minClearLanes);
      const blockCount = Math.min(maxBlocked, Math.random() < 0.5 ? 1 : (Math.random() < 0.65 ? 2 : 3));

      // Shuffle lanes
      for (let i = lanes.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
      }

      const chosen = lanes.slice(0, blockCount);
      chosen.forEach((lane) => {
        const z = ROAD.spawnZ - Math.random() * 18;
        if (this.traffic.isLaneOccupiedNear(lane, z, 28)) return;

        if (Math.random() < level.obstacleChance) {
          this.obstacles.spawn(lane, z);
        } else {
          this.traffic.spawn(lane, z);
        }
      });

      // Occasionally drop coins in one of the guaranteed safe lanes
      this.coinTimer -= level.spawnInterval;
      if (this.coinTimer <= 0 && lanes.length > blockCount) {
        this.coinTimer = 1.9 + Math.random() * 1.4;
        const safeLane = lanes[blockCount];
        this.powerups.spawnCoinLine(safeLane, ROAD.spawnZ - 6, 3 + Math.floor(Math.random() * 3), 6.2);
      }
    }

    // Power-up spawning (Nitro / Shield / Magnet)
    this.powerupTimer -= dt;
    if (this.powerupTimer <= 0) {
      this.powerupTimer = 7.5 + Math.random() * 5.0;
      const freeLanes = [0, 1, 2, 3].filter(
        (l) => !this.traffic.isLaneOccupiedNear(l, ROAD.spawnZ, 30)
      );
      if (freeLanes.length > 0) {
        const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
        const roll = Math.random();
        let type = POWERUP_TYPES.NITRO;
        if (roll < 0.34 && !this.hasShield) type = POWERUP_TYPES.SHIELD;
        else if (roll < 0.66) type = POWERUP_TYPES.MAGNET;
        else type = POWERUP_TYPES.NITRO;
        this.powerups.spawnPowerup(type, lane, ROAD.spawnZ);
      }
    }
  }

  checkCollisions() {
    const pBox = this.player.getHitbox();

    const handleHazard = (entity, isVehicle) => {
      const dx = Math.abs(pBox.x - entity.x);
      const dz = Math.abs(pBox.z - entity.z);
      const hitX = pBox.halfW + entity.halfW;
      const hitZ = pBox.halfL + entity.halfL;

      if (dx < hitX && dz < hitZ) {
        if (this.invulnTimer > 0) return false;

        if (this.hasShield) {
          // Shield absorbs the collision!
          this.hasShield = false;
          this.invulnTimer = PLAYER_PHYSICS.invulnDuration;
          this.hitStopTimer = 0.065;
          this.shakeAmount = 0.72;
          this.sound.playShieldBreak();
          this.effects.spawnBurst(this.player.x, 1.0, entity.z * 0.4, PALETTE.cyan, 28, {
            speed: 18,
            life: 0.65,
            scale: 1.2,
          });
          this.effects.spawnShockwave(this.player.x, 0.4, 0, PALETTE.cyan, 8.5);
          entity.active = false;
          entity.mesh.visible = false;
          this.callbacks.onToast?.('SHIELD ABSORBED', 'cyan');
          return true;
        }

        // Fatal collision -> dramatic crash transition
        this.triggerCrash(entity.x, entity.z, isVehicle);
        return true;
      }

      // Near-miss reward check
      if (
        !entity.nearMissed &&
        entity.z > ROAD.playerZ + 1.4 &&
        entity.z < ROAD.playerZ + 6.5 &&
        dx < hitX + 1.45
      ) {
        entity.nearMissed = true;
        this.nearMissCount++;
        this.combo = Math.min(8, this.combo + 1);
        this.comboTimer = 4.2;
        const bonus = Math.round(100 * this.combo * this.getLevel().scoreMult);
        this.score += bonus;
        this.nitro = Math.min(PLAYER_PHYSICS.nitroMax, this.nitro + PLAYER_PHYSICS.nearMissNitroGain);
        this.sound.playNearMiss();
        this.shakeAmount = Math.max(this.shakeAmount, 0.14);
        this.callbacks.onToast?.(`NEAR MISS +${bonus}`, 'gold');
      }

      return false;
    };

    const vehicles = this.traffic.getActive();
    for (let i = 0; i < vehicles.length; i++) {
      if (handleHazard(vehicles[i], true)) return;
    }

    const obs = this.obstacles.getActive();
    for (let i = 0; i < obs.length; i++) {
      if (handleHazard(obs[i], false)) return;
    }
  }

  checkPickups() {
    const px = this.player.x;
    const pz = ROAD.playerZ;
    const items = this.powerups.getActive();

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const dx = px - item.x;
      const dz = pz - item.z;
      const dist = Math.hypot(dx, dz);
      const hitDist = item.radius + 1.35;

      if (dist < hitDist) {
        this.powerups.collect(item);

        if (item.type === POWERUP_TYPES.COIN) {
          this.coinsRun++;
          this.totalCoins++;
          this.score += Math.round(50 * this.combo * this.getLevel().scoreMult);
          this.nitro = Math.min(PLAYER_PHYSICS.nitroMax, this.nitro + 3.5);
          this.sound.playCoin(this.combo);
          this.effects.spawnBurst(item.x, 1.0, item.z, PALETTE.gold, 10, {
            speed: 9,
            life: 0.42,
            scale: 0.85,
          });
        } else if (item.type === POWERUP_TYPES.NITRO) {
          this.nitro = Math.min(PLAYER_PHYSICS.nitroMax, this.nitro + PLAYER_PHYSICS.nitroPickupGain);
          this.score += 150;
          this.sound.playPowerup('nitro');
          this.effects.spawnBurst(item.x, 1.1, item.z, PALETTE.cyan, 20, {
            speed: 14,
            life: 0.52,
          });
          this.effects.spawnShockwave(this.player.x, 0.3, 0, PALETTE.cyan, 5.5);
          this.callbacks.onToast?.('NITRO CHARGED', 'cyan');
        } else if (item.type === POWERUP_TYPES.SHIELD) {
          this.hasShield = true;
          this.score += 150;
          this.sound.playPowerup('shield');
          this.effects.spawnBurst(item.x, 1.1, item.z, 0x38bdf8, 22, {
            speed: 13,
            life: 0.58,
          });
          this.effects.spawnShockwave(this.player.x, 0.3, 0, PALETTE.blue, 6.2);
          this.callbacks.onToast?.('SHIELD ACTIVE', 'cyan');
        } else if (item.type === POWERUP_TYPES.MAGNET) {
          this.magnetTimer = PLAYER_PHYSICS.magnetDuration;
          this.score += 150;
          this.sound.playPowerup('magnet');
          this.effects.spawnBurst(item.x, 1.1, item.z, PALETTE.pink, 22, {
            speed: 13,
            life: 0.58,
          });
          this.effects.spawnShockwave(this.player.x, 0.3, 0, PALETTE.pink, 6.2);
          this.callbacks.onToast?.('COIN MAGNET', 'pink');
        }
      }
    }
  }

  triggerCrash(hitX, hitZ) {
    this.sound.playCollision();
    this.sound.updateDriving(0, false, true);
    this.shakeAmount = 1.1;
    this.crashTimer = 0.85;
    this.isNitro = false;

    const midX = (this.player.x + hitX) * 0.5;
    const midZ = hitZ * 0.35;
    this.effects.spawnBurst(midX, 0.9, midZ, PALETTE.gold, 34, { speed: 22, life: 0.8, scale: 1.25 });
    this.effects.spawnBurst(midX, 1.0, midZ, PALETTE.pink, 26, { speed: 18, life: 0.72, scale: 1.1 });
    this.effects.spawnShockwave(midX, 0.3, midZ, PALETTE.danger, 10.5);

    // Save high score & coins
    const finalScore = Math.floor(this.score);
    if (finalScore >= loadHighScore()) {
      this.highScore = saveHighScore(finalScore);
      this.isNewRecord = finalScore > 0;
    }
    saveTotalCoins(this.totalCoins);

    this.setState(GAME_STATE.CRASH);
  }

  updateCrash(dt) {
    this.crashTimer -= dt;
    const slowScale = Math.max(0.12, this.crashTimer / 0.85);
    this.speed *= Math.pow(0.08, dt);
    this.world.update(dt * slowScale, this.speed);
    this.effects.update(dt * slowScale, this.speed, false, false);

    // Camera pull back + shake decay
    this.shakeAmount = Math.max(0, this.shakeAmount - dt * 1.6);
    const sx = this.settings.cameraShake ? (Math.random() - 0.5) * this.shakeAmount : 0;
    const sy = this.settings.cameraShake ? (Math.random() - 0.5) * this.shakeAmount * 0.8 : 0;
    this.camCurrentPos.lerp(new THREE.Vector3(this.player.x * 0.55, 6.4, 13.5), dt * 3.5);
    this.camera.position.set(this.camCurrentPos.x + sx, this.camCurrentPos.y + sy, this.camCurrentPos.z);
    this.camera.lookAt(this.player.x * 0.6, 1.0, -4);

    if (this.crashTimer <= 0) {
      this.setState(GAME_STATE.GAMEOVER);
    }
  }

  updateGameOverIdle(dt) {
    this.effects.update(dt * 0.35, 0, false, false);
    this.world.update(dt * 0.15, 14);
    const sway = Math.sin(this.elapsed * 0.4) * 2.2;
    this.camCurrentPos.lerp(new THREE.Vector3(this.player.x * 0.5 + sway, 5.8, 12.6), dt * 1.8);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.player.x * 0.4, 0.9, -4);
  }

  updateChaseCamera(dt, isNitro, isBraking) {
    const px = this.player.x;
    const speedRatio = Math.max(0, Math.min(1.5, (this.speed - PLAYER_PHYSICS.baseSpeed) / 55));

    const targetX = px * 0.78;
    const targetY = isNitro ? 4.35 : 4.75 + speedRatio * 0.18;
    const targetZ = isNitro ? 10.6 : (isBraking ? 9.1 : 9.8 + speedRatio * 0.5);

    this.camCurrentPos.x += (targetX - this.camCurrentPos.x) * Math.min(1, dt * 8.5);
    this.camCurrentPos.y += (targetY - this.camCurrentPos.y) * Math.min(1, dt * 7);
    this.camCurrentPos.z += (targetZ - this.camCurrentPos.z) * Math.min(1, dt * 6.5);

    // Subtle shake during nitro or decaying collision shake
    this.shakeAmount = Math.max(0, this.shakeAmount - dt * 2.4);
    const nitroShake = isNitro ? 0.055 : 0;
    const totalShake = this.settings.cameraShake ? (this.shakeAmount + nitroShake) : 0;
    const sx = (Math.random() - 0.5) * totalShake;
    const sy = (Math.random() - 0.5) * totalShake * 0.75;

    this.camera.position.set(
      this.camCurrentPos.x + sx,
      this.camCurrentPos.y + sy,
      this.camCurrentPos.z
    );

    const lookX = px * 0.45;
    this.camCurrentLook.x += (lookX - this.camCurrentLook.x) * Math.min(1, dt * 10);
    this.camCurrentLook.y = 1.4;
    this.camCurrentLook.z = -24;
    this.camera.lookAt(this.camCurrentLook);

    // Speed-based FOV warp
    const targetFov = 62 + speedRatio * 9 + (isNitro ? 9 : 0);
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6.5);
    this.camera.updateProjectionMatrix();
  }

  renderFrame() {
    if (this.qualityPreset.bloom) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resizeHandler);
    this.controls.dispose();
    this.sound.dispose();
    this.renderer.dispose();
  }
}
