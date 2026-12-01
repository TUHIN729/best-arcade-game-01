// Emberlight — the renderer: one canvas, one logical field of 960 by 540
// scaled to the window. It paints the sky, the lighthouse and its beam,
// the wisps and fireflies, the HUD (score top-centre, flames top-left,
// wave top-right) and the four screens.
import { BEAM, FIELD, LAMP, SHORE_Y } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = "'Trebuchet MS', Verdana, sans-serif";

// Fixed stars, so every run paints the same sky.
const STARS = [];
{
  let seed = 1234567;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 90; i += 1) {
    STARS.push({ x: next() * FIELD.width, y: next() * 300, r: 0.6 + next() * 1.4, tw: next() * Math.PI * 2 });
  }
}

function flamePath(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.bezierCurveTo(x + size * 0.7, y - size * 0.3, x + size * 0.55, y + size * 0.55, x, y + size * 0.7);
  ctx.bezierCurveTo(x - size * 0.55, y + size * 0.55, x - size * 0.7, y - size * 0.3, x, y - size);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    return { scale, ox, oy };
  }

  function drawSky(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, SHORE_Y);
    sky.addColorStop(0, '#070b24');
    sky.addColorStop(0.55, '#0e2350');
    sky.addColorStop(1, '#155e6b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, SHORE_Y);
    // Moon, upper-left where it never sits behind the wave counter.
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(170, 88, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2d3a8';
    ctx.beginPath();
    ctx.arc(160, 80, 7, 0, Math.PI * 2);
    ctx.arc(180, 98, 5, 0, Math.PI * 2);
    ctx.fill();
    // Stars, gently twinkling.
    for (const star of STARS) {
      const alpha = 0.45 + 0.4 * Math.sin(time * 1.4 + star.tw);
      ctx.globalAlpha = Math.max(0.1, alpha);
      ctx.fillStyle = '#cfe4ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Far sea: a pale band on the horizon.
    ctx.fillStyle = '#1b7f8e';
    ctx.fillRect(0, 396, FIELD.width, 6);
    ctx.fillStyle = 'rgba(120, 220, 235, 0.25)';
    ctx.fillRect(0, 402, FIELD.width, 3);
  }

  function drawCliff() {
    ctx.fillStyle = '#1d2733';
    ctx.beginPath();
    ctx.moveTo(0, SHORE_Y);
    ctx.lineTo(0, FIELD.height);
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.lineTo(FIELD.width, SHORE_Y);
    ctx.lineTo(640, SHORE_Y + 8);
    ctx.lineTo(560, SHORE_Y + 2);
    ctx.lineTo(400, SHORE_Y + 8);
    ctx.lineTo(320, SHORE_Y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2c3d4d';
    ctx.beginPath();
    ctx.moveTo(0, SHORE_Y + 26);
    ctx.lineTo(180, SHORE_Y + 18);
    ctx.lineTo(360, SHORE_Y + 28);
    ctx.lineTo(560, SHORE_Y + 16);
    ctx.lineTo(760, SHORE_Y + 26);
    ctx.lineTo(FIELD.width, SHORE_Y + 18);
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.closePath();
    ctx.fill();
    // Tufts of glowing shore-grass.
    ctx.strokeStyle = '#3fae8a';
    ctx.lineWidth = 2;
    for (const gx of [70, 210, 700, 880]) {
      ctx.beginPath();
      ctx.moveTo(gx, SHORE_Y + 10);
      ctx.lineTo(gx - 5, SHORE_Y - 4);
      ctx.moveTo(gx + 6, SHORE_Y + 10);
      ctx.lineTo(gx + 10, SHORE_Y - 6);
      ctx.stroke();
    }
  }

  function drawLighthouse(time) {
    const x = LAMP.x;
    // Tower: white with ember-red bands, slightly tapered.
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.moveTo(x - 34, FIELD.height);
    ctx.lineTo(x - 22, LAMP.y + 16);
    ctx.lineTo(x + 22, LAMP.y + 16);
    ctx.lineTo(x + 34, FIELD.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.fillRect(x - 29, 500, 58, 14);
    ctx.fillRect(x - 25, 472, 50, 12);
    // Gallery and lamp room.
    ctx.fillStyle = '#232c3a';
    ctx.fillRect(x - 26, LAMP.y + 4, 52, 12);
    const glow = 0.75 + 0.25 * Math.sin(time * 2.2);
    ctx.fillStyle = `rgba(255, 214, 110, ${glow})`;
    ctx.fillRect(x - 18, LAMP.y - 16, 36, 20);
    ctx.fillStyle = '#232c3a';
    ctx.fillRect(x - 22, LAMP.y - 22, 44, 6);
    ctx.beginPath();
    ctx.moveTo(x - 22, LAMP.y - 22);
    ctx.lineTo(x, LAMP.y - 34);
    ctx.lineTo(x + 22, LAMP.y - 22);
    ctx.closePath();
    ctx.fill();
  }

  function drawBeam(state) {
    const angle = state.beamAngle;
    const grad = ctx.createRadialGradient(LAMP.x, LAMP.y, 10, LAMP.x, LAMP.y, BEAM.range);
    grad.addColorStop(0, 'rgba(255, 226, 140, 0.55)');
    grad.addColorStop(1, 'rgba(255, 226, 140, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(LAMP.x, LAMP.y);
    ctx.arc(LAMP.x, LAMP.y, BEAM.range, angle - BEAM.halfAngle, angle + BEAM.halfAngle);
    ctx.closePath();
    ctx.fill();
    // The travelling flash pulse, when one is out.
    if (state.pulse) {
      const progress = state.pulse.age / state.pulse.maxAge;
      const radius = 30 + progress * (BEAM.range - 30);
      ctx.strokeStyle = `rgba(255, 250, 210, ${1 - progress})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(LAMP.x, LAMP.y, radius, angle - BEAM.halfAngle, angle + BEAM.halfAngle);
      ctx.stroke();
    }
    // Lamp glow.
    const glow = ctx.createRadialGradient(LAMP.x, LAMP.y, 2, LAMP.x, LAMP.y, 46);
    glow.addColorStop(0, 'rgba(255, 230, 150, 0.9)');
    glow.addColorStop(1, 'rgba(255, 230, 150, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(LAMP.x, LAMP.y, 46, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWisp(wisp) {
    const bob = Math.sin(wisp.age * 3 + wisp.swayPhase) * 2;
    const x = wisp.x;
    const y = wisp.y + bob;
    if (wisp.kind === 'bulwark') {
      // A stone-shelled gloom: grey shell, violet core, cracks after a hit.
      ctx.fillStyle = '#5d5a75';
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a3550';
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
      if (wisp.hp === 1) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 12, y - 8);
        ctx.lineTo(x - 2, y + 2);
        ctx.lineTo(x + 8, y - 6);
        ctx.stroke();
      }
    } else {
      const color = wisp.kind === 'swift' ? '#37e0c8' : '#8b7ff0';
      const r = wisp.kind === 'swift' ? 13 : 16;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(x, y + r * 0.7, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (wisp.kind === 'swift') {
        ctx.strokeStyle = 'rgba(55, 224, 200, 0.5)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y - r - 14);
        ctx.lineTo(x, y - r - 2);
        ctx.stroke();
      }
    }
    // Two glowing eyes: the reason every death is readable.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(x - 5, y - 3, 2.6, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1030';
    ctx.beginPath();
    ctx.arc(x - 5, y - 3, 1.2, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 3, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFirefly(fly) {
    const bob = Math.sin(fly.phase) * 5;
    const glow = ctx.createRadialGradient(fly.x, fly.y + bob, 1, fly.x, fly.y + bob, 22);
    glow.addColorStop(0, 'rgba(255, 217, 77, 0.9)');
    glow.addColorStop(1, 'rgba(255, 217, 77, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fly.x, fly.y + bob, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(fly.x, fly.y + bob, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 176, 0.7)';
    ctx.beginPath();
    ctx.ellipse(fly.x - 7, fly.y + bob - 4, 5, 2.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(fly.x + 7, fly.y + bob - 4, 5, 2.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHud(state, best) {
    // Score, top-centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 40);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(`BEST ${String(Math.max(best, state.score)).padStart(6, '0')}`, FIELD.width / 2, 60);
    // Flames (lives), top-left.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText('FLAMES', 18, 26);
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < state.lives ? '#ff9a3d' : 'rgba(255,255,255,0.18)';
      flamePath(ctx, 34 + i * 30, 48, 11);
      ctx.fill();
      if (i < state.lives) {
        ctx.fillStyle = '#ffd94d';
        flamePath(ctx, 34 + i * 30, 50, 5);
        ctx.fill();
      }
    }
    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 18, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = `600 13px ${FONT}`;
    const left = state.spawnLeft + state.wisps.length;
    ctx.fillText(state.phase === 'play' ? `GLOOM LEFT ${left}` : 'THE GLOOM GATHERS', FIELD.width - 18, 60);
    // Flash cooldown, a small bar above the cliff.
    const barW = 120;
    const ready = 1 - state.cooldown / BEAM.cooldown;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(LAMP.x - barW / 2, FIELD.height - 16, barW, 7);
    ctx.fillStyle = ready >= 1 ? '#ffd94d' : '#ff9a3d';
    ctx.fillRect(LAMP.x - barW / 2, FIELD.height - 16, barW * ready, 7);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText(ready >= 1 ? 'FLASH READY — CLICK / SPACE' : 'FLASH CHARGING', LAMP.x, FIELD.height - 22);
    // Chain callout while a chain is fresh.
    if (state.chain > 1) {
      ctx.fillStyle = '#ff7ad9';
      ctx.font = `800 20px ${FONT}`;
      ctx.fillText(`CHAIN x${state.chain}`, FIELD.width / 2, 92);
    }
    // Floating score popups.
    ctx.textAlign = 'center';
    for (const pop of state.popups) {
      ctx.globalAlpha = Math.max(0, 1 - pop.age / 1.1);
      ctx.fillStyle = pop.color;
      ctx.font = `800 ${pop.text.length > 12 ? 16 : 19}px ${FONT}`;
      ctx.fillText(pop.text, pop.x, pop.y - pop.age * 34);
    }
    ctx.globalAlpha = 1;
  }

  function banner(text, sub) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(7, 11, 36, 0.55)';
    ctx.fillRect(0, 180, FIELD.width, 110);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 52px ${FONT}`;
    ctx.fillText(text, FIELD.width / 2, 232);
    ctx.fillStyle = '#9ff5ff';
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(sub, FIELD.width / 2, 264);
  }

  function overlay(alpha) {
    ctx.fillStyle = `rgba(5, 8, 24, ${alpha})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  return {
    draw(state, screen, best) {
      fit();
      const time = state.time;
      drawSky(time);
      for (const wisp of state.wisps) drawWisp(wisp);
      for (const fly of state.fireflies) drawFirefly(fly);
      drawCliff();
      drawLighthouse(time);
      // The beam shows on the title too, so the cover already tells the game.
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_TITLE) drawBeam(state);
      drawHud(state, best);
      // A red wash marks the moment a wisp reaches the shore.
      if (state.shoreFlash > 0) {
        ctx.fillStyle = `rgba(255, 60, 60, ${state.shoreFlash * 0.35})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
      if (state.phase === 'banner' && screen === SCREEN_PLAY) {
        banner(`WAVE ${state.wave}`, state.wave === 1 ? 'the gloom drifts in — flash it with your beam' : 'the gloom thickens');
      }
      if (state.phase === 'clear' && screen === SCREEN_PLAY) {
        banner('WAVE CLEAR', 'catch your breath, keeper');
      }
      if (screen === SCREEN_TITLE) {
        overlay(0.45);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd94d';
        ctx.font = `800 64px ${FONT}`;
        ctx.fillText('EMBERLIGHT', FIELD.width / 2, 170);
        ctx.fillStyle = '#ffffff';
        ctx.font = `600 22px ${FONT}`;
        ctx.fillText('Keeper of the Last Beacon', FIELD.width / 2, 205);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = `400 17px ${FONT}`;
        ctx.fillText('Aim the beam with your mouse or arrow keys — click or press SPACE to flash.', FIELD.width / 2, 258);
        ctx.fillText('Dissolve the gloom before it reaches the shore. Golden fireflies are worth 50.', FIELD.width / 2, 284);
        ctx.fillText('Wisps near the shore pay double. Three in one flash starts a chain.', FIELD.width / 2, 310);
        ctx.fillStyle = '#ffd94d';
        ctx.font = `800 22px ${FONT}`;
        ctx.fillText(best > 0 ? `BEST ${best}  —  CLICK OR PRESS SPACE TO BEGIN` : 'CLICK OR PRESS SPACE TO BEGIN', FIELD.width / 2, 360);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = `400 14px ${FONT}`;
        ctx.fillText('P pauses · M mutes · 3 flames stand between the shore and the dark', FIELD.width / 2, 396);
      }
      if (screen === SCREEN_PAUSED) {
        overlay(0.55);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 44px ${FONT}`;
        ctx.fillText('PAUSED', FIELD.width / 2, 250);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.font = `400 18px ${FONT}`;
        ctx.fillText('Press P or click to keep the light burning', FIELD.width / 2, 286);
      }
      if (screen === SCREEN_OVER) {
        overlay(0.6);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ff5d5d';
        ctx.font = `800 48px ${FONT}`;
        ctx.fillText('THE LIGHT GOES OUT', FIELD.width / 2, 168);
        ctx.fillStyle = '#ffffff';
        ctx.font = `600 20px ${FONT}`;
        ctx.fillText('FINAL SCORE', FIELD.width / 2, 224);
        ctx.font = `800 56px ${FONT}`;
        ctx.fillText(String(state.score), FIELD.width / 2, 286);
        ctx.font = `600 20px ${FONT}`;
        ctx.fillStyle = '#9ff5ff';
        ctx.fillText(`BEST ${Math.max(best, state.score)}   ·   WAVE REACHED ${state.wave}`, FIELD.width / 2, 326);
        ctx.fillStyle = '#ffd94d';
        ctx.font = `800 22px ${FONT}`;
        ctx.fillText('PRESS R OR CLICK TO LIGHT IT AGAIN', FIELD.width / 2, 380);
      }
    },
  };
}
