import { CAR_THEMES, QUALITY_PRESETS } from './config.js';
import { GAME_STATE } from './game.js';

// Handles all screens, HUD updates, garage theme cards, settings, modals, toasts, and touch buttons.

export class GameUI {
  constructor(game) {
    this.game = game;
    this.toastTimer = null;
    this.resetConfirmArmed = false;

    this.cacheElements();
    this.buildGarageCards();
    this.bindEvents();
    this.syncSettingsUI();
    this.syncGarageSelection(this.game.player.theme.id);
    this.updateState(this.game.state, this.game.getSnapshot());
  }

  cacheElements() {
    // Screen overlays
    this.screens = {
      menu: document.getElementById('screen-menu'),
      garage: document.getElementById('screen-garage'),
      hud: document.getElementById('screen-hud'),
      pause: document.getElementById('screen-pause'),
      gameover: document.getElementById('screen-gameover'),
    };

    this.modals = {
      howto: document.getElementById('modal-howto'),
      settings: document.getElementById('modal-settings'),
    };

    // Menu elements
    this.menuBestScore = document.getElementById('menu-best-score');
    this.menuTotalCoins = document.getElementById('menu-total-coins');

    // HUD elements
    this.hudScore = document.getElementById('hud-score');
    this.hudHighScore = document.getElementById('hud-highscore');
    this.hudDistance = document.getElementById('hud-distance');
    this.hudCoins = document.getElementById('hud-coins');
    this.hudLevel = document.getElementById('hud-level');
    this.hudLevelName = document.getElementById('hud-level-name');
    this.hudCombo = document.getElementById('hud-combo');
    this.hudSpeed = document.getElementById('hud-speed');
    this.hudSpeedArc = document.getElementById('hud-speed-arc');
    this.hudNitroFill = document.getElementById('hud-nitro-fill');
    this.hudNitroPct = document.getElementById('hud-nitro-pct');
    this.hudNitroBox = document.getElementById('hud-nitro-box');
    this.hudShieldPill = document.getElementById('hud-shield-pill');
    this.hudMagnetPill = document.getElementById('hud-magnet-pill');
    this.hudMagnetBar = document.getElementById('hud-magnet-bar');
    this.hudMuteBtn = document.getElementById('btn-hud-mute');
    this.countdownEl = document.getElementById('countdown-overlay');
    this.toastEl = document.getElementById('game-toast');
    this.nitroVignette = document.getElementById('nitro-vignette');

    // Garage elements
    this.garageGrid = document.getElementById('garage-grid');
    this.garageCarName = document.getElementById('garage-car-name');
    this.garageCarDesc = document.getElementById('garage-car-desc');
    this.statSpeed = document.getElementById('stat-speed');
    this.statHandling = document.getElementById('stat-handling');
    this.statNitro = document.getElementById('stat-nitro');

    // Game Over elements
    this.goScore = document.getElementById('go-score');
    this.goBest = document.getElementById('go-best');
    this.goDistance = document.getElementById('go-distance');
    this.goCoins = document.getElementById('go-coins');
    this.goLevel = document.getElementById('go-level');
    this.goNearMiss = document.getElementById('go-nearmiss');
    this.goNewRecord = document.getElementById('go-new-record');

    // Settings controls
    this.volMaster = document.getElementById('set-master');
    this.volSfx = document.getElementById('set-sfx');
    this.volMusic = document.getElementById('set-music');
    this.valMaster = document.getElementById('val-master');
    this.valSfx = document.getElementById('val-sfx');
    this.valMusic = document.getElementById('val-music');
    this.chkShake = document.getElementById('set-shake');
    this.chkMute = document.getElementById('set-mute');
    this.qualityButtons = Array.from(document.querySelectorAll('.quality-btn'));
    this.btnResetScore = document.getElementById('btn-reset-score');
  }

