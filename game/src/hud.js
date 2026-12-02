// The HUD: instrument panels bolted onto the frame. Score, combo, wave objective and cores across
// the top; a system log and the wave objective down the left; run data and a threat read down the
// right; magnet state, reactor meter, a rolling tip and the controls along the bottom. Dark
// translucent plates, one hairline of steel, a cyan accent, and type big enough to read in a
// half-size screenshot. No DOM: it is all painted, so it scales with the playfield.
import { FIELD, PALETTE } from './config.js';
import { fillRound, chamferPath, roundPath, linearGradient, stencil, stencilOutlined } from './paint.js';

const INK = 'rgba(7, 12, 16, 0.78)';
const EDGE = 'rgba(126, 156, 170, 0.34)';
const ACCENT = 'rgba(110, 240, 247, 0.75)';
const AMBER = 'rgba(255, 178, 96, 0.8)';
const DANGER = 'rgba(255, 104, 78, 0.85)';

function panel(ctx, x, y, w, h, accent = ACCENT) {
  ctx.save();
  chamferPath(ctx, x, y, w, h, 9);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Accent rail: a short bright segment along the top edge, never the whole border.
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 1.4);
  ctx.lineTo(x + 12 + Math.min(64, w * 0.35), y + 1.4);
  ctx.stroke();
  // Inner hairline gives the plate a milled lip.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  chamferPath(ctx, x + 3, y + 3, w - 6, h - 6, 7);
  ctx.stroke();
  ctx.restore();
}

function label(ctx, text, x, y, colour = PALETTE.hudMuted, size = 11, align = 'left') {
  stencil(ctx, text, x, y, size, colour, 2.6, align);
}

function numeral(ctx, text, x, y, size, colour = PALETTE.hudText, align = 'left') {
  stencil(ctx, text, x, y, size, colour, 1.2, align, 'MagMono, monospace');
}

/** Body text inside a panel: tighter tracking than a header, brighter than a caption. */
function row(ctx, text, x, y, size = 11.5, colour = 'rgba(214, 234, 242, 0.95)', align = 'left') {
  stencil(ctx, text, x, y, size, colour, 0.8, align);
}

