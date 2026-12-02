// The machines of the Dead Yard: conveyor, pipes, container, crates, barrels, a dead robot arm,
// scrap heaps and beams. They are painted once into the arena's ground layer, in the margin around
// the play lane (half of each is cut off by the camera, as if the yard goes on past the frame), so
// they give the arena depth without ever sitting under a fight.
import { PALETTE } from './config.js';
import { between, intBetween, pick, polar } from './random.js';
import { bolt, fillRound, groundShadow, hazardBand, linearGradient, roundPath, stencil } from './paint.js';

/** Rust streaks running down a painted steel face. */
function rustStreaks(ctx, x, y, w, h, random, count = 5) {
  for (let i = 0; i < count; i += 1) {
    const sx = x + between(random, 0, w);
    const len = between(random, h * 0.2, h * 0.85);
    const grad = ctx.createLinearGradient(sx, y, sx, y + len);
    grad.addColorStop(0, 'rgba(120, 62, 30, 0.42)');
    grad.addColorStop(0.5, 'rgba(92, 48, 24, 0.2)');
    grad.addColorStop(1, 'rgba(70, 38, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, y, between(random, 1.4, 4.2), len);
  }
}

/** A ribbed steel container, seen from above at a slight angle: lid, ribs, corrugated side. */
function container(ctx, random, x, y, w, h, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  groundShadow(ctx, 10, 14, w * 0.62, h * 0.4, 0.55);
  // Body
  fillRound(ctx, 0, 0, w, h, 6, linearGradient(ctx, 0, 0, w, h, [[0, '#2f4652'], [0.5, '#233541'], [1, '#16232c']]));
  // Corrugation
  ctx.save();
  roundPath(ctx, 0, 0, w, h, 6);
  ctx.clip();
  for (let i = 8; i < w - 4; i += 11) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(i, 0, 3, h);
    ctx.fillStyle = 'rgba(150, 180, 194, 0.06)';
    ctx.fillRect(i + 3, 0, 2, h);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, h * 0.55, w, 4);
  ctx.restore();
  // Lid rails and lock bars
  ctx.fillStyle = 'rgba(12, 18, 23, 0.55)';
  ctx.fillRect(6, h * 0.18, w - 12, 5);
  for (const bx of [w * 0.22, w * 0.66]) {
    fillRound(ctx, bx, h * 0.12, 10, h * 0.72, 3, linearGradient(ctx, bx, 0, bx + 10, 0, [[0, '#5f707c'], [1, '#2a3741']]));
    bolt(ctx, bx + 5, h * 0.16, 3);
    bolt(ctx, bx + 5, h * 0.82, 3);
  }
  // Warning placard
  ctx.save();
  ctx.translate(w * 0.44, h * 0.28);
  ctx.fillStyle = 'rgba(20, 24, 26, 0.85)';
  ctx.fillRect(0, 0, 42, 20);
  hazardBand(ctx, 0, 0, 42, 5, 5, 0.25);
  stencil(ctx, 'MK-7', 21, 16, 10, 'rgba(220, 190, 120, 0.65)', 2, 'center');
  ctx.restore();
  rustStreaks(ctx, 0, 0, w, h, random, 7);
  // Rim light along the top and left edges
  ctx.strokeStyle = 'rgba(168, 200, 214, 0.3)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(4, 1.5);
  ctx.lineTo(w - 6, 1.5);
  ctx.stroke();
  ctx.restore();
}

