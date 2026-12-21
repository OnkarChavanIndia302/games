export const PALETTE = {
  midnight: 0x050816,
  deepNavy: 0x0b1026,
  cyan: 0x00e5ff,
  purple: 0x8b5cf6,
  pink: 0xff2e93,
  blue: 0x2563eb,
  gold: 0xffd166,
  white: 0xf8fafc,
  danger: 0xff3b5c,
};

export const PALETTE_HEX = {
  midnight: '#050816',
  deepNavy: '#0B1026',
  cyan: '#00E5FF',
  purple: '#8B5CF6',
  pink: '#FF2E93',
  blue: '#2563EB',
  gold: '#FFD166',
  white: '#F8FAFC',
};

export const ROAD = {
  laneCount: 4,
  laneWidth: 3.6,
  width: 14.4, // 4 * 3.6
  shoulderWidth: 1.6,
  totalWidth: 17.6,
  length: 340,
  spawnZ: -250,
  despawnZ: 28,
  playerZ: 0,
  minX: -6.15,
  maxX: 6.15,
};

export const LANE_X = [-5.4, -1.8, 1.8, 5.4];

export const PLAYER_PHYSICS = {
  baseSpeed: 54,        // world units/sec (~162 km/h)
  minSpeed: 28,         // braking speed
  maxCruiseSpeed: 84,   // holding accelerate
  nitroBonusSpeed: 42,  // extra speed during nitro
  accelRate: 36,
  brakeRate: 58,
  coastDecel: 18,
  steerSpeed: 19,
  steerResponse: 13,
  nitroMax: 100,
  nitroDrainRate: 34,   // per second
  nitroRegenRate: 7.5,  // passive regen per second
  nitroPickupGain: 45,
  nearMissNitroGain: 12,
  magnetDuration: 8.5,
  magnetRadius: 14,
  invulnDuration: 1.85,
  speedToKmh: 3.2,
  width: 1.95,
  length: 4.45,
};

export const CAR_THEMES = [
  {
    id: 'cyan',
    name: 'VAPOR-X',
    label: 'Electric Cyan',
    accent: 0x00e5ff,
    accentHex: '#00E5FF',
    secondary: 0x2563eb,
    secondaryHex: '#2563EB',
    body: 0x0a1628,
    bodyRoughness: 0.22,
    bodyMetalness: 0.88,
    underglow: 0x00e5ff,
    flame: 0x00e5ff,
    stats: { speed: 92, handling: 94, nitro: 88 },
    description: 'Razor-sharp interceptor tuned for electric precision.',
  },
  {
    id: 'purple',
    name: 'PHANTOM-9',
    label: 'Neon Purple',
    accent: 0x8b5cf6,
    accentHex: '#8B5CF6',
    secondary: 0x00e5ff,
    secondaryHex: '#00E5FF',
    body: 0x160a2b,
    bodyRoughness: 0.2,
    bodyMetalness: 0.9,
    underglow: 0x8b5cf6,
    flame: 0xa855f7,
    stats: { speed: 95, handling: 89, nitro: 96 },
    description: 'Stealth hyper-coupe surging with overclocked plasma drive.',
  },
  {
    id: 'pink',
    name: 'VALKYRIE',
    label: 'Hot Pink',
    accent: 0xff2e93,
    accentHex: '#FF2E93',
    secondary: 0xffd166,
    secondaryHex: '#FFD166',
    body: 0x24091b,
    bodyRoughness: 0.2,
    bodyMetalness: 0.88,
    underglow: 0xff2e93,
    flame: 0xff2e93,
    stats: { speed: 96, handling: 92, nitro: 90 },
    description: 'High-voltage street outlaw built to shatter records.',
  },
  {
    id: 'gold',
    name: 'APEX-GOLD',
    label: 'Solar Gold',
    accent: 0xffd166,
    accentHex: '#FFD166',
    secondary: 0xff2e93,
    secondaryHex: '#FF2E93',
    body: 0x1d1609,
    bodyRoughness: 0.18,
    bodyMetalness: 0.92,
    underglow: 0xffd166,
    flame: 0xffaa33,
    stats: { speed: 98, handling: 90, nitro: 93 },
    description: 'Limited CODEVERSE prototype with golden thermal fins.',
  },
];

export const DIFFICULTY_LEVELS = [
  { level: 1, name: 'SECTOR 01', minDist: 0,    speedBonus: 0,  spawnInterval: 1.28, obstacleChance: 0.22, minClearLanes: 2, scoreMult: 1.0 },
  { level: 2, name: 'SECTOR 02', minDist: 450,  speedBonus: 9,  spawnInterval: 1.05, obstacleChance: 0.28, minClearLanes: 2, scoreMult: 1.25 },
  { level: 3, name: 'SECTOR 03', minDist: 1050, speedBonus: 18, spawnInterval: 0.86, obstacleChance: 0.34, minClearLanes: 1, scoreMult: 1.5 },
  { level: 4, name: 'SECTOR 04', minDist: 1850, speedBonus: 27, spawnInterval: 0.72, obstacleChance: 0.38, minClearLanes: 1, scoreMult: 2.0 },
  { level: 5, name: 'SECTOR 05', minDist: 2800, speedBonus: 36, spawnInterval: 0.62, obstacleChance: 0.42, minClearLanes: 1, scoreMult: 2.5 },
  { level: 6, name: 'OVERDRIVE', minDist: 4000, speedBonus: 46, spawnInterval: 0.54, obstacleChance: 0.45, minClearLanes: 1, scoreMult: 3.0 },
];

export const POWERUP_TYPES = {
  COIN: 'coin',
  NITRO: 'nitro',
  SHIELD: 'shield',
  MAGNET: 'magnet',
};

export const QUALITY_PRESETS = {
  high: {
    label: 'High',
    pixelRatio: 2,
    bloom: true,
    bloomStrength: 0.68,
    rainCount: 220,
    particleScale: 1,
    fogDensity: 0.0068,
  },
  medium: {
    label: 'Medium',
    pixelRatio: 1.5,
    bloom: true,
    bloomStrength: 0.48,
    rainCount: 110,
    particleScale: 0.75,
    fogDensity: 0.0074,
  },
  low: {
    label: 'Low',
    pixelRatio: 1,
    bloom: false,
    bloomStrength: 0,
    rainCount: 0,
    particleScale: 0.5,
    fogDensity: 0.0082,
  },
};

export const STORAGE_KEYS = {
  highScore: 'codeverse_neonrush_highscore_v1',
  totalCoins: 'codeverse_neonrush_coins_v1',
  settings: 'codeverse_neonrush_settings_v1',
  theme: 'codeverse_neonrush_theme_v1',
};

export const DEFAULT_SETTINGS = {
  masterVolume: 0.75,
  sfxVolume: 0.85,
  musicVolume: 0.55,
  muted: false,
  quality: 'high',
  cameraShake: true,
};
