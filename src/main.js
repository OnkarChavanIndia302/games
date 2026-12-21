import { NeonRushGame } from './game.js';
import { GameUI } from './ui.js';

function bootstrap() {
  const container = document.getElementById('game-container');
  if (!container) return;

  let ui = null;

  const game = new NeonRushGame(container, {
    onStateChange: (state, snap) => ui?.updateState(state, snap),
    onHudUpdate: (snap) => ui?.updateHUD(snap),
    onThemeChange: (theme) => ui?.syncGarageSelection(theme.id),
    onSettingsChange: () => ui?.syncSettingsUI(),
    onToast: (text, tone) => ui?.showToast(text, tone),
  });

  ui = new GameUI(game);

  // Clean up on page unload
  window.addEventListener('beforeunload', () => {
    game.dispose();
  });

  // Expose minimal handle for debugging in console if desired
  window.__NEON_RUSH__ = game;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