/** A stack of crates, each turned a few degrees off the last. */
function crates(ctx, random, x, y, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const boxes = [
    { bx: 0, by: 26, w: 86, h: 62, r: -0.04 },
    { bx: 14, by: -34, w: 66, h: 54, r: 0.07 },
    { bx: -6, by: -86, w: 54, h: 44, r: -0.1 },
  ];
  for (const box of boxes) {
    ctx.save();
    ctx.translate(box.bx, box.by);
    ctx.rotate(box.r);
    groundShadow(ctx, 6, box.h * 0.55, box.w * 0.6, 10, 0.45);
    fillRound(ctx, 0, 0, box.w, box.h, 4, linearGradient(ctx, 0, 0, box.w, box.h, [[0, '#4a5a63'], [0.55, '#33424c'], [1, '#202b33']]));
    // Plank seams
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.lineWidth = 1.4;
    for (let py = 12; py < box.h; py += 16) {
      ctx.beginPath();
      ctx.moveTo(3, py);
      ctx.lineTo(box.w - 3, py);
      ctx.stroke();
    }
    // Corner brackets
    ctx.strokeStyle = 'rgba(150, 170, 182, 0.35)';
    ctx.lineWidth = 2;
    for (const [cx, cy, dx, dy] of [[4, 4, 1, 1], [box.w - 4, 4, -1, 1], [4, box.h - 4, 1, -1], [box.w - 4, box.h - 4, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 12, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * 12);
      ctx.stroke();
    }
    rustStreaks(ctx, 2, 2, box.w - 4, box.h - 4, random, 3);
    stencil(ctx, 'SALVAGE', box.w / 2, box.h * 0.55, 9, 'rgba(210, 200, 170, 0.28)', 3, 'center');
    ctx.restore();
  }
  ctx.restore();
}

/** A hazard barrel with its bands, lid and every dent it earned. */
function barrel(ctx, random, x, y, r, tone) {
  ctx.save();
  ctx.translate(x, y);
  groundShadow(ctx, 5, r * 0.85, r * 1.15, r * 0.5, 0.5);
  // Body
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = linearGradient(ctx, -r, -r, r, r, [[0, tone.light], [0.45, tone.body], [1, tone.dark]]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Hoops
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.lineWidth = 2.4;
  for (const rr of [r * 0.78, r * 0.52]) {
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Lid: inner disc, bung, worn paint
  ctx.beginPath();
  ctx.arc(-r * 0.06, -r * 0.06, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = linearGradient(ctx, -r * 0.6, -r * 0.6, r * 0.4, r * 0.4, [[0, tone.lid], [1, tone.dark]]);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.22, -r * 0.24, r * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 14, 17, 0.8)';
  ctx.fill();
  // Hazard wedge on the rim
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.2, 1.5);
  ctx.arc(0, 0, r * 0.7, 1.5, 0.2, true);
  ctx.closePath();
  ctx.clip();
  hazardBand(ctx, -r, -r, r * 2, r * 2, 6, 0.55);
  ctx.restore();
  // Highlight arc: the sodium lamp catching the rim
  ctx.strokeStyle = 'rgba(255, 210, 150, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r - 2.2, Math.PI * 1.05, Math.PI * 1.62);
  ctx.stroke();
  ctx.restore();
}

/** A heap of scrap: gears, plates, bolts, pipe offcuts and one bright copper coil. */
function scrapHeap(ctx, random, x, y, spread, pieces) {
  ctx.save();
  ctx.translate(x, y);
  groundShadow(ctx, 4, 8, spread, spread * 0.55, 0.5);
  for (let i = 0; i < pieces; i += 1) {
    const p = polar(0, 0, Math.sqrt(random()) * spread * 0.85, random() * Math.PI * 2);
    const kind = pick(random, ['gear', 'plate', 'bolt', 'pipe', 'gear']);
    const size = between(random, 6, 15);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(between(random, 0, Math.PI * 2));
    const shade = between(random, 0.35, 1);
    if (kind === 'gear') {
      ctx.fillStyle = `rgba(${Math.round(120 * shade)}, ${Math.round(78 * shade)}, ${Math.round(44 * shade)}, 0.95)`;
      const teeth = intBetween(random, 8, 12);
      ctx.beginPath();
      for (let t = 0; t < teeth * 2; t += 1) {
        const a = (t / (teeth * 2)) * Math.PI * 2;
        const rr = t % 2 === 0 ? size : size * 0.74;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8, 11, 14, 0.85)';
      ctx.fill();
    } else if (kind === 'plate') {
      ctx.fillStyle = `rgba(${Math.round(96 * shade)}, ${Math.round(106 * shade)}, ${Math.round(116 * shade)}, 0.9)`;
      ctx.fillRect(-size, -size * 0.32, size * 2, size * 0.64);
      ctx.strokeStyle = 'rgba(200, 220, 230, 0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-size, -size * 0.32, size * 2, size * 0.64);
    } else if (kind === 'bolt') {
      bolt(ctx, 0, 0, size * 0.55, '#7d868f', '#232a31');
    } else {
      ctx.strokeStyle = 'rgba(140, 96, 62, 0.9)';
      ctx.lineWidth = size * 0.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.lineTo(size, 0);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** The conveyor: slats, rollers, side rails, a drive housing and loose parts riding it. */
function conveyor(ctx, random, x, y, w, h) {
  ctx.save();
  ctx.translate(x, y);
  groundShadow(ctx, w * 0.55, h * 0.5, w * 0.7, h * 0.55, 0.5);
  // Frame
  fillRound(ctx, 0, 0, w, h, 7, linearGradient(ctx, 0, 0, w, 0, [[0, '#38434c'], [0.5, '#242d35'], [1, '#141a20']]));
  // Belt bed
  ctx.save();
  roundPath(ctx, 12, 20, w - 24, h - 40, 5);
  ctx.clip();
  ctx.fillStyle = '#0d1216';
  ctx.fillRect(0, 0, w, h);
  for (let sy = 22; sy < h - 20; sy += 15) {
    ctx.fillStyle = 'rgba(58, 68, 76, 0.85)';
    ctx.fillRect(12, sy, w - 24, 9);
    ctx.fillStyle = 'rgba(150, 170, 182, 0.12)';
    ctx.fillRect(12, sy, w - 24, 2);
  }
  // Rollers at the ends
  for (const ry of [26, h - 26]) {
    ctx.fillStyle = '#39434c';
    ctx.beginPath();
    ctx.arc(w / 2, ry, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.stroke();
  }
  ctx.restore();
  // Side rails with a rim light
  for (const rx of [4, w - 14]) {
    fillRound(ctx, rx, 4, 10, h - 8, 4, linearGradient(ctx, rx, 0, rx + 10, 0, [[0, '#5c6b76'], [1, '#2a343d']]));
  }
  // Drive housing at the top end
  fillRound(ctx, 6, -18, w - 12, 30, 5, linearGradient(ctx, 0, -18, 0, 12, [[0, '#48555f'], [1, '#20282f']]));
  ctx.strokeStyle = 'rgba(190, 215, 226, 0.2)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(9, -15, w - 18, 24);
  hazardBand(ctx, 10, -12, w - 20, 6, 6, 0.5);
  rustStreaks(ctx, 0, 0, w, h, random, 6);
  ctx.restore();
}

/** A run of industrial pipe with flanges and a valve, hugging the top wall. */
function pipeRun(ctx, random, x, y, length, radius) {
  ctx.save();
  ctx.translate(x, y);
  groundShadow(ctx, length / 2, radius + 8, length * 0.55, radius + 4, 0.45);
  for (let i = 0; i < 2; i += 1) {
    const oy = i * (radius * 2.3);
    ctx.fillStyle = linearGradient(ctx, 0, oy, 0, oy + radius * 2, [[0, '#6d7a84'], [0.32, '#3c474f'], [1, '#1c242a']]);
    roundPath(ctx, 0, oy, length, radius * 2, radius);
    ctx.fill();
    ctx.fillStyle = 'rgba(210, 230, 238, 0.22)';
    ctx.fillRect(6, oy + radius * 0.42, length - 12, 2.2);
    // Flanges
    for (let fx = 40; fx < length; fx += 128) {
      ctx.fillStyle = '#4a555e';
      ctx.fillRect(fx, oy - 3, 12, radius * 2 + 6);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(fx, oy - 3, 12, radius * 2 + 6);
      bolt(ctx, fx + 6, oy + 3, 2.6);
      bolt(ctx, fx + 6, oy + radius * 2 - 3, 2.6);
    }
    // Rust collars
    for (let rx = 90; rx < length; rx += 190) {
      ctx.fillStyle = 'rgba(126, 66, 34, 0.55)';
      ctx.fillRect(rx, oy + 1, between(random, 20, 44), radius * 2 - 2);
    }
  }
  // Valve wheel on the lower pipe
  const vx = length * 0.62;
  ctx.save();
  ctx.translate(vx, radius * 2.3 + radius);
  ctx.strokeStyle = '#8b2f22';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(-Math.cos(a) * 12, -Math.sin(a) * 12);
    ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/** A decommissioned robot arm folded over its base: joints, hoses, gripper. */
function robotArm(ctx, random, x, y, flip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  groundShadow(ctx, -26, 18, 60, 26, 0.5);
  // Base drum
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fillStyle = linearGradient(ctx, -26, -26, 26, 26, [[0, '#4c5a64'], [0.5, '#2a343c'], [1, '#151c22']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  hazardBand(ctx, -26, -6, 52, 9, 7, 0.55);
  bolt(ctx, -17, -17, 3.4);
  bolt(ctx, 17, 17, 3.4);
  // Lower segment
  ctx.save();
  ctx.rotate(-0.95);
  fillRound(ctx, 0, -11, 62, 22, 9, linearGradient(ctx, 0, -11, 0, 11, [[0, '#7b8894'], [0.4, '#4b5761'], [1, '#232c33']]));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(14, -11, 5, 22);
  ctx.restore();
  // Elbow joint at the end of the lower segment
  const ex = Math.cos(-0.95) * 60;
  const ey = Math.sin(-0.95) * 60;
  ctx.beginPath();
  ctx.arc(ex, ey, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#39434c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.stroke();
  // Upper segment and gripper
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(-2.25);
  fillRound(ctx, 0, -8, 52, 16, 7, linearGradient(ctx, 0, -8, 0, 8, [[0, '#6a7681'], [0.5, '#3f4a53'], [1, '#1d252b']]));
  ctx.strokeStyle = 'rgba(190, 210, 220, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(6, -5);
  ctx.lineTo(44, -5);
  ctx.stroke();
  // Gripper claws
  ctx.strokeStyle = '#8a5c33';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(50, -3);
  ctx.lineTo(64, -10);
  ctx.moveTo(50, 3);
  ctx.lineTo(64, 10);
  ctx.stroke();
  // Hoses draped from the joint
  ctx.strokeStyle = 'rgba(28, 32, 34, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(6, 8);
  ctx.bezierCurveTo(2, 34, -20, 44, -40, 40);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(150, 96, 52, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/** A dead power unit: vents, warning label and a cold cyan conduit still faintly alive. */
function powerUnit(ctx, random, x, y, w, h) {
  ctx.save();
  ctx.translate(x, y);
  groundShadow(ctx, w * 0.5, h * 0.6, w * 0.62, h * 0.4, 0.5);
  fillRound(ctx, 0, 0, w, h, 5, linearGradient(ctx, 0, 0, w, h, [[0, '#40505a'], [0.6, '#27333b'], [1, '#151d23']]));
  // Vent grille
  for (let vy = 12; vy < h - 12; vy += 7) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(10, vy, w - 40, 3);
    ctx.fillStyle = 'rgba(170, 195, 206, 0.08)';
    ctx.fillRect(10, vy + 3, w - 40, 1);
  }
  // Conduit and its light
  ctx.strokeStyle = 'rgba(79, 230, 239, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w - 22, 8);
  ctx.lineTo(w - 22, h - 10);
  ctx.stroke();
  ctx.fillStyle = 'rgba(79, 230, 239, 0.28)';
  ctx.fillRect(w - 26, 8, 8, h - 18);
  stencil(ctx, 'HV', w / 2 - 8, h - 10, 11, 'rgba(230, 200, 120, 0.4)', 2);
  rustStreaks(ctx, 4, 4, w - 8, h - 8, random, 4);
  ctx.restore();
}

/** Two I-beams stacked against the wall. */
function beams(ctx, random, x, y) {
  ctx.save();
  ctx.translate(x, y);
  groundShadow(ctx, 20, 46, 90, 26, 0.45);
  for (let i = 0; i < 2; i += 1) {
    ctx.save();
    ctx.translate(i * 16, i * 10);
    ctx.rotate(0.18 + i * 0.05);
    ctx.fillStyle = linearGradient(ctx, 0, 0, 0, 20, [[0, '#5a6670'], [0.5, '#333d45'], [1, '#1a2127']]);
    ctx.fillRect(0, 0, 170, 20);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 8, 170, 3);
    ctx.strokeStyle = 'rgba(200, 220, 230, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, 169, 19);
    rustStreaks(ctx, 0, 0, 170, 20, random, 5);
    ctx.restore();
  }
  ctx.restore();
}

/** A stack of tyres, each ring turned a little: rubber with a dusty sidewall. */
function tyreStack(ctx, random, x, y, r, count) {
  ctx.save();
  ctx.translate(x, y);
  groundShadow(ctx, 4, 6, r * 1.5, r * 0.7, 0.5);
  for (let i = 0; i < count; i += 1) {
    ctx.save();
    ctx.translate(between(random, -2, 2), -i * r * 0.52);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2, true);
    ctx.fillStyle = linearGradient(ctx, -r, -r, r, r, [[0, '#3a3f42'], [0.6, '#23282b'], [1, '#111416']]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Tread blocks on the outer ring.
    ctx.strokeStyle = 'rgba(120, 130, 134, 0.18)';
    ctx.lineWidth = 2;
    for (let t = 0; t < 12; t += 1) {
      const a = (t / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74);
      ctx.lineTo(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** A pallet of stacked plates and offcuts, banded with strap. */
function pallet(ctx, random, x, y, w, h) {
  ctx.save();
  ctx.translate(x, y);
  groundShadow(ctx, w * 0.5, h * 0.6, w * 0.6, h * 0.32, 0.5);
  fillRound(ctx, 0, 0, w, h, 4, linearGradient(ctx, 0, 0, w, h, [[0, '#5c4c38'], [1, '#2a231a']]));
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(4, 6 + i * (h / 4.6), w - 8, 3);
  }
  // Bands.
  ctx.strokeStyle = 'rgba(150, 150, 150, 0.35)';
  ctx.lineWidth = 2;
  for (const bx of [w * 0.24, w * 0.72]) {
    ctx.beginPath();
    ctx.moveTo(bx, 2);
    ctx.lineTo(bx, h - 2);
    ctx.stroke();
  }
  // A gear and a plate riding on top.
  ctx.save();
  ctx.translate(w * 0.4, -8);
  ctx.rotate(-0.3);
  ctx.fillStyle = '#7c5a3a';
  ctx.beginPath();
  for (let t = 0; t < 16; t += 1) {
    const a = (t / 16) * Math.PI * 2;
    const rr = t % 2 === 0 ? 13 : 9;
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (t === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#161c21';
  ctx.fill();
  ctx.restore();
  rustStreaks(ctx, 0, 0, w, h, random, 4);
  ctx.restore();
}

/** A hazard sign on a bent post: chevrons, a warning glyph, dead lamp. */
function sign(ctx, random, x, y, flip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  groundShadow(ctx, 2, 6, 18, 7, 0.5);
  ctx.fillStyle = '#3c444a';
  ctx.fillRect(-2.5, -46, 5, 48);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#1b1f22';
  roundPath(ctx, -26, -78, 52, 34, 3);
  ctx.fill();
  hazardBand(ctx, -26, -78, 52, 6, 5, 0.35);
  stencil(ctx, '!', 0, -52, 18, 'rgba(226, 186, 80, 0.8)', 0, 'center');
  ctx.restore();
}

/** A coil of cable on a spool: the yard's power run. */
function cableCoil(ctx, random, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  groundShadow(ctx, 4, 8, r * 1.3, r * 0.6, 0.5);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = linearGradient(ctx, -r, -r, r, r, [[0, '#2e3336'], [1, '#101315']]);
  ctx.fill();
  for (let i = 1; i <= 4; i += 1) {
    ctx.strokeStyle = `rgba(${90 + i * 8}, ${70 + i * 4}, 40, 0.5)`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.3 + i * 0.16), 0, Math.PI * 2);
    ctx.stroke();
  }
  // Loose end trailing off.
  ctx.strokeStyle = '#1c1f21';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(r * 0.9, 2);
  ctx.quadraticCurveTo(r + 22, 8, r + 34, 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(210, 150, 60, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

/** A welding cart: bottles, a torch on its hook, and a chalked tally on the frame. */
function weldingCart(ctx, random, x, y, flip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  groundShadow(ctx, 6, 6, 44, 16, 0.5);
  // Frame and wheels.
  fillRound(ctx, -34, -46, 52, 44, 4, linearGradient(ctx, -34, -46, 18, -2, [[0, '#4c565e'], [1, '#1c2328']]));
  ctx.fillStyle = '#15191c';
  ctx.beginPath();
  ctx.arc(-24, -2, 7, 0, Math.PI * 2);
  ctx.arc(10, -2, 7, 0, Math.PI * 2);
  ctx.fill();
  // Gas bottles.
  for (const [bx, tone] of [[-26, '#2f6f5a'], [-10, '#6b3326']]) {
    fillRound(ctx, bx, -88, 14, 44, 6, linearGradient(ctx, bx, -88, bx + 14, -44, [[0, tone], [1, '#141a1c']]));
    ctx.fillStyle = 'rgba(220, 240, 235, 0.25)';
    ctx.fillRect(bx + 3, -84, 2.4, 30);
    ctx.fillStyle = '#9aa4aa';
    ctx.fillRect(bx + 4.5, -94, 5, 8);
  }
  // Torch hanging on its hose.
  ctx.strokeStyle = '#1b1f22';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-2, -44);
  ctx.quadraticCurveTo(16, -50, 22, -36);
  ctx.stroke();
  fillRound(ctx, 20, -40, 8, 16, 3, '#6f7a82');
  stencil(ctx, '12', 4, -18, 10, 'rgba(220, 200, 150, 0.35)', 1.5, 'center');
  ctx.restore();
}

/** Every prop, placed in the yard's margin so the centre stays a clean fighting floor. */
export function drawProps(ctx, random) {
  // Left wall: the conveyor running the length of the yard, half out of frame.
  conveyor(ctx, random, -34, 118, 108, 430);
  powerUnit(ctx, random, -26, 566, 96, 96);

  // Top wall: pipe run and its valve.
  pipeRun(ctx, random, 210, -6, 620, 11);

  // Top-right: a container half out of the corner.
  container(ctx, random, 1006, -22, 300, 118, -0.03);

  // Right wall: crates and the dead arm.
  crates(ctx, random, 1198, 330, 0.05);
  robotArm(ctx, random, 1244, 566, 1);

  // Bottom-left: barrels and a scrap heap.
  barrel(ctx, random, 62, 640, 26, { light: '#7d8c62', body: '#4f5c3e', dark: '#1e2417', lid: '#8b9870' });
  barrel(ctx, random, 112, 668, 22, { light: '#a8622f', body: '#7a3f1e', dark: '#2c150a', lid: '#c07a42' });
  barrel(ctx, random, 22, 692, 24, { light: '#5d6f78', body: '#39454d', dark: '#141a1e', lid: '#70838d' });
  scrapHeap(ctx, random, 176, 690, 78, 22);

  // Bottom-right: a second heap and beams.
  scrapHeap(ctx, random, 1032, 686, 92, 26);
  beams(ctx, random, 496, 700);

  // Top-left: heap against the wall, partly under the conveyor.
  scrapHeap(ctx, random, 150, 66, 62, 16);

  // Mid-field dressing: reads as the yard at work, kept to the lane edges so it never hides a fight.
  tyreStack(ctx, random, 232, 636, 20, 3);
  pallet(ctx, random, 948, 168, 88, 40);
  sign(ctx, random, 1128, 262, -1);
  sign(ctx, random, 232, 214, 1);
  cableCoil(ctx, random, 832, 640, 24);
  weldingCart(ctx, random, 1136, 470, -1);
  barrel(ctx, random, 1266, 664, 22, { light: '#7d8c62', body: '#4f5c3e', dark: '#1e2417', lid: '#8b9870' });
  barrel(ctx, random, 300, 128, 20, { light: '#a8622f', body: '#7a3f1e', dark: '#2c150a', lid: '#c07a42' });
  pallet(ctx, random, 236, 470, 70, 32);
  scrapHeap(ctx, random, 1232, 150, 54, 14);

  // Odds and ends on the floor, thin enough not to read as obstacles.
  for (let i = 0; i < 52; i += 1) {
    const x = between(random, 90, 1190);
    const y = random() > 0.5 ? between(random, 46, 96) : between(random, 620, 672);
    if (i % 4 === 0) bolt(ctx, x, y, between(random, 2.4, 4));
    else {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(between(random, 0, Math.PI * 2));
      ctx.fillStyle = `rgba(${intBetween(random, 70, 120)}, ${intBetween(random, 80, 120)}, ${intBetween(random, 88, 126)}, 0.5)`;
      ctx.fillRect(-6, -2, between(random, 8, 16), 2);
      ctx.restore();
    }
  }
}
