// Scrap: the metal Mag pulls and flings. Eight silhouettes — nut, bolt, gear, plate, pipe, coil,
// engine block and the glowing energy core — each with its own material, weight and light. Also the
// orbit ring they ride: an elliptical ring with depth, so the metal reads as circling Mag rather
// than sitting flat on top of her.
import { PALETTE, ORBIT } from './config.js';
import { intBetween, pick, between } from './random.js';
import { bolt, fillRound, linearGradient, roundPath } from './paint.js';

/** The catalogue: weight drives damage and the movement penalty, size drives how it reads. */
export const SCRAP_TYPES = {
  nut: { weight: 1, damage: 3, size: 9, colour: '#8d99a5' },
  bolt: { weight: 1, damage: 4, size: 11, colour: '#b3bec8' },
  gear: { weight: 2, damage: 7, size: 14, colour: '#b06a34' },
  plate: { weight: 3, damage: 9, size: 16, colour: '#78848f' },
  pipe: { weight: 2, damage: 6, size: 15, colour: '#a8763f' },
  coil: { weight: 2, damage: 8, size: 13, colour: '#c87a3c' },
  engine: { weight: 4, damage: 14, size: 19, colour: '#6a7883' },
  core: { weight: 3, damage: 11, size: 12, colour: '#67f0ff' },
};

const TYPES = Object.keys(SCRAP_TYPES);

/** Make one piece: which type, how big, and how it will turn. */
export function makeScrap(random, forcedType) {
  const type = forcedType ?? pick(random, TYPES);
  const spec = SCRAP_TYPES[type];
  return {
    type,
    size: spec.size * between(random, 0.88, 1.14),
    weight: spec.weight,
    damage: spec.damage,
    spin: between(random, 0, Math.PI * 2),
    spinRate: between(random, -2.6, 2.6) * (type === 'core' ? 1.6 : 1),
    wobble: between(random, 0, Math.PI * 2),
    // Orbit assignment, filled by the layout below.
    angle: 0,
    radius: 0,
    lift: 0,
    scale: 1,
  };
}

function nut(ctx, s, spec) {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * s;
    const y = Math.sin(a) * s * 0.92;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -s, -s, s, s, [[0, '#cfd8de'], [0.45, spec.colour], [1, '#3c4650']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 9, 12, 0.8)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.38, 0, Math.PI * 2);
  ctx.fillStyle = '#0b1014';
  ctx.fill();
  ctx.strokeStyle = 'rgba(190, 210, 222, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function boltHead(ctx, s, spec) {
  // Head at one end, threaded shank at the other: unmistakably a bolt, not a dot.
  fillRound(ctx, -s * 0.15, -s * 0.22, s * 1.5, s * 0.44, s * 0.16, linearGradient(ctx, 0, -s * 0.22, 0, s * 0.22, [[0, '#d6dfe5'], [0.4, spec.colour], [1, '#4a545e']]));
  ctx.fillStyle = 'rgba(8, 11, 14, 0.55)';
  for (let i = 1; i < 4; i += 1) ctx.fillRect(-s * 0.15 + i * s * 0.3, -s * 0.18, 1.4, s * 0.36);
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const x = -s * 0.15 + Math.cos(a) * s * 0.55;
    const y = Math.sin(a) * s * 0.55;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -s, -s, 0, s, [[0, '#e6edf2'], [1, '#5c6771']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 9, 12, 0.7)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
}

function gear(ctx, s, spec, teeth) {
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i += 1) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? s : s * 0.76;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -s, -s, s, s, [[0, '#e2a46c'], [0.4, spec.colour], [1, '#5a2d16']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 8, 6, 0.8)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Spokes and the axle hole.
  ctx.strokeStyle = 'rgba(40, 20, 10, 0.55)';
  ctx.lineWidth = s * 0.16;
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * s * 0.28, Math.sin(a) * s * 0.28);
    ctx.lineTo(Math.cos(a) * s * 0.66, Math.sin(a) * s * 0.66);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
  ctx.fillStyle = '#120b07';
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 200, 160, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function plate(ctx, s, spec) {
  // A torn steel plate: an irregular quad with a bent corner and rivets along one edge.
  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.55);
  ctx.lineTo(s * 0.75, -s * 0.7);
  ctx.lineTo(s, s * 0.18);
  ctx.lineTo(s * 0.5, s * 0.72);
  ctx.lineTo(-s * 0.85, s * 0.6);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -s, -s, s, s, [[0, '#c2ccd4'], [0.45, spec.colour], [1, '#323c45']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 9, 12, 0.8)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Bent lip: a lighter strip along the top edge.
  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.55);
  ctx.lineTo(s * 0.75, -s * 0.7);
  ctx.lineTo(s * 0.7, -s * 0.42);
  ctx.lineTo(-s * 0.95, -s * 0.27);
  ctx.closePath();
  ctx.fillStyle = 'rgba(232, 242, 248, 0.35)';
  ctx.fill();
  for (let i = 0; i < 3; i += 1) bolt(ctx, -s * 0.6 + i * s * 0.55, s * 0.3, s * 0.12, '#9aa6b0', '#2a333b');
}

