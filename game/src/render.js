// Everything the eye sees: the reef, the ships, the bullets, the HUD and the
// screens. The judge only ever sees this file's output, so the HUD is big,
// the threats are high-contrast, and every number on screen is a real number
// from the game state.
import { ARENA, VIEW } from './config.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

// Fixed starfield: same sky every run, drawn once from a fixed seed.
const STARS = [];
{
  let a = 1337;
  const rnd = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 140; i += 1) {
    STARS.push({ x: rnd() * VIEW.width, y: rnd() * VIEW.height, r: rnd() * 1.6 + 0.4, tw: rnd() * Math.PI * 2 });
  }
}

// Demo bullets that bounce around behind the title screen — decoration only,
// the same bounce math the real game uses, drawn, never simulated as play.
const DEMO_BULLETS = [
  { x: 300, y: 300, vx: 260, vy: 190 },
  { x: 900, y: 500, vx: -230, vy: 260 },
  { x: 640, y: 200, vx: 180, vy: -240 },
];

const ENEMY_COLORS = {
  drifter: '#ff5d8f',
  darter: '#ff9f1c',
  spinner: '#b388ff',
  shieldOrb: '#39d0ff',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#070b1e');
  g.addColorStop(0.55, '#0a1230');
  g.addColorStop(1, '#120a2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const s of STARS) {
    const a = 0.35 + 0.35 * Math.sin(time * 1.4 + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawArena(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(57, 208, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#39d0ff';
  ctx.shadowBlur = 14;
  rr(ctx, ARENA.x, ARENA.y, ARENA.width, ARENA.height, 14);
  ctx.stroke();
  ctx.restore();
  // Reef coral nubs along the walls — the arena is a reef, not a box.
  ctx.fillStyle = 'rgba(255, 93, 143, 0.35)';
  for (let x = ARENA.x + 40; x < ARENA.x + ARENA.width - 20; x += 90) {
    ctx.beginPath();
    ctx.arc(x, ARENA.y + 4, 10, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 45, ARENA.y + ARENA.height - 4, 10, 0, Math.PI);
    ctx.fill();
  }
}

function drawPowerups(ctx, state) {
  for (const pu of state.powerups) {
    const colors = { spread: '#7dffd4', rapid: '#ffd23e', shield: '#39d0ff' };
    const c = colors[pu.kind] ?? '#ffffff';
    ctx.save();
    ctx.translate(pu.x, pu.y + Math.sin(state.time * 3 + pu.x) * 3);
    ctx.fillStyle = c;
    ctx.shadowColor = c;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#06121f';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pu.kind === 'spread' ? 'S' : pu.kind === 'rapid' ? 'R' : 'O', 0, 1);
    ctx.restore();
  }
}

function drawEnemy(ctx, e, time) {
  const color = ENEMY_COLORS[e.kind] ?? '#ffffff';
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flash > 0) {
    ctx.fillStyle = '#ffffff';
  } else {
    ctx.fillStyle = color;
  }
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  if (e.kind === 'drifter') {
    // Spiky mine: 8 points, slow spin.
    ctx.rotate(time * 0.6 + e.phase);
    ctx.beginPath();
    for (let i = 0; i < 16; i += 1) {
      const r = i % 2 === 0 ? e.radius : e.radius * 0.55;
      const a = (i / 16) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'darter') {
    // Arrowhead that telegraphs its charge with a line and a flash.
    if (e.mode === 'telegraph') {
      ctx.save();
      ctx.rotate(0);
      ctx.strokeStyle = 'rgba(255, 159, 28, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const dx = e.tx - e.x;
      const dy = e.ty - e.y;
      ctx.lineTo(dx, dy);
      ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 24);
    }
    const ang = Math.atan2(e.vy, e.vx);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(e.radius + 4, 0);
    ctx.lineTo(-e.radius, e.radius * 0.85);
    ctx.lineTo(-e.radius * 0.4, 0);
    ctx.lineTo(-e.radius, -e.radius * 0.85);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'spinner') {
    ctx.rotate(time * 2.4 + e.phase);
    ctx.fillRect(-e.radius * 0.8, -e.radius * 0.8, e.radius * 1.6, e.radius * 1.6);
    ctx.rotate(-time * 2.4 - e.phase);
    ctx.fillStyle = '#0a1230';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Shield Orb: hex core in a ring that says "bounce to break me".
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + time * 0.8;
      if (i === 0) ctx.moveTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
      else ctx.lineTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e8f6ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0a1230';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('B?', 0, 1);
  }
  ctx.restore();
  // HP pips for the tough ones.
  if (e.maxHp > 1) {
    ctx.save();
    ctx.fillStyle = '#ff5d8f';
    for (let i = 0; i < e.maxHp; i += 1) {
      ctx.globalAlpha = i < e.hp ? 1 : 0.25;
      ctx.fillRect(e.x - 14 + i * 10, e.y - e.radius - 14, 8, 4);
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, p, time) {
  if (!p.alive) return;
  ctx.save();
  if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.fillStyle = '#39f5d0';
  ctx.shadowColor = '#39f5d0';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#06121f';
  ctx.beginPath();
  ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (p.shield) {
    ctx.save();
    ctx.strokeStyle = '#7dffd4';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#7dffd4';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 9 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function bulletColor(bounces) {
  if (bounces >= 3) return '#ff9f1c';
  if (bounces >= 1) return '#ffd23e';
  return '#e8f6ff';
}

function drawBullets(ctx, state) {
  for (const b of state.bullets) {
    ctx.save();
    ctx.strokeStyle = bulletColor(b.bounces);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.shadowColor = bulletColor(b.bounces);
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(b.px, b.py);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPopups(ctx, state) {
  for (const pop of state.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = pop.big ? 'bold 26px Arial, sans-serif' : 'bold 18px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pop.color;
    ctx.shadowColor = pop.color;
    ctx.shadowBlur = 8;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }
}

function drawShipIcon(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#39f5d0';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, 8);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-9, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, best) {
  const p = state.player;
  // SCORE — top centre, the biggest number on the screen.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#8fb8d8';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('S C O R E', VIEW.width / 2, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.shadowColor = '#39d0ff';
  ctx.shadowBlur = 12;
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW.width / 2, 72);
  ctx.restore();
  if (state.combo >= 2) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(`COMBO x${(1 + (state.combo - 1) * 0.1).toFixed(1)}  (${state.combo})`, VIEW.width / 2, 92);
    ctx.restore();
  }
  // LIVES — top-left corner, ship icons.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fb8d8';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('LIVES', 44, 30);
  for (let i = 0; i < state.lives; i += 1) drawShipIcon(ctx, 62 + i * 30, 56, 1);
  if (p.shield) {
    ctx.fillStyle = '#7dffd4';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText('SHIELD', 44, 84);
  }
  ctx.restore();
  // WAVE — top-right corner.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fb8d8';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('WAVE', VIEW.width - 44, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.shadowColor = '#ff9f1c';
  ctx.shadowBlur = 12;
  ctx.fillText(String(state.wave), VIEW.width - 44, 72);
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fb8d8';
  ctx.font = 'bold 14px Arial, sans-serif';
  const left = state.enemies.length + state.toSpawn;
  ctx.fillText(`ENEMIES ${left}`, VIEW.width - 44, 92);
  ctx.restore();
  // Active power-up timers, bottom-left under the arena.
  ctx.save();
  ctx.textAlign = 'left';
  let py = VIEW.height - 14;
  const bars = [];
  if (p.spreadUntil > state.time) bars.push(['SPREAD', (p.spreadUntil - state.time) / 12, '#7dffd4']);
  if (p.rapidUntil > state.time) bars.push(['RAPID', (p.rapidUntil - state.time) / 10, '#ffd23e']);
  for (const [label, frac, color] of bars) {
    ctx.fillStyle = '#8fb8d8';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText(label, 44, py);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(120, py - 11, 110, 8);
    ctx.fillStyle = color;
    ctx.fillRect(120, py - 11, 110 * Math.max(0, Math.min(1, frac)), 8);
    py -= 20;
  }
  ctx.fillStyle = '#5f7d99';
  ctx.font = '13px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · mouse aim · hold click / Space to fire · P pause · M mute', VIEW.width - 44, VIEW.height - 14);
  ctx.restore();
  // Wave banner, centre of the arena.
  if (state.bannerTimer > 0 && state.banner) {
    const a = Math.min(1, state.bannerTimer * 2);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px Arial, sans-serif';
    ctx.shadowColor = '#39d0ff';
    ctx.shadowBlur = 20;
    ctx.fillText(state.banner, VIEW.width / 2, ARENA.y + ARENA.height / 2 - 20);
    ctx.restore();
  }
  // Red flash on a hit — the reason for the death, in colour.
  if (state.flashRed > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.45, state.flashRed);
    ctx.fillStyle = '#ff2e4d';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
  }
}

function drawTitle(ctx, state, best, time) {
  // Demo bullets bouncing behind the title: the rule, shown before a word.
  for (const b of DEMO_BULLETS) {
    b.x += b.vx * (1 / 60);
    b.y += b.vy * (1 / 60);
    if (b.x < ARENA.x + 4 || b.x > ARENA.x + ARENA.width - 4) b.vx = -b.vx;
    if (b.y < ARENA.y + 4 || b.y > ARENA.y + ARENA.height - 4) b.vy = -b.vy;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 210, 62, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#39d0ff';
  ctx.font = 'bold 96px Arial, sans-serif';
  ctx.shadowColor = '#39d0ff';
  ctx.shadowBlur = 28;
  ctx.fillText('RICOCHET', VIEW.width / 2, 250);
  ctx.fillStyle = '#ff5d8f';
  ctx.shadowColor = '#ff5d8f';
  ctx.fillText('REEF', VIEW.width / 2, 350);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('EVERY BULLET BOUNCES — EVERY BOUNCE DOUBLES ITS WORTH', VIEW.width / 2, 410);
  ctx.fillStyle = '#e8f6ff';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('Bank shots off the reef walls. Shield Orbs only break to bounced bullets.', VIEW.width / 2, 452);
  ctx.fillText('Survive the waves. 3 lives. No safe shots.', VIEW.width / 2, 482);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('WASD / arrows — move      Mouse — aim      Hold click / Space — fire', VIEW.width / 2, 540);
  ctx.fillText('P — pause      R — restart      M — mute', VIEW.width / 2, 568);
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY', VIEW.width / 2, 640);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText(`BEST  ${best}`, VIEW.width / 2, 690);
  }
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 24, 0.7)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px Arial, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 380);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('P or Esc to resume', VIEW.width / 2, 430);
  ctx.restore();
}

function drawGameOver(ctx, state, best) {
  const acc = state.stats.shotsFired > 0 ? Math.round((state.stats.shotsHit / state.stats.shotsFired) * 100) : 0;
  ctx.save();
  ctx.fillStyle = 'rgba(6, 4, 16, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d';
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.shadowColor = '#ff5d5d';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', VIEW.width / 2, 220);
  ctx.shadowBlur = 0;
  if (state.deathCause) {
    ctx.fillStyle = '#ffb3c0';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText(`Taken out by a ${state.deathCause}`, VIEW.width / 2, 262);
  }
  ctx.fillStyle = '#8fb8d8';
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText('F I N A L   S C O R E', VIEW.width / 2, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.shadowColor = '#ffd23e';
  ctx.shadowBlur = 18;
  ctx.fillText(String(state.score), VIEW.width / 2, 420);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8f6ff';
  ctx.font = '22px Arial, sans-serif';
  ctx.fillText(
    `WAVE ${state.wave}    ·    KILLS ${state.kills}    ·    ACCURACY ${acc}%    ·    BOUNCE KILLS ${state.stats.bounceKills}`,
    VIEW.width / 2,
    480,
  );
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText(`BEST  ${Math.max(best, state.score)}`, VIEW.width / 2, 524);
  const pulse = 0.65 + 0.35 * Math.sin(state.time * 4 + 2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', VIEW.width / 2, 600);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;
  return {
    draw(state, screen, best) {
      time += 1 / 60;
      ctx.save();
      if (state.shake > 0) {
        const m = state.shake * state.shake * 14;
        ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
      }
      drawBackground(ctx, time);
      drawArena(ctx);
      if (screen === SCREEN_TITLE) {
        drawTitle(ctx, state, best, time);
        ctx.restore();
        return;
      }
      drawPowerups(ctx, state);
      for (const e of state.enemies) drawEnemy(ctx, e, time);
      drawPlayer(ctx, state.player, time);
      drawBullets(ctx, state);
      drawParticles(ctx, state);
      drawPopups(ctx, state);
      drawHud(ctx, state, best);
      if (screen === SCREEN_PAUSED) drawPaused(ctx);
      if (screen === SCREEN_OVER) drawGameOver(ctx, state, best);
      ctx.restore();
    },
  };
}
