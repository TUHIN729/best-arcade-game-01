// Emberlight — the world: the lighthouse beam, the gloom wisps drifting
// down to the shore, the golden fireflies, the waves, and the scoring.
// It knows nothing about the canvas or the speakers: step() returns the
// events of the tick and main.js turns them into sound and announcements.
import {
  BEAM, FIELD, FIREFLY_FLAME_EVERY, FLAMES_MAX, FLAMES_START,
  LAMP, POINTS, SHORE_Y, waveSpec,
} from './config.js';

export const EVENT_BREACH = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_DISSOLVE = 8;
export const EVENT_FIREFLY = 16;
export const EVENT_FLAME = 32;

export const KIND_WISP = 'wisp';
export const KIND_SWIFT = 'swift';
export const KIND_BULWARK = 'bulwark';

const BANNER_SECONDS = 2.2;
const CLEAR_SECONDS = 1.8;
const TURN_SPEED = 2.8;
const AIM_SPEED = 14;

function angleDelta(from, to) {
  let delta = to - from;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

export function createWorld(random) {
  const state = {
    score: 0,
    lives: FLAMES_START,
    wave: 1,
    phase: 'banner',
    phaseTime: 0,
    beamAngle: -Math.PI / 2,
    cooldown: 0,
    pulse: null,
    wisps: [],
    fireflies: [],
    popups: [],
    spawnLeft: 0,
    spawnTimer: 0,
    fireflyTimer: 5,
    firefliesFlashed: 0,
    chain: 0,
    time: 0,
    shoreFlash: 0,
    lastFlash: null,
  };

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, color, age: 0 });
  }

  function spawnWisp(pattern, slot) {
    const spec = waveSpec(state.wave);
    const roll = random.next();
    const kind = roll < spec.bulwark ? KIND_BULWARK : roll < spec.bulwark + spec.swift ? KIND_SWIFT : KIND_WISP;
    let x = random.range(50, FIELD.width - 50);
    let y = -24;
    if (pattern === 'column') {
      x = random.range(90, FIELD.width - 90);
      y = -24 - slot * 46;
    } else if (pattern === 'arc') {
      x = 120 + slot * 180;
      y = -24 - Math.sin((slot / 4) * Math.PI) * 40;
    }
    const speed = spec.speed * (kind === KIND_SWIFT ? 1.45 : kind === KIND_BULWARK ? 0.7 : 1) * random.range(0.9, 1.1);
    state.wisps.push({
      kind,
      x,
      y,
      speed,
      age: 0,
      swayPhase: random.range(0, Math.PI * 2),
      swayAmp: kind === KIND_SWIFT ? 46 : 18,
      swayFreq: kind === KIND_SWIFT ? 2.6 : 1.1,
      hp: kind === KIND_BULWARK ? 2 : 1,
    });
  }

  function startWave() {
    const spec = waveSpec(state.wave);
    state.spawnLeft = spec.count;
    state.spawnTimer = 0.4;
    state.pattern = random.pick(['stream', 'stream', 'column', 'arc']);
    state.patternSlot = 0;
    state.phase = 'play';
    state.phaseTime = 0;
  }

  function fireFlash() {
    state.cooldown = BEAM.cooldown;
    state.pulse = { age: 0, maxAge: 0.28 };
    const dissolved = [];
    let points = 0;
    let cracked = 0;
    for (const wisp of state.wisps) {
      const dx = wisp.x - LAMP.x;
      const dy = wisp.y - LAMP.y;
      const dist = Math.hypot(dx, dy);
      if (dist > BEAM.range) continue;
      const diff = Math.abs(angleDelta(Math.atan2(dy, dx), state.beamAngle));
      if (diff > BEAM.halfAngle) continue;
      if (wisp.hp > 1) {
        wisp.hp -= 1;
        cracked += 1;
        popup(wisp.x, wisp.y - 14, 'CRACKED', '#ffb347');
        continue;
      }
      dissolved.push(wisp);
      let value = POINTS[wisp.kind];
      if (wisp.y > POINTS.closeCallY) value *= POINTS.closeCallTimes;
      points += value;
    }
    let fireflyPoints = 0;
    let rekindled = false;
    for (const fly of state.fireflies) {
      const dx = fly.x - LAMP.x;
      const dy = fly.y - LAMP.y;
      if (Math.hypot(dx, dy) > BEAM.range) continue;
      if (Math.abs(angleDelta(Math.atan2(dy, dx), state.beamAngle)) > BEAM.halfAngle) continue;
      fly.flashed = true;
      fireflyPoints += POINTS.firefly;
      state.firefliesFlashed += 1;
      popup(fly.x, fly.y - 16, `+${POINTS.firefly}`, '#ffd94d');
      if (state.firefliesFlashed % FIREFLY_FLAME_EVERY === 0 && state.lives < FLAMES_MAX) {
        state.lives += 1;
        rekindled = true;
        popup(LAMP.x, LAMP.y - 90, 'FLAME REKINDLED', '#ffd94d');
      }
    }
    state.fireflies = state.fireflies.filter((fly) => !fly.flashed);
    state.wisps = state.wisps.filter((wisp) => !dissolved.includes(wisp));
    let chain = 1;
    if (dissolved.length >= 5) chain = POINTS.chainFiveTimes;
    else if (dissolved.length >= 3) chain = POINTS.chainThreeTimes;
    state.chain = dissolved.length >= 3 ? chain : 0;
    if (chain > 1) {
      popup(LAMP.x, LAMP.y - 130, `CHAIN x${chain}!`, '#ff7ad9');
      points *= chain;
    }
    for (const wisp of dissolved) {
      popup(wisp.x, wisp.y - 14, `+${POINTS[wisp.kind] * (wisp.y > POINTS.closeCallY ? POINTS.closeCallTimes : 1) * chain}`, '#9ff5ff');
    }
    state.score += points + fireflyPoints;
    state.lastFlash = { dissolved: dissolved.length, cracked, fireflies: state.firefliesFlashed, points: points + fireflyPoints, chain };
    return { dissolved: dissolved.length, cracked, fireflies: fireflyPoints > 0, rekindled };
  }

  function stepWisps(dt, events) {
    for (const wisp of state.wisps) {
      wisp.age += dt;
      wisp.y += wisp.speed * dt;
      wisp.x += Math.cos(wisp.age * wisp.swayFreq + wisp.swayPhase) * wisp.swayAmp * dt;
      if (wisp.x < 24) wisp.x = 24;
      if (wisp.x > FIELD.width - 24) wisp.x = FIELD.width - 24;
      if (wisp.y >= SHORE_Y) {
        wisp.breached = true;
        state.lives -= 1;
        state.shoreFlash = 0.5;
        popup(wisp.x, SHORE_Y - 24, 'BREACH!', '#ff5d5d');
        events.breach = true;
        if (state.lives <= 0) {
          state.lives = 0;
          events.over = true;
        }
      }
    }
    state.wisps = state.wisps.filter((wisp) => !wisp.breached);
  }

  function stepFireflies(dt) {
    state.fireflyTimer -= dt;
    if (state.fireflyTimer <= 0 && state.fireflies.length < 2) {
      const fromLeft = random.next() < 0.5;
      state.fireflies.push({
        x: fromLeft ? -20 : FIELD.width + 20,
        y: random.range(120, 360),
        vx: (fromLeft ? 1 : -1) * random.range(60, 95),
        phase: random.range(0, Math.PI * 2),
      });
      state.fireflyTimer = random.range(6, 9);
    }
    for (const fly of state.fireflies) {
      fly.x += fly.vx * dt;
      fly.phase += dt * 3;
    }
    state.fireflies = state.fireflies.filter((fly) => fly.x > -40 && fly.x < FIELD.width + 40);
  }

  return {
    state,
    reset() {
      state.score = 0;
      state.lives = FLAMES_START;
      state.wave = 1;
      state.phase = 'banner';
      state.phaseTime = 0;
      state.beamAngle = -Math.PI / 2;
      state.cooldown = 0;
      state.pulse = null;
      state.wisps = [];
      state.fireflies = [];
      state.popups = [];
      state.spawnLeft = 0;
      state.spawnTimer = 0;
      state.fireflyTimer = 5;
      state.firefliesFlashed = 0;
      state.chain = 0;
      state.time = 0;
      state.shoreFlash = 0;
      state.lastFlash = null;
    },

    /**
     * Advance the world one fixed step. `controls` carries the beam turn
     * (-1, 0, 1), an optional mouse aim angle, and whether a flash was
     * asked for. `attract` runs the title-screen drift: wisps float down
     * and fade at the shore, costing no lives. Returns the tick's events.
     */
    step(dt, controls, attract) {
      const events = { breach: false, over: false, waveClear: false, flash: null };
      state.time += dt;
      state.cooldown = Math.max(0, state.cooldown - dt);
      state.shoreFlash = Math.max(0, state.shoreFlash - dt);
      if (state.pulse) {
        state.pulse.age += dt;
        if (state.pulse.age >= state.pulse.maxAge) state.pulse = null;
      }
      for (const pop of state.popups) pop.age += dt;
      state.popups = state.popups.filter((pop) => pop.age < 1.1);

      // A held turn key steers the beam even when the mouse is over the
      // game; otherwise the beam eases toward the mouse aim.
      if (controls.turn) {
        state.beamAngle = Math.max(BEAM.minAngle, Math.min(BEAM.maxAngle, state.beamAngle + controls.turn * TURN_SPEED * dt));
      } else if (controls.aimAngle !== null && controls.aimAngle !== undefined) {
        const target = Math.max(BEAM.minAngle, Math.min(BEAM.maxAngle, controls.aimAngle));
        state.beamAngle += angleDelta(state.beamAngle, target) * Math.min(1, AIM_SPEED * dt);
      }

      if (attract) {
        if (state.wisps.length < 7 && random.next() < dt * 0.9) {
          state.wisps.push({
            kind: KIND_WISP, x: random.range(60, FIELD.width - 60), y: -24,
            speed: random.range(18, 30), age: 0,
            swayPhase: random.range(0, Math.PI * 2), swayAmp: 22, swayFreq: 1,
            hp: 1,
          });
        }
        for (const wisp of state.wisps) {
          wisp.age += dt;
          wisp.y += wisp.speed * dt;
          wisp.x += Math.cos(wisp.age * wisp.swayFreq + wisp.swayPhase) * wisp.swayAmp * dt;
          if (wisp.y >= SHORE_Y - 6) wisp.breached = true;
        }
        state.wisps = state.wisps.filter((wisp) => !wisp.breached);
        return events;
      }

      // A flash answers the same step it is asked for, in every phase: the
      // beam is live from the moment a wave's banner shows, so a flash
      // pressed there must not be swallowed.
      if (controls.flash && state.cooldown <= 0) {
        const result = fireFlash();
        events.flash = result;
      }

      if (state.phase === 'banner') {
        state.phaseTime += dt;
        if (state.phaseTime >= BANNER_SECONDS) startWave();
        return events;
      }
      if (state.phase === 'clear') {
        state.phaseTime += dt;
        if (state.phaseTime >= CLEAR_SECONDS) {
          state.wave += 1;
          state.phase = 'banner';
          state.phaseTime = 0;
        }
        return events;
      }

      // Play phase: spawn the wave, drift the fireflies, move the gloom.
      const spec = waveSpec(state.wave);
      if (state.spawnLeft > 0) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnWisp(state.pattern, state.patternSlot);
          state.patternSlot += 1;
          state.spawnLeft -= 1;
          state.spawnTimer = spec.interval;
        }
      }
      stepFireflies(dt);
      stepWisps(dt, events);
      if (!events.over && state.spawnLeft === 0 && state.wisps.length === 0) {
        const bonus = 20 * state.wave;
        state.score += bonus;
        popup(LAMP.x, LAMP.y - 160, `WAVE ${state.wave} CLEAR  +${bonus}`, '#8dff9e');
        state.phase = 'clear';
        state.phaseTime = 0;
        events.waveClear = true;
      }
      return events;
    },
  };
}