function pipe(ctx, s, spec) {
  // A cut length of pipe, seen end-on at an angle: body, two flanges, dark bore.
  ctx.save();
  ctx.rotate(-0.3);
  fillRound(ctx, -s, -s * 0.42, s * 2, s * 0.84, s * 0.4, linearGradient(ctx, 0, -s * 0.42, 0, s * 0.42, [[0, '#e0b184'], [0.35, spec.colour], [1, '#4c2a14']]));
  ctx.strokeStyle = 'rgba(8, 8, 8, 0.8)';
  ctx.lineWidth = 1.3;
  roundPath(ctx, -s, -s * 0.42, s * 2, s * 0.84, s * 0.4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(30, 18, 10, 0.6)';
  ctx.fillRect(-s * 0.85, -s * 0.3, s * 0.12, s * 0.6);
  ctx.fillRect(s * 0.72, -s * 0.3, s * 0.12, s * 0.6);
  ctx.beginPath();
  ctx.ellipse(-s, 0, s * 0.26, s * 0.42, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#1a1008';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 176, 130, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function coil(ctx, s, spec) {
  // A copper winding: concentric rings with a bright edge where the lamp catches it.
  ctx.beginPath();
  ctx.arc(0, 0, s, 0, Math.PI * 2);
  ctx.arc(0, 0, s * 0.52, 0, Math.PI * 2, true);
  ctx.fillStyle = linearGradient(ctx, -s, -s, s, s, [[0, '#f0b98a'], [0.4, spec.colour], [1, '#4a2410']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 8, 6, 0.8)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(60, 30, 12, 0.6)';
  ctx.lineWidth = 1.6;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.arc(0, 0, s * (0.52 + i * 0.12), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 220, 180, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.94, Math.PI * 1.1, Math.PI * 1.6);
  ctx.stroke();
}

function engine(ctx, s, spec) {
  // A small engine block with cooling fins and a stub of crankshaft.
  fillRound(ctx, -s, -s * 0.72, s * 2, s * 1.44, s * 0.22, linearGradient(ctx, -s, -s, s, s, [[0, '#a9b5bf'], [0.45, spec.colour], [1, '#2b343c']]));
  ctx.strokeStyle = 'rgba(6, 9, 12, 0.85)';
  ctx.lineWidth = 1.5;
  roundPath(ctx, -s, -s * 0.72, s * 2, s * 1.44, s * 0.22);
  ctx.stroke();
  ctx.fillStyle = 'rgba(16, 20, 24, 0.55)';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(-s * 0.75 + i * s * 0.4, -s * 0.55, s * 0.16, s * 1.1);
  ctx.fillStyle = 'rgba(220, 232, 240, 0.4)';
  ctx.fillRect(-s * 0.85, -s * 0.62, s * 1.7, s * 0.1);
  bolt(ctx, -s * 0.7, s * 0.4, s * 0.13);
  bolt(ctx, s * 0.7, s * 0.4, s * 0.13);
  ctx.fillStyle = '#6d7a85';
  ctx.fillRect(s * 0.95, -s * 0.16, s * 0.4, s * 0.32);
}

function core(ctx, s, time) {
  // The rare pull: a reactor fragment. Dark shell, white-hot window inside, its own halo.
  const pulse = 0.62 + Math.sin(time * 7) * 0.18;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.4);
  g.addColorStop(0, `rgba(140, 250, 255, ${0.5 * pulse})`);
  g.addColorStop(0.4, `rgba(60, 200, 225, ${0.22 * pulse})`);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, s * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const r = s;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -s, -s, s, s, [[0, '#7d8b96'], [0.5, '#3a464f'], [1, '#151c21']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(4, 8, 10, 0.9)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(215, 255, 255, ${0.85 + pulse * 0.15})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(104, 240, 255, ${0.7})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  // Three energy prongs off the shell.
  ctx.strokeStyle = `rgba(150, 250, 255, ${0.55})`;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * s * 0.8, Math.sin(a) * s * 0.8);
    ctx.lineTo(Math.cos(a) * s * 1.25, Math.sin(a) * s * 1.25);
    ctx.stroke();
  }
}

/** Draw one piece, centred, already placed by the caller. */
export function drawScrap(ctx, piece, x, y, scale, rotation, time) {
  const s = piece.size * scale;
  ctx.save();
  ctx.translate(x, y);
  // Contact shadow on the metal below, so a piece reads as an object, not a decal.
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.ellipse(1.5, s * 0.55, s * 0.9, s * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.rotate(rotation);
  const spec = SCRAP_TYPES[piece.type];
  switch (piece.type) {
    case 'nut':
      nut(ctx, s, spec);
      break;
    case 'bolt':
      boltHead(ctx, s, spec);
      break;
    case 'gear':
      gear(ctx, s, spec, 10);
      break;
    case 'plate':
      plate(ctx, s, spec);
      break;
    case 'pipe':
      pipe(ctx, s, spec);
      break;
    case 'coil':
      coil(ctx, s, spec);
      break;
    case 'engine':
      engine(ctx, s, spec);
      break;
    case 'core':
      core(ctx, s, time);
      break;
    default:
      nut(ctx, s, spec);
  }
  ctx.restore();
}

/**
 * Place the ring: every piece rides one of three concentric elliptical bands, so at full charge the
 * metal closes into a true band around Mag instead of a single thin line. Returns the pieces sorted
 * back-to-front, each with `wx`, `wy` and `front` (true when it rides the near half, drawn over Mag).
 */
export function layoutOrbit(pieces, cx, cy, time) {
  const count = pieces.length;
  // Few pieces ride one narrow band; as the ring fills it opens into the full three-band shell.
  const bands = count >= 9 ? ORBIT.bands : count >= 5 ? [ORBIT.bands[0], ORBIT.bands[1]] : [ORBIT.bands[0]];
  const laid = [];
  for (let i = 0; i < count; i += 1) {
    const piece = pieces[i];
    const ringIndex = i % bands.length;
    // Even angular spacing per band, offset a little so adjacent bands interleave.
    const slots = Math.ceil(count / bands.length);
    const slot = Math.floor(i / bands.length);
    const base = (slot / Math.max(1, slots)) * Math.PI * 2 + ringIndex * 0.34 + piece.wobble * 0.06;
    const angle = base + time * 0.5 * (1 + ringIndex * 0.08);
    const radius = bands[ringIndex] + (piece.weight - 2) * 3 + Math.sin(time * 1.4 + piece.wobble) * 2.5;
    const depth = Math.sin(angle); // -1 far edge, +1 near edge
    const squash = 0.52 + depth * 0.03;
    const wx = cx + Math.cos(angle) * radius;
    const wy = cy - 58 + Math.sin(angle) * radius * squash;
    const scale = (0.9 + depth * 0.1) * 1.25;
    laid.push({ piece, wx, wy, scale, angle, front: depth > 0.05 });
  }
  laid.sort((a, b) => a.wy - b.wy);
  return laid;
}

/** The outermost band radius for a given charge: the pull field and the ring share this number. */
export function orbitRadiusFor(count) {
  if (count >= 9) return ORBIT.bands[2];
  if (count >= 5) return ORBIT.bands[1];
  return ORBIT.bands[0];
}

/** Foster the prototype's starting ring: a spread of types, weighted toward the readable ones. */
export function buildStartingScrap(random, count) {
  const pieces = [];
  for (let i = 0; i < count; i += 1) {
    let type = pick(random, ['nut', 'bolt', 'gear', 'plate', 'pipe', 'coil', 'gear', 'engine']);
    if (i === 3 || i === 9) type = 'core';
    pieces.push(makeScrap(random, type));
  }
  return pieces;
}

export { PALETTE as SCRAP_PALETTE };
