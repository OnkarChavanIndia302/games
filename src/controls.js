// Unified keyboard & mobile touch input handler

export class Controls {
  constructor({ onPause, onRestart, onUserInteract } = {}) {
    this.onPause = onPause || (() => {});
    this.onRestart = onRestart || (() => {});
    this.onUserInteract = onUserInteract || (() => {});

    this.keys = {
      left: false,
      right: false,
      up: false,
      down: false,
      nitro: false,
    };

    this.touch = {
      left: false,
      right: false,
      up: false,
      down: false,
      nitro: false,
    };

    this.preventedKeys = new Set([
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
      ' ',
    ]);

    this._boundKeyDown = (e) => this.handleKeyDown(e);
    this._boundKeyUp = (e) => this.handleKeyUp(e);
    this._boundBlur = () => this.resetAll();

    window.addEventListener('keydown', this._boundKeyDown, { passive: false });
    window.addEventListener('keyup', this._boundKeyUp);
    window.addEventListener('blur', this._boundBlur);
  }

  handleKeyDown(e) {
    this.onUserInteract();

    const code = e.code;
    const key = e.key ? e.key.toLowerCase() : '';

    if (this.preventedKeys.has(code) || this.preventedKeys.has(key)) {
      e.preventDefault();
    }

    if (code === 'ArrowLeft' || key === 'a') this.keys.left = true;
    else if (code === 'ArrowRight' || key === 'd') this.keys.right = true;
    else if (code === 'ArrowUp' || key === 'w') this.keys.up = true;
    else if (code === 'ArrowDown' || key === 's') this.keys.down = true;
    else if (code === 'Space' || key === ' ') this.keys.nitro = true;
    else if ((key === 'p' || code === 'Escape') && !e.repeat) {
      this.onPause();
    } else if (key === 'r' && !e.repeat) {
      this.onRestart();
    }
  }

  handleKeyUp(e) {
    const code = e.code;
    const key = e.key ? e.key.toLowerCase() : '';

    if (code === 'ArrowLeft' || key === 'a') this.keys.left = false;
    else if (code === 'ArrowRight' || key === 'd') this.keys.right = false;
    else if (code === 'ArrowUp' || key === 'w') this.keys.up = false;
    else if (code === 'ArrowDown' || key === 's') this.keys.down = false;
    else if (code === 'Space' || key === ' ') this.keys.nitro = false;
  }

  bindTouchButton(element, action) {
    if (!element) return;

    const press = (e) => {
      e.preventDefault();
      this.onUserInteract();
      this.touch[action] = true;
      element.classList.add('is-active');
    };

    const release = (e) => {
      e.preventDefault();
      this.touch[action] = false;
      element.classList.remove('is-active');
    };

    element.addEventListener('pointerdown', press);
    element.addEventListener('pointerup', release);
    element.addEventListener('pointerleave', release);
    element.addEventListener('pointercancel', release);
    element.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get state() {
    return {
      left: this.keys.left || this.touch.left,
      right: this.keys.right || this.touch.right,
      up: this.keys.up || this.touch.up,
      down: this.keys.down || this.touch.down,
      nitro: this.keys.nitro || this.touch.nitro,
    };
  }

  resetAll() {
    Object.keys(this.keys).forEach((k) => (this.keys[k] = false));
    Object.keys(this.touch).forEach((k) => (this.touch[k] = false));
    document.querySelectorAll('.touch-btn.is-active').forEach((el) => el.classList.remove('is-active'));
  }

  dispose() {
    window.removeEventListener('keydown', this._boundKeyDown);
    window.removeEventListener('keyup', this._boundKeyUp);
    window.removeEventListener('blur', this._boundBlur);
  }
}
