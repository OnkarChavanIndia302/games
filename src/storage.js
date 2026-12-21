import { DEFAULT_SETTINGS, STORAGE_KEYS, CAR_THEMES } from './config.js';

function safeGet(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : raw;
  } catch {
    return fallback;
  }
}

function safeSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function loadHighScore() {
  const val = parseInt(safeGet(STORAGE_KEYS.highScore, '0'), 10);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

export function saveHighScore(score) {
  const clean = Math.max(0, Math.floor(score));
  safeSet(STORAGE_KEYS.highScore, String(clean));
  return clean;
}

export function loadTotalCoins() {
  const val = parseInt(safeGet(STORAGE_KEYS.totalCoins, '0'), 10);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

export function saveTotalCoins(coins) {
  const clean = Math.max(0, Math.floor(coins));
  safeSet(STORAGE_KEYS.totalCoins, String(clean));
  return clean;
}

export function loadSelectedThemeId() {
  const id = safeGet(STORAGE_KEYS.theme, CAR_THEMES[0].id);
  return CAR_THEMES.some((t) => t.id === id) ? id : CAR_THEMES[0].id;
}

export function saveSelectedThemeId(id) {
  safeSet(STORAGE_KEYS.theme, id);
}

export function loadSettings() {
  try {
    const raw = safeGet(STORAGE_KEYS.settings, null);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      masterVolume: typeof parsed.masterVolume === 'number' ? clamp01(parsed.masterVolume) : DEFAULT_SETTINGS.masterVolume,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? clamp01(parsed.sfxVolume) : DEFAULT_SETTINGS.sfxVolume,
      musicVolume: typeof parsed.musicVolume === 'number' ? clamp01(parsed.musicVolume) : DEFAULT_SETTINGS.musicVolume,
      muted: Boolean(parsed.muted),
      quality: ['high', 'medium', 'low'].includes(parsed.quality) ? parsed.quality : DEFAULT_SETTINGS.quality,
      cameraShake: typeof parsed.cameraShake === 'boolean' ? parsed.cameraShake : DEFAULT_SETTINGS.cameraShake,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  safeSet(STORAGE_KEYS.settings, JSON.stringify(settings));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}
