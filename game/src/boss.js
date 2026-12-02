// THE SCRAP TITAN: the yard's foreman, still running on a dead shift. Three storeys of rusted plate
// welded into a torso, a furnace where its chest should be, spring pistons for legs and a chain
// whip that has dragged half the yard behind it. Everything here is drawn from primitives so it
// scales with the playfield, and every part of it is posed off `boss`, which the scene drives.
//
// Poses: 'idle' | 'windup' (telegraph) | 'whip' | 'oil' | 'jump' | 'slam' | 'stagger'
import { BOSS } from './config.js';
import { bolt, fillRound, linearGradient, roundPath } from './paint.js';

const S = 1.75;

/** Rust streaks running down the plating. */
function rust(ctx, x, y, w, h, seed, count = 6) {
  for (let i = 0; i < count; i += 1) {
    const sx = x + ((Math.sin(seed * 12.9 + i * 4.7) * 0.5 + 0.5) * w);
    const len = h * (0.25 + (Math.sin(seed * 7.1 + i * 2.3) * 0.5 + 0.5) * 0.65);
    const g = ctx.createLinearGradient(sx, y, sx, y + len);
    g.addColorStop(0, 'rgba(132, 62, 28, 0.55)');
    g.addColorStop(0.55, 'rgba(96, 44, 20, 0.26)');
    g.addColorStop(1, 'rgba(70, 32, 14, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, y, 1.6 + ((i * 7) % 4), len);
  }
}

/** Furnace cracks across the belly plate: hot lines that pulse with the phase. */
function furnaceCracks(ctx, phase, time) {
  const heat = phase >= 2 ? 1 : 0.62;
  const pulse = 0.72 + Math.sin(time * (phase >= 2 ? 9 : 4.2)) * 0.28;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255, ${Math.round(120 + 60 * heat)}, 40, ${0.55 * heat * pulse})`;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, -16);
  ctx.lineTo(-22, -6);
  ctx.lineTo(-26, 8);
  ctx.lineTo(-12, 18);
  ctx.moveTo(-22, -6);
  ctx.lineTo(-6, -12);
  ctx.lineTo(8, -2);
  ctx.moveTo(24, -14);
  ctx.lineTo(16, 2);
  ctx.lineTo(24, 14);
  ctx.stroke();
  ctx.strokeStyle = `rgba(255, 196, 120, ${0.35 * heat * pulse})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-34, -16);
  ctx.lineTo(-22, -6);
  ctx.lineTo(-26, 8);
  ctx.lineTo(-12, 18);
  ctx.stroke();
  ctx.restore();
}