  buildGarageCards() {
    this.garageGrid.innerHTML = '';
    CAR_THEMES.forEach((theme) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'theme-card';
      card.dataset.themeId = theme.id;
      card.style.setProperty('--swatch', theme.accentHex);
      card.style.setProperty('--swatch2', theme.secondaryHex);

      card.innerHTML = `
        <span class="theme-swatch">
          <span class="swatch-core"></span>
        </span>
        <span class="theme-info">
          <strong>${theme.name}</strong>
          <small>${theme.label}</small>
        </span>
        <span class="theme-check">EQUIPPED</span>
      `;

      card.addEventListener('mouseenter', () => {
        this.game.sound.playHover();
      });
      card.addEventListener('click', () => {
        this.game.selectTheme(theme.id);
      });

      this.garageGrid.appendChild(card);
    });
  }

  bindEvents() {
    // Unlock audio on first pointer click anywhere
    window.addEventListener('pointerdown', () => this.game.unlockAudio(), { once: true });

    // Subtle hover SFX on all buttons
    document.addEventListener('pointerover', (e) => {
      const btn = e.target.closest('button');
      if (btn && !btn.classList.contains('touch-btn')) {
        this.game.sound.playHover();
      }
    });

    // Menu buttons
    document.getElementById('btn-start').addEventListener('click', () => this.game.startRace());
    document.getElementById('btn-garage').addEventListener('click', () => this.game.openGarage());
    document.getElementById('btn-howto').addEventListener('click', () => this.openModal('howto'));
    document.getElementById('btn-settings').addEventListener('click', () => this.openModal('settings'));

    // Garage buttons
    document.getElementById('btn-garage-back').addEventListener('click', () => this.game.goToMenu());
    document.getElementById('btn-garage-race').addEventListener('click', () => this.game.startRace());

    // HUD buttons
    document.getElementById('btn-hud-pause').addEventListener('click', () => this.game.pause());
    this.hudMuteBtn.addEventListener('click', () => this.game.toggleMute());

    // Pause buttons
    document.getElementById('btn-resume').addEventListener('click', () => this.game.resume());
    document.getElementById('btn-pause-restart').addEventListener('click', () => this.game.startRace());
    document.getElementById('btn-pause-settings').addEventListener('click', () => this.openModal('settings'));
    document.getElementById('btn-pause-menu').addEventListener('click', () => this.game.goToMenu());

    // Game Over buttons
    document.getElementById('btn-play-again').addEventListener('click', () => this.game.startRace());
    document.getElementById('btn-go-garage').addEventListener('click', () => this.game.openGarage());
    document.getElementById('btn-go-menu').addEventListener('click', () => this.game.goToMenu());

    // Modal close buttons & backdrop click
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.game.sound.playClick();
        this.closeAllModals();
      });
    });
    Object.values(this.modals).forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.game.sound.playClick();
          this.closeAllModals();
        }
      });
    });

    // Settings inputs
    const bindRange = (el, key, labelEl) => {
      el.addEventListener('input', () => {
        const val = parseFloat(el.value);
        labelEl.textContent = `${Math.round(val * 100)}%`;
        this.game.updateSettings({ [key]: val });
      });
    };
    bindRange(this.volMaster, 'masterVolume', this.valMaster);
    bindRange(this.volSfx, 'sfxVolume', this.valSfx);
    bindRange(this.volMusic, 'musicVolume', this.valMusic);

    this.chkShake.addEventListener('change', () => {
      this.game.updateSettings({ cameraShake: this.chkShake.checked });
    });
    this.chkMute.addEventListener('change', () => {
      this.game.updateSettings({ muted: this.chkMute.checked });
    });

    this.qualityButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.game.sound.playClick();
        this.game.updateSettings({ quality: btn.dataset.quality });
      });
    });

    this.btnResetScore.addEventListener('click', () => {
      if (!this.resetConfirmArmed) {
        this.resetConfirmArmed = true;
        this.btnResetScore.textContent = 'Confirm Reset?';
        this.btnResetScore.classList.add('is-danger');
        window.setTimeout(() => {
          this.resetConfirmArmed = false;
          this.btnResetScore.textContent = 'Reset Best Score';
          this.btnResetScore.classList.remove('is-danger');
        }, 3200);
        return;
      }
      this.resetConfirmArmed = false;
      this.btnResetScore.textContent = 'Best Score Cleared';
      this.btnResetScore.classList.remove('is-danger');
      this.game.resetHighScore();
      this.menuBestScore.textContent = '0';
      window.setTimeout(() => {
        this.btnResetScore.textContent = 'Reset Best Score';
      }, 1500);
    });

    // Mobile touch controls
    this.game.controls.bindTouchButton(document.getElementById('touch-left'), 'left');
    this.game.controls.bindTouchButton(document.getElementById('touch-right'), 'right');
    this.game.controls.bindTouchButton(document.getElementById('touch-up'), 'up');
    this.game.controls.bindTouchButton(document.getElementById('touch-down'), 'down');
    this.game.controls.bindTouchButton(document.getElementById('touch-nitro'), 'nitro');
  }

  openModal(name) {
    this.game.unlockAudio();
    this.game.sound.playClick();
    this.closeAllModals();
    if (this.modals[name]) {
      this.modals[name].classList.add('is-visible');
    }
  }

  closeAllModals() {
    Object.values(this.modals).forEach((m) => m.classList.remove('is-visible'));
  }

  syncSettingsUI() {
    const s = this.game.settings;
    this.volMaster.value = s.masterVolume;
    this.volSfx.value = s.sfxVolume;
    this.volMusic.value = s.musicVolume;
    this.valMaster.textContent = `${Math.round(s.masterVolume * 100)}%`;
    this.valSfx.textContent = `${Math.round(s.sfxVolume * 100)}%`;
    this.valMusic.textContent = `${Math.round(s.musicVolume * 100)}%`;
    this.chkShake.checked = s.cameraShake;
    this.chkMute.checked = s.muted;

    this.qualityButtons.forEach((btn) => {
      const active = btn.dataset.quality === s.quality;
      btn.classList.toggle('is-active', active);
      btn.textContent = QUALITY_PRESETS[btn.dataset.quality]?.label || btn.dataset.quality;
    });

    this.hudMuteBtn.classList.toggle('is-muted', s.muted);
    this.hudMuteBtn.setAttribute('aria-label', s.muted ? 'Unmute audio' : 'Mute audio');
  }

  syncGarageSelection(themeId) {
    const theme = CAR_THEMES.find((t) => t.id === themeId) || CAR_THEMES[0];
    this.garageGrid.querySelectorAll('.theme-card').forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.themeId === theme.id);
    });

    this.garageCarName.textContent = theme.name;
    this.garageCarName.style.color = theme.accentHex;
    this.garageCarDesc.textContent = theme.description;

    this.statSpeed.style.width = `${theme.stats.speed}%`;
    this.statHandling.style.width = `${theme.stats.handling}%`;
    this.statNitro.style.width = `${theme.stats.nitro}%`;
  }

  updateState(state, snap) {
    this.closeAllModals();

    const show = (key, visible) => {
      this.screens[key].classList.toggle('is-visible', visible);
    };

    show('menu', state === GAME_STATE.MENU);
    show('garage', state === GAME_STATE.GARAGE);
    show('hud', state === GAME_STATE.COUNTDOWN || state === GAME_STATE.PLAYING || state === GAME_STATE.PAUSED);
    show('pause', state === GAME_STATE.PAUSED);
    show('gameover', state === GAME_STATE.GAMEOVER);

    if (state === GAME_STATE.MENU) {
      this.menuBestScore.textContent = snap.highScore.toLocaleString();
      this.menuTotalCoins.textContent = snap.totalCoins.toLocaleString();
      this.nitroVignette.classList.remove('is-active');
    }

    if (state === GAME_STATE.GARAGE) {
      this.syncGarageSelection(snap.theme.id);
      this.nitroVignette.classList.remove('is-active');
    }

    if (state === GAME_STATE.GAMEOVER) {
      this.goScore.textContent = snap.score.toLocaleString();
      this.goBest.textContent = snap.highScore.toLocaleString();
      this.goDistance.textContent = `${snap.distance.toLocaleString()} m`;
      this.goCoins.textContent = snap.coinsRun.toLocaleString();
      this.goLevel.textContent = `${snap.levelName}`;
      this.goNearMiss.textContent = snap.nearMissCount.toLocaleString();
      this.goNewRecord.classList.toggle('is-visible', snap.isNewRecord);
      this.nitroVignette.classList.remove('is-active');
    }

    if (state === GAME_STATE.COUNTDOWN || state === GAME_STATE.PLAYING) {
      this.updateHUD(snap);
    } else {
      this.countdownEl.classList.remove('is-visible');
    }
  }

  updateHUD(snap) {
    this.hudScore.textContent = snap.score.toLocaleString();
    this.hudHighScore.textContent = snap.highScore.toLocaleString();
    this.hudDistance.textContent = `${snap.distance.toLocaleString()} m`;
    this.hudCoins.textContent = snap.coinsRun.toLocaleString();
    this.hudLevel.textContent = `LV ${snap.level}`;
    this.hudLevelName.textContent = snap.levelName;

    // Combo multiplier
    if (snap.combo > 1) {
      this.hudCombo.textContent = `×${snap.combo} COMBO`;
      this.hudCombo.classList.add('is-visible');
    } else {
      this.hudCombo.classList.remove('is-visible');
    }

    // Speedometer arc (0..420 km/h mapped to SVG dashoffset 220..0)
    this.hudSpeed.textContent = String(snap.speedKmh);
    const speedRatio = Math.max(0, Math.min(1, snap.speedKmh / 410));
    const dashLen = 220;
    this.hudSpeedArc.style.strokeDashoffset = String(dashLen * (1 - speedRatio));

    // Nitro meter
    const nitroPct = Math.round(snap.nitro);
    this.hudNitroFill.style.width = `${nitroPct}%`;
    this.hudNitroPct.textContent = `${nitroPct}%`;
    this.hudNitroBox.classList.toggle('is-boosting', snap.isNitro);
    this.nitroVignette.classList.toggle('is-active', snap.isNitro && snap.state === GAME_STATE.PLAYING);

    // Active power-up pills
    this.hudShieldPill.classList.toggle('is-active', snap.hasShield);
    const magActive = snap.magnetTimer > 0;
    this.hudMagnetPill.classList.toggle('is-active', magActive);
    if (magActive) {
      const pct = Math.max(0, Math.min(100, (snap.magnetTimer / snap.magnetMax) * 100));
      this.hudMagnetBar.style.width = `${pct}%`;
    }

    // Countdown overlay
    if (snap.state === GAME_STATE.COUNTDOWN && snap.countdownValue > 0) {
      this.countdownEl.textContent = String(snap.countdownValue);
      this.countdownEl.classList.add('is-visible');
    } else {
      this.countdownEl.classList.remove('is-visible');
    }
  }

  showToast(text, tone = 'cyan') {
    this.toastEl.textContent = text;
    this.toastEl.dataset.tone = tone;
    this.toastEl.classList.remove('is-visible');
    // Force reflow so rapid toasts animate cleanly
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('is-visible');

    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
    }, 1150);
  }
}
