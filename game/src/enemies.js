// The yard's machines. Each one is built from the same parts — plates, joints, a glowing eye — in a
// different arrangement, so the silhouettes stay distinct when several are on screen at once.
// Gate 1 ships the two that establish the language: the Rust Runner crawler and the Scrap Drone.
// Gate 2 adds the Slag Brute and the Scrap Titan boss.
import { between, intBetween } from './random.js';
import { bolt, fillRound, linearGradient, roundPath } from './paint.js';
import { ENEMY, BOSS } from './config.js';

/** A four-legged crawler: wedge body, front plough, legs that scuttle, two orange eyes. */
function rustRunner(ctx, enemy, time) {
  const s = ENEMY.runner.scale;
  ctx.save();
  ctx.scale(s, s);
  const stride = Math.sin(time * 7 + enemy.seed * 6);
  const bob = Math.sin(time * 7 + enemy.seed * 6) * 0.9;
  ctx.save();
  // Legs: two per side, angled out, each with a knee and a clawed foot.
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i += 1) {
      const phase = stride * (i === 0 ? 1 : -1) * side;
      const hipX = side * 8 + (i === 0 ? -3 : 3);
      const hipY = -2 + i * 7;
      const kneeX = hipX + side * (11 + phase * 1.6);
      const kneeY = hipY - 3 + phase * 2.2;
      const footX = kneeX + side * 7;
      const footY = kneeY + 6 + phase * 1.4;
      ctx.strokeStyle = '#241610';
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.strokeStyle = '#7a4628';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.fillStyle = '#3a2417';
      ctx.beginPath();
      ctx.arc(footX, footY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Body: a rusted wedge narrowing at the back, plough blade at the front.
  ctx.translate(0, bob);
  ctx.beginPath();
  ctx.moveTo(-17, -6);
  ctx.lineTo(-9, -12);
  ctx.lineTo(7, -11);
  ctx.lineTo(19, -4);
  ctx.lineTo(19, 6);
  ctx.lineTo(6, 12);
  ctx.lineTo(-10, 11);
  ctx.lineTo(-17, 5);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -17, -12, 19, 12, [[0, '#c0764a'], [0.45, '#8e4a27'], [1, '#3d1f11']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8, 5, 3, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Front plough: a bright sharpened edge.
  ctx.beginPath();
  ctx.moveTo(19, -4);
  ctx.lineTo(27, 1);
  ctx.lineTo(19, 6);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, 19, -4, 27, 6, [[0, '#d9cbb6'], [1, '#6c5b45']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8, 5, 3, 0.8)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Back plate seams and vents.
  ctx.strokeStyle = 'rgba(30, 14, 7, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-8, -10);
  ctx.lineTo(-6, 10);
  ctx.moveTo(2, -11);
  ctx.lineTo(4, 11);
  ctx.stroke();
  ctx.fillStyle = 'rgba(16, 8, 4, 0.75)';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(-14 + i * 3.4, 2.4, 2, 5.4);
  // Exhaust vents on the back, breathing a thin orange heat.
  ctx.fillStyle = 'rgba(255, 110, 50, 0.35)';
  ctx.fillRect(-18, -4, 3, 8);
  bolt(ctx, 9, -6, 1.6, '#c08a62', '#3a2416');
  bolt(ctx, 9, 6, 1.6, '#c08a62', '#3a2416');
  // Eyes: two hot orange lamps in a dark socket, with a glow that leaks onto the shell.
  ctx.save();
  ctx.shadowColor = 'rgba(255, 110, 50, 0.9)';
  ctx.shadowBlur = 8;
  for (const ex of [12, 16.5]) {
    ctx.fillStyle = '#ffb066';
    roundPath(ctx, ex - 1.6, -3.2, 3.2, 2.6, 1.3);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255, 240, 220, 0.9)';
  for (const ex of [12, 16.5]) ctx.fillRect(ex - 0.6, -2.5, 1.2, 1.2);
  ctx.restore();
  ctx.restore();
}

/** A floating drone: angular frame, hover ring, one red targeting eye, a stubby launcher. */
function scrapDrone(ctx, enemy, time) {
  const s = ENEMY.drone.scale;
  ctx.save();
  ctx.scale(s, s);
  const hover = Math.sin(time * 2.2 + enemy.seed * 9) * 2.4 / s;
  ctx.save();
  ctx.translate(0, -10 + hover);
  // Rotor arms and blur discs.
  ctx.strokeStyle = '#2b333a';
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 8, 0);
    ctx.lineTo(side * 20, -4);
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.22 + Math.sin(time * 24 + side) * 0.05;
    ctx.fillStyle = '#9fb3bd';
    ctx.beginPath();
    ctx.ellipse(side * 21, -6, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Hull: a hexagonal plate with a dark belly.
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * 13;
    const y = Math.sin(a) * 9;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -13, -10, 13, 9, [[0, '#5b6670'], [0.5, '#333d45'], [1, '#161c21']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(5, 8, 10, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Shoulder plates catch the lamp.
  ctx.fillStyle = 'rgba(190, 210, 220, 0.22)';
  ctx.fillRect(-9, -8, 12, 2);
  // Targeting eye: a red lens in a housing.
  ctx.fillStyle = '#11161a';
  ctx.beginPath();
  ctx.arc(3, 0, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.shadowColor = 'rgba(255, 70, 50, 0.95)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.arc(3, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255, 226, 210, 0.9)';
  ctx.beginPath();
  ctx.arc(3.6, -0.6, 1.1, 0, Math.PI * 2);
  ctx.fill();
  // Launcher stub under the nose.
  fillRound(ctx, 9, 4, 12, 4, 2, '#3c464e');
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(19, 5, 2, 2);
  ctx.restore();
  // A thin shadow on the floor, far below the drone: it hovers.
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** The Slag Brute: a runner grown fat on scrap, plated, with two stacks and a slag-crusted back. */
function slagBrute(ctx, enemy, time) {
  const s = ENEMY.brute.scale;
  ctx.save();
  ctx.scale(s, s);
  const stride = Math.sin(time * 5 + enemy.seed * 6);
  // Heavier leg pair behind the body.
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i += 1) {
      const phase = stride * (i === 0 ? 1 : -1) * side;
      const hipX = side * 10 + (i === 0 ? -3 : 3);
      const hipY = -2 + i * 8;
      ctx.strokeStyle = '#241610';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(hipX + side * (13 + phase * 1.4), hipY - 2 + phase * 2);
      ctx.lineTo(hipX + side * 19, hipY + 9 + phase);
      ctx.stroke();
      ctx.strokeStyle = '#7a4628';
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }
  }
  // Body: a wide cauldron of plate with slag drips off the belly.
  ctx.beginPath();
  ctx.moveTo(-22, -9);
  ctx.lineTo(-13, -17);
  ctx.lineTo(10, -16);
  ctx.lineTo(23, -7);
  ctx.lineTo(22, 8);
  ctx.lineTo(8, 15);
  ctx.lineTo(-13, 14);
  ctx.lineTo(-22, 5);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -22, -17, 23, 15, [[0, '#b3703f'], [0.45, '#7c3f1f'], [1, '#31180c']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8, 5, 3, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Welded slabs.
  ctx.fillStyle = 'rgba(40, 34, 30, 0.85)';
  ctx.fillRect(-16, -14, 12, 7);
  ctx.fillRect(4, 3, 13, 8);
  ctx.strokeStyle = 'rgba(190, 170, 150, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-16, -14, 12, 7);
  // Slag drips.
  ctx.fillStyle = 'rgba(90, 44, 22, 0.9)';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(-10 + i * 9, 15, 3.2, 5.4, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Two stacks breathing heat, and the furnace under the brow.
  for (const sx of [-9, 6]) {
    ctx.fillStyle = '#2b211a';
    ctx.fillRect(sx, -24, 5, 10);
    ctx.fillStyle = 'rgba(255, 110, 50, 0.5)';
    ctx.fillRect(sx + 1, -24, 3, 2);
  }
  // Eyes: three hot slits in an iron brow.
  ctx.save();
  ctx.shadowColor = 'rgba(255, 110, 50, 0.9)';
  ctx.shadowBlur = 9;
  ctx.fillStyle = '#ffb066';
  roundPath(ctx, 6, -6, 12, 3.4, 1.6);
  ctx.fill();
  roundPath(ctx, 6, 0, 8, 2.6, 1.2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** Draw an enemy at its world position, turned to its heading. */
export function drawEnemy(ctx, enemy, time) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  if (enemy.kind === 'runner') {
    ctx.rotate(enemy.heading);
    rustRunner(ctx, enemy, time);
  } else if (enemy.kind === 'brute') {
    ctx.rotate(enemy.heading);
    slagBrute(ctx, enemy, time);
  } else {
    scrapDrone(ctx, enemy, time);
  }
  ctx.restore();
}

/** Two little health pips above a damaged machine: the only bar Gate 1 needs. */
export function drawEnemyPips(ctx, enemy) {
  const full = enemy.health;
  const max = enemy.maxHealth;
  if (full >= max) return;
  const w = 5;
  const gap = 2.6;
  const total = max * w + (max - 1) * gap;
  let x = enemy.x - total / 2;
  const y = enemy.y - 40;
  for (let i = 0; i < max; i += 1) {
    ctx.fillStyle = i < full ? '#ff8a5c' : 'rgba(20, 22, 24, 0.8)';
    roundPath(ctx, x, y, w, 3.4, 1);
    ctx.fill();
    x += w + gap;
  }
}

