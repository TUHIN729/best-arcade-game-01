// Emberlight — tuning constants and the wave table.
// One place holds every number the world and the renderer agree on, so a
// balance change never needs a hunt through the game logic.
export const FIELD = { width: 960, height: 540 };

// The shore is the line the gloom must never reach. The lighthouse lamp
// sits just above it; the beam fans out from there.
export const SHORE_Y = 470;
export const LAMP = { x: 480, y: 428 };

// Beam: half-angle of the light cone, how far the flash reaches, and the
// cooldown between flashes (seconds).
export const BEAM = {
  halfAngle: 0.30,
  range: 430,
  cooldown: 0.45,
  // The beam may only point skyward, never down at the cliff.
  minAngle: -Math.PI + 0.18,
  maxAngle: -0.18,
};

// Player state.
export const FLAMES_START = 3;
export const FLAMES_MAX = 3;

// Scoring.
export const POINTS = {
  wisp: 10,
  swift: 20,
  bulwark: 30,
  firefly: 50,
  closeCallY: 380,
  closeCallTimes: 2,
  chainThreeTimes: 2,
  chainFiveTimes: 3,
};

// A firefly that is flashed rekindles a lost flame every fourth one.
export const FIREFLY_FLAME_EVERY = 4;

// Waves: how many gloom wisps arrive, how fast they fall, and which kinds
// may appear. Patterns are chosen per wave by the world.
export const WAVES = [
  { count: 6, interval: 1.15, speed: 30, swift: 0.0, bulwark: 0.0 },
  { count: 8, interval: 1.0, speed: 34, swift: 0.15, bulwark: 0.0 },
  { count: 10, interval: 0.9, speed: 38, swift: 0.2, bulwark: 0.12 },
  { count: 12, interval: 0.82, speed: 42, swift: 0.25, bulwark: 0.18 },
  { count: 14, interval: 0.75, speed: 46, swift: 0.3, bulwark: 0.22 },
  { count: 16, interval: 0.68, speed: 50, swift: 0.35, bulwark: 0.26 },
  { count: 18, interval: 0.62, speed: 54, swift: 0.4, bulwark: 0.3 },
  { count: 20, interval: 0.56, speed: 58, swift: 0.45, bulwark: 0.32 },
];

// After the table runs out, waves keep coming: each one a little faster
// and a little denser than the last.
export function waveSpec(wave) {
  const last = WAVES[WAVES.length - 1];
  if (wave <= WAVES.length) return WAVES[wave - 1];
  const extra = wave - WAVES.length;
  return {
    count: last.count + 2 * extra,
    interval: Math.max(0.4, last.interval - 0.04 * extra),
    speed: last.speed + 3 * extra,
    swift: Math.min(0.55, last.swift + 0.02 * extra),
    bulwark: Math.min(0.4, last.bulwark + 0.02 * extra),
  };
}

// Fixed simulation step, seconds.
export const STEP = 1 / 60;

// Best-score key for this visit's browser storage.
export const BEST_KEY = 'emberlight-best-score';