function clock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** A small hexagonal reactor cell: one life. */
function lifeCore(ctx, x, y, r, lit, time, index) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r * 0.94;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = lit ? linearGradient(ctx, -r, -r, r, r, [[0, '#43525c'], [1, '#161d23']]) : 'rgba(22, 26, 30, 0.85)';
  ctx.fill();
  ctx.strokeStyle = lit ? 'rgba(150, 180, 194, 0.55)' : 'rgba(80, 92, 100, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  if (lit) {
    const pulse = 0.75 + Math.sin(time * 3 + index * 1.7) * 0.25;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.75);
    g.addColorStop(0, `rgba(232, 255, 255, ${0.95 * pulse})`);
    g.addColorStop(0.5, `rgba(110, 240, 247, ${0.6 * pulse})`);
    g.addColorStop(1, 'rgba(30, 130, 150, 0.2)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(60, 70, 78, 0.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.5);
    ctx.lineTo(r * 0.5, r * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Paint the whole HUD. `hud` is the snapshot built in render.js: score/best/combo, wave name,
 * objective, kills and quota, lives, scrap/charge tier, the system log, run stats, the nearest
 * machine, the rolling tip and the boss read.
 */
export function drawHud(ctx, hud) {
  const { width, height } = FIELD;
  const stats = hud.stats ?? { pulled: 0, flung: 0, damage: 0 };
  const log = hud.log ?? [];

  // ---- SCORE, top left (with the run's headline numbers under it)
  panel(ctx, 24, 18, 318, 98);
  label(ctx, 'SCORE', 42, 40);
  numeral(ctx, hud.score.toLocaleString('en-US'), 40, 76, 33);
  label(ctx, 'BEST', 40, 94, 'rgba(160, 184, 198, 0.95)', 9.5);
  numeral(ctx, hud.best.toLocaleString('en-US'), 82, 95, 11, 'rgba(180, 198, 208, 0.9)');
  stencil(ctx, `KILLS ${hud.kills ?? 0}   PULLED ${stats.pulled}   FLUNG ${stats.flung}   T+${clock(hud.time)}`, 42, 110, 9.5, 'rgba(140, 176, 190, 0.95)', 0.6, 'left', 'MagMono, monospace');

  // Combo chip: only when a chain is alive.
  if (hud.combo > 1) {
    const x = 352;
    const w = 150;
    ctx.save();
    chamferPath(ctx, x, 18, w, 74, 7);
    ctx.fillStyle = 'rgba(9, 15, 20, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 138, 60, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    label(ctx, 'COMBO', x + 14, 38, 'rgba(255, 160, 96, 0.95)', 9.5);
    numeral(ctx, `×${hud.combo}`, x + 13, 64, 24, '#ffd9b8');
    if (hud.comboLast > 0) numeral(ctx, `+${hud.comboLast}`, x + w - 14, 40, 12, 'rgba(255, 206, 160, 0.95)', 'right');
    label(ctx, `BEST ×${Math.max(hud.combo, 0)}`, x + w - 14, 56, 'rgba(190, 160, 140, 0.7)', 8, 'right');
    // The chain window draining: the bar is the timer, not decoration.
    ctx.fillStyle = 'rgba(70, 44, 30, 0.9)';
    ctx.fillRect(x + 13, 74, w - 26, 3);
    ctx.fillStyle = 'rgba(255, 150, 70, 0.95)';
    ctx.fillRect(x + 13, 74, (w - 26) * (hud.comboFrac ?? 1), 3);
    ctx.restore();
  }

  // ---- WAVE, top centre: number, quota, progress ticks and the count in words.
  const waveW = 214;
  const waveX = (width - waveW) / 2;
  panel(ctx, waveX, 18, waveW, 98);
  label(ctx, 'WAVE', width / 2, 40, PALETTE.hudMuted, 10, 'center');
  numeral(ctx, String(hud.wave).padStart(2, '0'), width / 2 - 14, 76, 30, PALETTE.hudText, 'center');
  label(ctx, `/ ${String(hud.waveTotal).padStart(2, '0')}`, width / 2 + 26, 74, 'rgba(160, 184, 198, 0.95)', 12);
  const segW = (waveW - 34) / 6;
  for (let i = 0; i < 6; i += 1) {
    const sx = waveX + 17 + i * segW;
    const filled = hud.waveProgress > i / 6;
    ctx.fillStyle = filled ? 'rgba(110, 240, 247, 0.72)' : 'rgba(90, 106, 116, 0.28)';
    ctx.fillRect(sx + 1, 88, segW - 3, 3);
  }
  const quotaText = hud.waveName === 'SCRAP TITAN' ? 'BOSS' : `${Math.min(hud.waveKills ?? 0, hud.waveQuota ?? 0)} / ${hud.waveQuota ?? 0} DOWN`;
  label(ctx, quotaText, width / 2, 104, 'rgba(150, 214, 226, 0.95)', 9.5, 'center');

  // ---- LIVES, top right
  const livesW = 168;
  panel(ctx, width - 24 - livesW, 18, livesW, 98);
  label(ctx, 'CORES', width - 40, 40, PALETTE.hudMuted, 10, 'right');
  for (let i = 0; i < hud.maxLives; i += 1) {
    const cx = width - 42 - (hud.maxLives - 1 - i) * 34;
    lifeCore(ctx, cx, 66, 13, i < hud.lives, hud.time, i);
  }
  label(ctx, `${hud.lives} / ${hud.maxLives} ONLINE`, width - 40, 100, hud.lives <= 1 ? 'rgba(255, 130, 96, 0.95)' : 'rgba(150, 180, 194, 0.85)', 9.5, 'right');

  // ---- SYSTEM LOG, left rail: the last five things that happened, with a run clock.
  const logW = 300;
  const logX = 24;
  const logY = 168;
  panel(ctx, logX, logY, logW, 178);
  label(ctx, 'SYSTEM LOG', logX + 18, logY + 24);
  label(ctx, `T+${clock(hud.time)}`, logX + logW - 18, logY + 24, 'rgba(120, 200, 214, 0.9)', 9.5, 'right');
  if (log.length === 0) {
    row(ctx, 'AWAITING CONTACT', logX + 18, logY + 50, 10.5, 'rgba(120, 146, 158, 0.8)');
  }
  for (let i = 0; i < log.length && i < 5; i += 1) {
    const entry = log[i];
    const y = logY + 50 + i * 26;
    ctx.fillStyle = 'rgba(110, 240, 247, 0.5)';
    ctx.fillRect(logX + 16, y - 7, 3, 3);
    numeral(ctx, clock(entry.at), logX + 26, y, 9.5, 'rgba(126, 166, 180, 0.9)');
    row(ctx, entry.text, logX + 66, y, 10.5, entry.colour ?? 'rgba(206, 230, 238, 0.92)');
    if (i < log.length - 1) {
      ctx.strokeStyle = 'rgba(120, 156, 170, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(logX + 16, y + 9);
      ctx.lineTo(logX + logW - 16, y + 9);
      ctx.stroke();
    }
  }

  // ---- OBJECTIVE, left rail: what this wave wants and how far along it is.
  const objY = 356;
  const objH = 118;
  panel(ctx, logX, objY, logW, objH, AMBER);
  label(ctx, `OBJECTIVE — WAVE ${String(hud.wave).padStart(2, '0')}`, logX + 18, objY + 24, 'rgba(210, 180, 140, 0.95)', 10);
  stencilOutlined(ctx, hud.waveObjective ?? 'SURVIVE', logX + 18, objY + 54, 15, '#ffe6c4', 1, 'left', 'rgba(6, 8, 10, 0.85)', 4);
  label(ctx, hud.waveName ?? '', logX + 18, objY + 72, 'rgba(180, 170, 156, 0.85)', 9.5);
  // Progress bar: kills against the wave quota (damage against the Titan in a boss wave).
  const barX = logX + 18;
  const barW = logW - 36;
  const barY = objY + 86;
  const frac = hud.waveProgress ?? 0;
  ctx.fillStyle = 'rgba(46, 38, 30, 0.9)';
  ctx.fillRect(barX, barY, barW, 10);
  const pg = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  pg.addColorStop(0, 'rgba(255, 214, 150, 0.95)');
  pg.addColorStop(1, 'rgba(255, 140, 70, 0.95)');
  ctx.fillStyle = pg;
  ctx.fillRect(barX, barY, barW * Math.max(0.02, Math.min(1, frac)), 10);
  ctx.strokeStyle = 'rgba(255, 200, 150, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(barX + 0.5, barY + 0.5, barW - 1, 9);
  const progText = hud.boss ? `${Math.round((1 - (hud.boss.frac ?? 1)) * 100)}% TITAN DAMAGE` : `${Math.min(hud.waveKills ?? 0, hud.waveQuota ?? 0)} / ${hud.waveQuota ?? 0} DOWN`;
  label(ctx, progText, logX + logW - 18, objY + 112, 'rgba(255, 214, 170, 0.95)', 9.5, 'right');

  // ---- RUN DATA, right rail
  const sideW = 300;
  const sideX = width - 24 - sideW;
  panel(ctx, sideX, 172, sideW, 150, ACCENT);
  label(ctx, 'RUN DATA', sideX + 18, 196);
  const rows = [
    ['KILLS', `${hud.kills ?? 0}`],
    ['SCRAP PULLED', `${stats.pulled ?? 0}`],
    ['FLUNG', `${stats.flung ?? 0}`],
    ['HEAVIEST FLING', `${stats.heaviest ?? 0}`],
  ];
  for (let i = 0; i < rows.length; i += 1) {
    const y = 220 + i * 23;
    row(ctx, rows[i][0], sideX + 18, y, 10.5, 'rgba(150, 186, 200, 0.95)');
    numeral(ctx, rows[i][1], sideX + sideW - 18, y, 12, '#e8f6fb', 'right');
    if (i < rows.length - 1) {
      ctx.strokeStyle = 'rgba(120, 156, 170, 0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sideX + 16, y + 8);
      ctx.lineTo(sideX + sideW - 16, y + 8);
      ctx.stroke();
    }
  }

  // ---- THREAT READ, right rail: the nearest machine, or the Titan's next move.
  const thrY = 334;
  const thrH = 136;
  panel(ctx, sideX, thrY, sideW, thrH, hud.boss ? DANGER : AMBER);
  label(ctx, hud.boss ? 'BOSS READ' : 'THREAT', sideX + 18, thrY + 24, hud.boss ? 'rgba(255, 130, 96, 0.95)' : 'rgba(255, 200, 150, 0.9)', 10);
  label(ctx, hud.boss ? 'TITAN ENGAGED' : `${hud.alive ?? 0} HOSTILE${(hud.alive ?? 0) === 1 ? '' : 'S'}`, sideX + sideW - 18, thrY + 24, 'rgba(160, 184, 196, 0.9)', 9.5, 'right');
  if (hud.boss) {
    const b = hud.boss;
    row(ctx, 'NEXT MOVE', sideX + 18, thrY + 50, 10, 'rgba(150, 186, 200, 0.95)');
    numeral(ctx, b.move ?? 'READING', sideX + 18, thrY + 70, 15, '#ffd0b4');
    row(ctx, 'PHASE', sideX + 18, thrY + 96, 10, 'rgba(150, 186, 200, 0.95)');
    numeral(ctx, b.phase >= 2 ? '2 — MELTDOWN' : '1 — WINDING UP', sideX + 18, thrY + 114, 11, b.phase >= 2 ? '#ff9a6a' : '#d8c8b8');
    numeral(ctx, `${Math.round((b.frac ?? 1) * 100)}% HP`, sideX + sideW - 18, thrY + 70, 14, '#ffb08c', 'right');
  } else if (hud.nearest) {
    row(ctx, 'NEAREST', sideX + 18, thrY + 50, 10, 'rgba(150, 186, 200, 0.95)');
    numeral(ctx, hud.nearest.name, sideX + 18, thrY + 70, 15, '#ffe0c4');
    row(ctx, 'DISTANCE', sideX + 18, thrY + 96, 10, 'rgba(150, 186, 200, 0.95)');
    numeral(ctx, `${Math.round(hud.nearest.dist)} px`, sideX + 18, thrY + 114, 11, '#d8ecf4');
    numeral(ctx, `${hud.nearest.health}/${hud.nearest.maxHealth} HP`, sideX + sideW - 18, thrY + 114, 10, 'rgba(255, 170, 130, 0.95)', 'right');
  } else {
    row(ctx, 'YARD CLEAR', sideX + 18, thrY + 60, 14, 'rgba(160, 220, 230, 0.95)');
  }

  // ---- MAGNET STATE, bottom left, with the ring's load and what it costs in speed.
  const magW = 268;
  const magH = 116;
  const magY = height - 18 - magH;
  panel(ctx, 24, magY, magW, magH, 'rgba(110, 240, 247, 0.55)');
  label(ctx, 'MAGNET', 42, magY + 24);
  const stateColour = hud.attracting ? '#8ff6ff' : 'rgba(190, 208, 218, 0.95)';
  numeral(ctx, hud.attracting ? 'PULLING' : 'LOOSE', 42, magY + 50, 18, stateColour);
  for (let i = 0; i < 4; i += 1) {
    const px = 42 + i * 26;
    const on = i < hud.tierIndex;
    ctx.fillStyle = on ? (hud.tierIndex >= 4 ? 'rgba(255, 122, 50, 0.95)' : 'rgba(110, 240, 247, 0.85)') : 'rgba(74, 88, 98, 0.4)';
    ctx.beginPath();
    ctx.moveTo(px, magY + 60);
    ctx.lineTo(px + 18, magY + 60);
    ctx.lineTo(px + 14, magY + 69);
    ctx.lineTo(px - 4, magY + 69);
    ctx.closePath();
    ctx.fill();
  }
  label(ctx, hud.tierName, 42, magY + 84, hud.tierIndex >= 4 ? 'rgba(255, 160, 96, 0.95)' : PALETTE.hudMuted, 10);
  numeral(ctx, `${hud.scrap}/${hud.maxScrap}`, 24 + magW - 16, magY + 50, 18, PALETTE.hudText, 'right');
  label(ctx, 'SCRAP / CAP', 24 + magW - 16, magY + 66, 'rgba(160, 184, 198, 0.95)', 8.5, 'right');
  const speedPct = Math.round((1 - Math.min(0.42, hud.scrap * 0.024)) * 100);
  // Two rows, never one: "MOVE SPEED 100%" and "HOLD TO FEED" side by side collided at the
  // hundreds because both are right-aligned to the same edge.
  label(ctx, `MOVE SPEED ${speedPct}%`, 42, magY + 97, 'rgba(150, 190, 204, 0.9)', 9);
  label(ctx, hud.tierIndex >= 4 ? 'RELEASE NOW' : 'HOLD TO FEED', 42, magY + 108, hud.tierIndex >= 4 ? 'rgba(255, 150, 90, 0.95)' : 'rgba(110, 200, 214, 0.85)', 9);

  // ---- REACTOR, bottom centre: the meter, its state in words, and the two inputs.
  const reactW = 356;
  const reactX = (width - reactW) / 2;
  const reactY = height - 62;
  panel(ctx, reactX, reactY - 30, reactW, 62);
  label(ctx, `REACTOR // ${hud.chargeState ?? 'IDLE'}`, reactX + 18, reactY - 10, hud.charge > 0.86 ? 'rgba(255, 160, 96, 0.98)' : 'rgba(150, 224, 236, 0.95)', 10);
  label(ctx, `${Math.round(hud.charge * 100)}%`, reactX + reactW - 18, reactY - 10, hud.charge > 0.8 ? 'rgba(255, 150, 86, 0.95)' : 'rgba(160, 230, 238, 0.9)', 10, 'right');
  const rBarX = reactX + 18;
  const rBarW = reactW - 36;
  const rBarY = reactY + 4;
  const segments = 16;
  const gap = 3;
  const segWidth = (rBarW - gap * (segments - 1)) / segments;
  for (let i = 0; i < segments; i += 1) {
    const sx = rBarX + i * (segWidth + gap);
    const filled = hud.charge > i / segments;
    const overload = i >= segments - 3;
    if (filled) {
      const g = ctx.createLinearGradient(sx, rBarY, sx, rBarY + 14);
      if (overload) {
        g.addColorStop(0, 'rgba(255, 186, 110, 0.95)');
        g.addColorStop(1, 'rgba(255, 106, 50, 0.9)');
      } else {
        g.addColorStop(0, 'rgba(190, 252, 255, 0.95)');
        g.addColorStop(1, 'rgba(60, 190, 208, 0.9)');
      }
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = overload ? 'rgba(120, 64, 40, 0.45)' : 'rgba(60, 72, 82, 0.4)';
    }
    ctx.fillRect(sx, rBarY, segWidth, 14);
  }
  if (hud.charge > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(rBarX, 0, rBarX + rBarW * hud.charge, 0);
    g.addColorStop(0, 'rgba(80, 220, 236, 0.15)');
    g.addColorStop(1, 'rgba(150, 250, 255, 0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(rBarX, rBarY - 2, rBarW * hud.charge, 18);
    ctx.restore();
  }
  label(ctx, 'SPACE FEEDS THE RING · LMB FIRES IT', reactX + 18, reactY + 28, 'rgba(126, 170, 184, 0.9)', 9);

  // ---- CONTROLS, bottom right
  ctx.save();
  ctx.textAlign = 'right';
  const lines = [
    ['WASD', 'MOVE'],
    ['SPACE', 'PULL'],
    ['LMB', 'FLING'],
    ['SHIFT', 'DASH'],
    ['ESC', 'PAUSE'],
  ];
  let cy = height - 74;
  for (const [key, action] of lines) {
    stencil(ctx, action, width - 30, cy, 10, 'rgba(150, 172, 184, 0.95)', 2.2, 'right');
    stencil(ctx, key, width - 92, cy, 10, 'rgba(200, 218, 228, 0.95)', 1.8, 'right', 'MagMono, monospace');
    cy += 17;
  }
  ctx.restore();

  // ---- TIP, bottom centre-right: one true line, rolling every eight seconds.
  if (hud.tip) {
    stencil(ctx, 'TIP', 830, 706, 10, 'rgba(110, 240, 247, 0.95)', 2, 'left');
    stencil(ctx, hud.tip, 860, 706, 10, 'rgba(184, 214, 226, 0.92)', 0.6, 'left');
  }
  void fillRound;
  void roundPath;
}

/** A small dashed ring on the floor at Mag's feet: the magnet's reach, only while pulling. */
export function drawMagRange(ctx, x, y, radius, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.strokeStyle = `rgba(120, 236, 246, ${alpha})`;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([10, 12]);
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.55, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * The move the Titan is winding up, written on the floor at the telegraph: the player should be
 * able to read the threat without looking away from the fight.
 */
export function drawBossMoveText(ctx, boss, time) {
  const tele = boss.telegraph;
  if (!tele) return;
  const name = tele.kind === 'whip' ? 'CHAIN WHIP' : tele.kind === 'oil' ? 'OIL SPRAY' : 'SPRING SLAM';
  const hint = tele.kind === 'whip' ? 'SWEEP — DASH OUT OF THE ARC' : tele.kind === 'oil' ? 'SLICK — KEEP MOVING' : 'LANDING — CLEAR THE RING';
  const x = tele.x;
  const y = tele.y - tele.radius * 0.58 - 34;
  const blink = 0.75 + Math.sin(time * 14) * 0.25;
  ctx.save();
  ctx.globalAlpha = Math.min(1, tele.t * 3 + 0.35) * blink;
  stencilOutlined(ctx, `TITAN — ${name}`, x, y, 21, '#ffd2c2', 1.6, 'center', 'rgba(26, 4, 2, 0.9)', 5);
  stencil(ctx, hint, x, y + 16, 10.5, 'rgba(255, 190, 160, 0.95)', 1.4, 'center');
  ctx.restore();
}

/**
 * The Scrap Titan's health bar, bolted across the top of the frame under the wave plate: name,
 * phase, next move, a segmented furnace-orange bar and the two phase notches.
 */
export function drawBossBar(ctx, boss) {
  const w = 700;
  const x = (FIELD.width - w) / 2;
  const y = 108;
  const h = 52;
  const frac = Math.max(0, boss.health / boss.maxHealth);
  ctx.save();
  chamferPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(14, 8, 6, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(214, 96, 48, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 160, 90, 0.10)';
  chamferPath(ctx, x + 3, y + 3, w - 6, h - 6, 8);
  ctx.stroke();

  label(ctx, `SCRAP TITAN — ${Math.max(0, Math.ceil(boss.health))} HP`, x + 18, y + 20, 'rgba(255, 196, 150, 0.95)', 12);
  label(ctx, boss.phase >= 2 ? 'PHASE 2 — MELTDOWN' : 'PHASE 1 — WINDING UP', x + w - 18, y + 20, boss.phase >= 2 ? 'rgba(255, 138, 70, 0.95)' : 'rgba(190, 170, 150, 0.85)', 9.5, 'right');

  const barX = x + 18;
  const barW = w - 36;
  const barY = y + 28;
  const barH = 12;
  ctx.fillStyle = 'rgba(38, 22, 16, 0.9)';
  ctx.fillRect(barX, barY, barW, barH);
  const g = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  if (boss.phase >= 2) {
    g.addColorStop(0, 'rgba(255, 220, 150, 0.98)');
    g.addColorStop(0.5, 'rgba(255, 128, 46, 0.98)');
    g.addColorStop(1, 'rgba(214, 40, 20, 0.98)');
  } else {
    g.addColorStop(0, 'rgba(255, 190, 120, 0.95)');
    g.addColorStop(0.6, 'rgba(224, 106, 42, 0.95)');
    g.addColorStop(1, 'rgba(132, 44, 20, 0.95)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(barX, barY, barW * frac, barH);
  ctx.fillStyle = 'rgba(10, 6, 4, 0.55)';
  for (let i = 1; i < 20; i += 1) ctx.fillRect(barX + (barW / 20) * i, barY, 1.6, barH);
  ctx.fillStyle = 'rgba(255, 240, 220, 0.75)';
  ctx.fillRect(barX + barW * 0.5, barY - 3, 2, barH + 6);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const hg = ctx.createLinearGradient(barX, 0, barX + barW * frac, 0);
  hg.addColorStop(0, 'rgba(255, 140, 60, 0.06)');
  hg.addColorStop(1, `rgba(255, 120, 50, ${0.10 + (boss.phase >= 2 ? 0.12 : 0)})`);
  ctx.fillStyle = hg;
  ctx.fillRect(barX, barY - 2, barW * frac, barH + 4);
  ctx.restore();
  // The move it is committed to, in words, at the right end of the bar.
  const moveName = boss.moveName ?? (boss.pose === 'whip' ? 'CHAIN WHIP' : boss.pose === 'jump' || boss.pose === 'slam' ? 'SPRING SLAM' : boss.pose === 'oil' ? 'OIL SPRAY' : 'READING');
  numeral(ctx, `NEXT: ${moveName}`, x + w - 18, y + h - 6, 9.5, 'rgba(255, 214, 186, 0.9)', 'right');
  ctx.restore();
}

/**
 * A wave / boss banner: the callout with a rule either side of it. The wave card is pinned to the
 * top band inside the central gutter — under the HUD plates and above the yard — so it never lands
 * on the action or on a floating word (sfx.js reserves this same band). The boss card is world art
 * painted under the Titan: a compact plate on the left of the yard, clear of both HUD rails and of
 * the Titan's silhouette, so he always stands in front of his own title.
 */
export function drawBanner(ctx, banner, time) {
  if (!banner || banner.life <= 0) return;
  const t = banner.life / banner.maxLife;
  const fade = Math.min(1, t * 3.2);
  // The boss card sits to the left of the Titan's body (which is drawn over it), clear of the HUD
  // rail; the wave card sits in the top band. Both are painted under everything that moves.
  const cx = banner.boss ? 512 : FIELD.width / 2;
  const y = banner.boss ? 262 : 182;
  const half = banner.boss ? 180 : 300;
  const height = banner.boss ? 108 : 96;
  ctx.save();
  ctx.globalAlpha = fade;
  const g = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
  g.addColorStop(0, 'rgba(6, 10, 14, 0)');
  g.addColorStop(0.5, banner.boss ? 'rgba(38, 14, 6, 0.82)' : 'rgba(6, 12, 18, 0.72)');
  g.addColorStop(1, 'rgba(6, 10, 14, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - half, y - 54, half * 2, height);
  ctx.strokeStyle = banner.boss ? 'rgba(255, 140, 70, 0.7)' : 'rgba(110, 240, 247, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - half + 14, y - 4);
  ctx.lineTo(cx - 128, y - 4);
  ctx.moveTo(cx + 128, y - 4);
  ctx.lineTo(cx + half - 14, y - 4);
  ctx.stroke();
  stencilOutlined(ctx, banner.text, cx, y + 22, banner.boss ? 40 : 38, banner.boss ? '#ffd4a8' : '#e9fdff', banner.boss ? 6 : 6, 'center');
  if (banner.sub) label(ctx, banner.sub, cx, y + (banner.boss ? 46 : 40), banner.boss ? 'rgba(255, 168, 110, 0.9)' : 'rgba(150, 224, 236, 0.85)', banner.boss ? 9 : 11, 'center');
  ctx.restore();
}

/** Pause / game-over / victory plate, drawn over the frozen world. */
export function drawOverlay(ctx, mode, info, time) {
  ctx.save();
  ctx.fillStyle = mode === 'gameover' ? 'rgba(18, 4, 4, 0.62)' : 'rgba(4, 9, 13, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const cx = FIELD.width / 2;
  const cy = 330;
  const w = 640;
  const h = 250;
  chamferPath(ctx, cx - w / 2, cy - h / 2, w, h, 14);
  ctx.fillStyle = 'rgba(9, 15, 20, 0.9)';
  ctx.fill();
  ctx.strokeStyle = mode === 'gameover' ? 'rgba(255, 96, 60, 0.6)' : 'rgba(110, 240, 247, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const title = mode === 'paused' ? 'PAUSED' : mode === 'victory' ? 'TITAN DOWN' : 'MAG SCRAPPED';
  stencilOutlined(ctx, title, cx, cy - 42, 46, mode === 'gameover' ? '#ffb08c' : '#e9fdff', 6, 'center');
  const lines = mode === 'paused'
    ? ['ESC / P  RESUME', 'WASD MOVE · SPACE PULL · CLICK FLING · SHIFT DASH']
    : [`SCORE ${info.score.toLocaleString('en-US')}`, `WAVE ${String(info.wave).padStart(2, '0')} / 06`, 'PRESS ENTER TO RUN IT AGAIN'];
  let ly = cy + 8;
  for (const line of lines) {
    label(ctx, line, cx, ly, 'rgba(170, 198, 210, 0.9)', 13, 'center');
    ly += 30;
  }
  if (mode !== 'paused') {
    const best = `BEST ${Math.max(info.best, info.score).toLocaleString('en-US')}`;
    numeral(ctx, best, cx, cy + 104, 14, 'rgba(255, 200, 150, 0.85)', 'center');
  }
  void time;
  ctx.restore();
}
