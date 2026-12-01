// Emberlight — the screenshot scenes behind ?shot=start|play|combo|end.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (aim the beam at the
// lowest wisp, flash when the cone holds one), so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { BEAM, LAMP, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const COMBO_SECONDS = 16;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** The angle from the lamp to a point, clamped to the beam's skyward arc. */
function aimAt(x, y) {
  const angle = Math.atan2(y - LAMP.y, x - LAMP.x);
  return Math.max(BEAM.minAngle, Math.min(BEAM.maxAngle, angle));
}

/** Of the live wisps, the one nearest the shore — the threat that matters. */
function lowestWisp(state) {
  let lowest = null;
  for (const wisp of state.wisps) {
    if (!lowest || wisp.y > lowest.y) lowest = wisp;
  }
  return lowest;
}

/** Would a flash now, at `angle`, catch this wisp inside the cone? */
function inCone(wisp, angle) {
  const dx = wisp.x - LAMP.x;
  const dy = wisp.y - LAMP.y;
  if (Math.hypot(dx, dy) > BEAM.range) return false;
  let diff = Math.atan2(dy, dx) - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) < BEAM.halfAngle;
}

/**
 * One autopilot tick: returns the controls for this step. `skill` is how
 * far ahead the pilot plans: a good pilot flashes the moment a wisp is in
 * the cone; a poor one hesitates and lets the gloom through.
 */
function autopilot(state, skill) {
  const target = lowestWisp(state);
  const aimAngle = target ? aimAt(target.x, target.y) : -Math.PI / 2;
  let flash = false;
  if (state.cooldown <= 0 && target) {
    const inBeam = state.wisps.filter((wisp) => inCone(wisp, state.beamAngle)).length;
    // Good pilots flash on one wisp; poor ones wait for a crowd that
    // never comes, and lose flames while they wait.
    flash = skill === 'good' ? inBeam >= 1 : inBeam >= 3;
  }
  return { turn: 0, aimAngle, flash };
}

/** Run the world forward with the pilot until `over` or the step budget. */
function playForward(world, seconds, skill) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world.state, skill), false);
    if (events.over) return true;
  }
  return world.state.lives === 0;
}

/**
 * Set `world` to the named scene (start, play, combo or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'combo' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { turn: 0, aimAngle: null, flash: false }, true);
    // A posed beam angle makes the title frame read at a glance.
    world.state.beamAngle = -Math.PI / 2 - 0.5;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'combo') {
    // Play well until a flash dissolves three or more at once, then freeze
    // on that frame: the chain callout and the score popups are showing.
    for (let i = 0; i < COMBO_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, autopilot(world.state, 'good'), false);
      if (events.over) break;
      if (world.state.lastFlash && world.state.lastFlash.dissolved >= 3) {
        return { screen: SCREEN_PLAY, best: world.state.score };
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'play') {
    playForward(world, PLAY_SECONDS, 'good');
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // End: a poor pilot plays until the last flame goes out.
  const over = playForward(world, END_LIMIT_SECONDS, 'poor');
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