/** A coil spring: the Titan's leg. Compressed when crouching. */
function springLeg(ctx, side, compress, time) {
  const hx = side * 30;
  const hy = 12;
  const fy = 74 - 12 * compress;
  const coils = 5;
  ctx.save();
  // Piston rod behind the spring.
  ctx.strokeStyle = '#4a4a4a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + side * 3, fy);
  ctx.stroke();
  ctx.strokeStyle = '#8a8071';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + side * 3, fy);
  ctx.stroke();
  // Spring coil: a zig-zag with a lit face.
  ctx.strokeStyle = '#2a2622';
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let i = 0; i <= coils; i += 1) {
    const t = i / coils;
    const yy = hy + (fy - hy) * t;
    const xx = hx + (i === 0 ? 0 : i === coils ? side * 3 : (i % 2 === 0 ? -7 : 7));
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.stroke();
  ctx.strokeStyle = `rgba(214, 120, 62, ${0.55 + 0.2 * Math.sin(time * 3 + side)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= coils; i += 1) {
    const t = i / coils;
    const yy = hy + (fy - hy) * t;
    const xx = hx + (i === 0 ? 0 : i === coils ? side * 3 : (i % 2 === 0 ? -7 : 7));
    if (i === 0) ctx.moveTo(xx, yy);
    else ctx.lineTo(xx, yy);
  }
  ctx.stroke();
  // Foot pad.
  fillRound(ctx, -18 + side * 3, fy - 2, 36, 12, 4, linearGradient(ctx, 0, fy, 0, fy + 12, [[0, '#6b6156'], [1, '#241f1b']]));
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 1.4;
  roundPath(ctx, -18 + side * 3, fy - 2, 36, 12, 4);
  ctx.stroke();
  ctx.fillStyle = '#e08a44';
  ctx.fillRect(-18 + side * 3 + 4, fy + 4, 28, 2);
  ctx.restore();
}

/** A chain of links along a curve: the whip. */
function chain(ctx, x0, y0, x1, y1, bend, links, heat) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < links; i += 1) {
    const t = i / (links - 1);
    const mx = (x0 + x1) / 2 + bend;
    const my = (y0 + y1) / 2 - 40;
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
    const tx = 2 * (1 - t) * (mx - x0) + 2 * t * (x1 - mx);
    const ty = 2 * (1 - t) * (my - y0) + 2 * t * (y1 - my);
    const ang = Math.atan2(ty, tx);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + (i % 2 ? Math.PI / 2 : 0));
    ctx.strokeStyle = 'rgba(28, 20, 16, 0.95)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(${180 + heat * 60}, ${120 + heat * 50}, 70, 0.85)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** Smoke and fire off the stack: grime in phase 1, flame in phase 2. */
function stack(ctx, phase, time, seed) {
  ctx.save();
  for (let i = 0; i < 7; i += 1) {
    const t = ((time * (0.5 + i * 0.06) + i * 0.17 + seed) % 1);
    const y = -78 - t * 78;
    const x = 26 + Math.sin(time * 1.4 + i) * 12 + t * 16;
    const r = 8 + t * 20;
    if (phase >= 2) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255, 190, 90, ${(1 - t) * 0.5})`);
      g.addColorStop(0.5, `rgba(255, 110, 40, ${(1 - t) * 0.3})`);
      g.addColorStop(1, 'rgba(80, 20, 6, 0)');
      ctx.fillStyle = g;
    } else {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(74, 70, 66, ${(1 - t) * 0.42})`);
      g.addColorStop(1, 'rgba(40, 38, 36, 0)');
      ctx.fillStyle = g;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw the Titan. `boss` carries x, y (floor point), phase (1|2), pose, poseT (0..1 within the
 * pose), z (air height while jumping), aim, health ratio and seed.
 */
export function drawBoss(ctx, boss, time) {
  const phase = boss.phase ?? 1;
  const pose = boss.pose ?? 'idle';
  const t = boss.poseT ?? 0;
  const z = boss.z ?? 0;
  const crouch = pose === 'windup' ? t : pose === 'slam' ? 0.7 : 0;
  const breathe = Math.sin(time * (phase >= 2 ? 3.4 : 1.9)) * 2.4;

  ctx.save();
  ctx.translate(boss.x, boss.y - z);
  ctx.scale(S, S);
  // The spring legs reach 74 units below the hips; lift the whole rig so the feet stand on boss.y.
  ctx.translate(0, -74);

  // Ground shadow stays on the floor while the body is in the air.
  ctx.save();
  ctx.globalAlpha = Math.max(0.15, 0.55 - z * 0.004);
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.beginPath();
  ctx.ellipse(0, (z / S) + 74, 74, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.translate(0, crouch * 10 + breathe * 0.4);

  // Legs, splayed wide: the frame the body sits on.
  springLeg(ctx, -1, crouch, time);
  springLeg(ctx, 1, crouch, time);

  // ---- TORSO: a welded stack of jagged plates.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-52, -34);
  ctx.lineTo(-42, -74);
  ctx.lineTo(-18, -86);
  ctx.lineTo(10, -82);
  ctx.lineTo(38, -88);
  ctx.lineTo(52, -58);
  ctx.lineTo(46, -20);
  ctx.lineTo(30, -4);
  ctx.lineTo(-12, -2);
  ctx.lineTo(-40, -10);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -52, -86, 52, -2, [[0, '#6e6252'], [0.3, '#4a4238'], [0.68, '#332c25'], [1, '#1c1815']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8, 6, 5, 0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Jagged scrap plates bolted over the hide, each with its own worn tone.
  const plates = [
    [-46, -70, 30, 22, -0.2, '#7a6a54'],
    [-6, -78, 34, 20, 0.08, '#5e5142'],
    [22, -72, 26, 24, -0.12, '#857458'],
    [-40, -40, 34, 26, 0.16, '#665847'],
    [6, -46, 40, 30, -0.05, '#544a3e'],
    [26, -34, 22, 22, 0.3, '#75644c'],
  ];
  for (const [px, py, w, h, rot, tone] of plates) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    fillRound(ctx, 0, 0, w, h, 3, linearGradient(ctx, 0, 0, w, h, [[0, tone], [1, '#211c18']]));
    ctx.strokeStyle = 'rgba(6, 4, 3, 0.8)';
    ctx.lineWidth = 1.2;
    roundPath(ctx, 0, 0, w, h, 3);
    ctx.stroke();
    bolt(ctx, 4, 4, 1.9, '#b6a58c', '#2a231c');
    bolt(ctx, w - 4, h - 4, 1.9, '#b6a58c', '#2a231c');
    ctx.restore();
  }
  // Panel seam across the chest and a rivet line.
  ctx.strokeStyle = 'rgba(20, 15, 12, 0.7)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-44, -58);
  ctx.lineTo(44, -54);
  ctx.stroke();
  rust(ctx, -50, -80, 100, 76, boss.seed ?? 0.5, 9);

  // Rim light down the left shoulder: separates the hulk from the dark yard.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255, 214, 168, 0.42)';
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-50, -30);
  ctx.lineTo(-42, -72);
  ctx.lineTo(-20, -85);
  ctx.lineTo(4, -81);
  ctx.stroke();
  ctx.restore();

  // Furnace door: an iron hatch, its grille alive with heat.
  fillRound(ctx, -20, -40, 40, 34, 5, linearGradient(ctx, -20, -40, 20, -6, [[0, '#3b332c'], [1, '#151210']]));
  ctx.strokeStyle = 'rgba(255, 140, 60, 0.5)';
  ctx.lineWidth = 1.6;
  roundPath(ctx, -20, -40, 40, 34, 5);
  ctx.stroke();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const heat = ctx.createRadialGradient(0, -23, 1, 0, -23, 34);
  heat.addColorStop(0, `rgba(255, 240, 190, ${phase >= 2 ? 1 : 0.86})`);
  heat.addColorStop(0.4, `rgba(255, 138, 52, ${phase >= 2 ? 0.85 : 0.62})`);
  heat.addColorStop(1, 'rgba(140, 26, 0, 0)');
  ctx.fillStyle = heat;
  ctx.beginPath();
  ctx.arc(0, -23, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = 'rgba(24, 18, 14, 0.9)';
    ctx.fillRect(-16, -36 + i * 8, 32, 3);
  }
  furnaceCracks(ctx, phase, time);

  // ---- HEAD: a squat furnace-mouth under an iron hood, two eyes burning in the grate.
  ctx.save();
  ctx.translate(0, -96);
  fillRound(ctx, -24, -16, 48, 26, 6, linearGradient(ctx, 0, -16, 0, 10, [[0, '#5c5044'], [1, '#211b16']]));
  ctx.strokeStyle = 'rgba(6, 4, 3, 0.9)';
  ctx.lineWidth = 1.8;
  roundPath(ctx, -24, -16, 48, 26, 6);
  ctx.stroke();
  // Hood / brow plate, angled into a scowl.
  ctx.beginPath();
  ctx.moveTo(-26, -14);
  ctx.lineTo(-14, -26);
  ctx.lineTo(18, -24);
  ctx.lineTo(26, -12);
  ctx.lineTo(20, -8);
  ctx.lineTo(-20, -9);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, 0, -26, 0, -8, [[0, '#8a7860'], [1, '#2c241c']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6,4,3,0.85)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Eye sockets with furnace light.
  for (const ex of [-9, 9]) {
    ctx.save();
    ctx.fillStyle = '#0d0806';
    roundPath(ctx, ex - 7, -6, 14, 7, 3);
    ctx.fill();
    ctx.shadowColor = 'rgba(255, 120, 40, 0.95)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = phase >= 2 ? '#ffb04a' : '#ff7a2e';
    roundPath(ctx, ex - 5, -4.4, 10, 4.2, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 246, 220, 0.95)';
    ctx.fillRect(ex - 2, -3.4, 4, 1.6);
    ctx.restore();
  }
  // Grille teeth: the mouth.
  ctx.fillStyle = 'rgba(16, 10, 8, 0.9)';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(-16 + i * 7, 3, 4, 7);
  // Stack, welded on the shoulder.
  ctx.fillStyle = linearGradient(ctx, 22, -34, 34, -8, [[0, '#4c4038'], [1, '#191411']]);
  ctx.fillRect(22, -36, 13, 22);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(22, -36, 13, 3);
  ctx.restore();
  ctx.restore();

  // ---- ARMS: left a scrap hammer, right the chain whip drum.
  // Left arm (screen left), hangs low.
  ctx.save();
  ctx.translate(-50, -58);
  ctx.rotate(0.34 + Math.sin(time * 1.6) * 0.04);
  fillRound(ctx, 0, 0, 16, 44, 8, linearGradient(ctx, 0, 0, 16, 0, [[0, '#6c5f4e'], [1, '#241e18']]));
  ctx.save();
  ctx.translate(6, 44);
  ctx.rotate(0.2);
  fillRound(ctx, -7, 0, 14, 18, 4, '#3a3129');
  // Hammer head: a block of rail.
  fillRound(ctx, -22, 16, 44, 22, 4, linearGradient(ctx, -22, 16, 22, 38, [[0, '#8b7d67'], [0.5, '#4e4438'], [1, '#221c17']]));
  ctx.strokeStyle = 'rgba(6,4,3,0.85)';
  ctx.lineWidth = 1.6;
  roundPath(ctx, -22, 16, 44, 22, 4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(-16 + i * 13, 16, 2, 22);
  ctx.restore();
  ctx.restore();

  // Right arm: the whip drum, and the chain itself when it swings.
  const shoulderX = 50;
  const shoulderY = -58;
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  const drumAngle = pose === 'whip' ? -1.2 + t * 2.4 : 0.2 + Math.sin(time * 1.4) * 0.1;
  ctx.rotate(drumAngle);
  fillRound(ctx, 0, -9, 34, 18, 8, linearGradient(ctx, 0, -9, 0, 9, [[0, '#7a6a55'], [1, '#241d17']]));
  ctx.strokeStyle = 'rgba(6,4,3,0.9)';
  ctx.lineWidth = 1.5;
  roundPath(ctx, 0, -9, 34, 18, 8);
  ctx.stroke();
  // Drum face with teeth.
  ctx.beginPath();
  ctx.arc(30, 0, 9, 0, Math.PI * 2);
  ctx.fillStyle = linearGradient(ctx, 21, -9, 39, 9, [[0, '#a89170'], [1, '#3a2f24']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.fillStyle = '#1a1410';
    ctx.fillRect(30 + Math.cos(a) * 8 - 1, Math.sin(a) * 8 - 1, 2, 2);
  }
  ctx.restore();

  // The chain: coiled at rest, a long burning arc mid-whip.
  const handX = shoulderX + 30;
  const handY = shoulderY + 4;
  if (pose === 'whip' || pose === 'windup') {
    const swing = pose === 'whip' ? t : 0;
    const start = -2.5 + swing * 3.6;
    const len = 120;
    const ex = handX + Math.cos(start) * len;
    const ey = handY + Math.sin(start) * len * 0.55;
    chain(ctx, handX, handY, ex, ey, Math.sin(start) * 34, 13, phase >= 2 ? 1 : 0.6);
    // Fire along the arc.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fg = ctx.createRadialGradient(ex, ey, 0, ex, ey, 34);
    fg.addColorStop(0, `rgba(255, 226, 160, ${0.72 * (phase >= 2 ? 1 : 0.7)})`);
    fg.addColorStop(0.45, 'rgba(255, 120, 40, 0.4)');
    fg.addColorStop(1, 'rgba(120, 20, 0, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(ex, ey, 34, 0, Math.PI * 2);
    ctx.fill();
    // Hooked weight on the end.
    ctx.strokeStyle = 'rgba(40, 30, 24, 0.95)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(ex, ey, 10, 0.4, 4.2);
    ctx.stroke();
    ctx.restore();
  } else {
    // Coiled on the drum at rest.
    for (let i = 0; i < 3; i += 1) {
      ctx.strokeStyle = 'rgba(52, 40, 30, 0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(handX + 4, handY + 8 + i * 3, 14 - i * 3, 6, 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Smoke off the stack (already in head space) and embers in phase 2.
  ctx.save();
  ctx.translate(28, -140);
  stack(ctx, phase, time, boss.seed ?? 0.4);
  ctx.restore();

  // Damage flash.
  if (boss.hitFlash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255, 190, 140, ${Math.min(0.5, boss.hitFlash * 2)})`;
    ctx.beginPath();
    ctx.ellipse(0, -46, 58, 50, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The telegraph the player reads before a move lands: a ground ring at the target. */
export function drawBossTelegraph(ctx, boss, time) {
  if (!boss.telegraph) return;
  const { x, y, radius, kind } = boss.telegraph;
  const t = boss.telegraph.t;
  const pulse = 0.55 + Math.sin(time * 12) * 0.25;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const colour = kind === 'slam' ? '255, 120, 60' : kind === 'oil' ? '180, 220, 90' : '255, 170, 70';
  ctx.strokeStyle = `rgba(${colour}, ${0.35 + t * 0.5 * pulse})`;
  ctx.lineWidth = 2 + t * 3;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * (0.35 + t * 0.65), radius * (0.35 + t * 0.65) * 0.55, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Filled approach zone, brightest at the end of the wind-up.
  ctx.fillStyle = `rgba(${colour}, ${0.05 + t * 0.10})`;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * (0.35 + t * 0.65), radius * (0.35 + t * 0.65) * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Oil on the floor: dark glossy pools with a sick green sheen, drawn under everything. */
export function drawOil(ctx, slick, time) {
  ctx.save();
  ctx.translate(slick.x, slick.y);
  ctx.rotate(slick.rot);
  const fade = Math.min(1, slick.life / 0.8);
  ctx.globalAlpha = fade;
  for (const [ox, oy, rx, ry] of slick.lobes) {
    ctx.beginPath();
    ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(6, 8, 6, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(150, 170, 90, 0.14)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // Sheen: a slow rainbow smear.
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 56);
  g.addColorStop(0, `rgba(90, 140, 80, ${0.10 + Math.sin(time * 2 + slick.rot) * 0.03})`);
  g.addColorStop(0.6, 'rgba(50, 90, 120, 0.05)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, 56, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
