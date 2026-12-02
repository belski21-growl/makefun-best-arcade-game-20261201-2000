// THE DEAD YARD, the floor: a baked 1280x720 concrete slab — worn plate, oil, cracks, faded hazard
// paint, zone stencils and the painted ring the arena is fought in. It is painted once, from the
// arena seed, into an offscreen canvas the renderer blits under everything else; the moving light
// and the props that stand on it live in lighting.js and props.js.
import { FIELD, PALETTE } from './config.js';
import { between, intBetween, polar } from './random.js';
import { hazardBand, linearGradient, roundPath, stencil } from './paint.js';

function base(ctx) {
  ctx.fillStyle = linearGradient(ctx, 0, 0, FIELD.width * 0.35, FIELD.height, [
    [0, '#243039'],
    [0.45, '#1b242d'],
    [1, '#131b22'],
  ]);
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

/** Broad tonal blotches: the uneven pour and the years of grime. */
function mottle(ctx, random) {
  for (let i = 0; i < 90; i += 1) {
    const x = between(random, -40, FIELD.width + 40);
    const y = between(random, -40, FIELD.height + 40);
    const r = between(random, 40, 190);
    const tone = random();
    const colour = tone > 0.72 ? '214, 226, 232' : tone > 0.4 ? '8, 12, 16' : '52, 82, 92';
    const alpha = between(random, 0.014, 0.05);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${colour}, ${alpha})`);
    g.addColorStop(1, `rgba(${colour}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grain: a fine speckle so the slab never reads as a flat fill, even close up.
  for (let i = 0; i < 2600; i += 1) {
    const x = random() * FIELD.width;
    const y = random() * FIELD.height;
    const light = random() > 0.55;
    ctx.fillStyle = light ? `rgba(190, 205, 214, ${between(random, 0.02, 0.09)})` : `rgba(0, 0, 0, ${between(random, 0.05, 0.16)})`;
    const s = random() > 0.85 ? 2 : 1;
    ctx.fillRect(x, y, s, s);
  }
}

/** Oil and coolant pooled in the low spots, with the faint sheen old oil keeps. */
function stains(ctx, random) {
  for (let i = 0; i < 9; i += 1) {
    const cx = between(random, 60, FIELD.width - 60);
    const cy = between(random, 60, FIELD.height - 60);
    const lobes = intBetween(random, 4, 7);
    ctx.save();
    ctx.beginPath();
    for (let l = 0; l < lobes; l += 1) {
      const reach = between(random, 18, 54);
      const p = polar(cx, cy, reach, (l / lobes) * Math.PI * 2 + between(random, -0.4, 0.4));
      ctx.moveTo(p.x, p.y);
      ctx.arc(p.x, p.y, between(random, 16, 34), 0, Math.PI * 2);
    }
    ctx.fillStyle = `rgba(4, 8, 11, ${between(random, 0.32, 0.52)})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(96, 120, 132, 0.07)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

/** Hairline cracks that branch: two or three generations, thinner each time. */
function cracks(ctx, random) {
  for (let i = 0; i < 16; i += 1) {
    let x = between(random, 30, FIELD.width - 30);
    let y = between(random, 30, FIELD.height - 30);
    let angle = between(random, 0, Math.PI * 2);
    const segments = intBetween(random, 6, 16);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < segments; s += 1) {
      angle += between(random, -0.7, 0.7);
      const len = between(random, 8, 26);
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      ctx.lineTo(x, y);
      if (random() > 0.72) {
        // A short branch peels off the main line.
        const a2 = angle + between(random, -1.1, 1.1);
        ctx.lineTo(x + Math.cos(a2) * between(random, 6, 18), y + Math.sin(a2) * between(random, 6, 18));
        ctx.moveTo(x, y);
      }
    }
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = between(random, 0.8, 2.2);
    ctx.stroke();
    ctx.translate(0.8, 0.9);
    ctx.strokeStyle = 'rgba(150, 170, 182, 0.05)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  }
}

/** Painted marks: the ring, the bay numbers, the arrows. Faded, worn, never in the way. */
function markings(ctx, random) {
  const cx = FIELD.width / 2;
  const cy = FIELD.height / 2 + 10;

  // The arena ring: a wide broken band of faded cyan-white paint.
  ctx.save();
  ctx.strokeStyle = 'rgba(150, 190, 196, 0.14)';
  ctx.lineWidth = 9;
  ctx.setLineDash([128, 26]);
  ctx.lineDashOffset = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, 246, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(201, 154, 52, 0.16)';
  ctx.lineWidth = 4;
  ctx.setLineDash([46, 14]);
  ctx.beginPath();
  ctx.arc(cx, cy, 266, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Inner guide ring with tick marks, like a machining table.
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 148, 158, 0.1)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const p1 = polar(cx, cy, 100, a);
    const p2 = polar(cx, cy, i % 6 === 0 ? 116 : 108, a);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.restore();

  // Bay numbers, half worn away under the grime.
  const bays = [
    { x: 176, y: 250, n: '07', size: 92, rot: -0.12, alpha: 0.15 },
    { x: 1098, y: 512, n: '13', size: 108, rot: 0.08, alpha: 0.12 },
    { x: 986, y: 178, n: 'B-4', size: 46, rot: -0.05, alpha: 0.1 },
  ];
  for (const bay of bays) {
    ctx.save();
    ctx.translate(bay.x, bay.y);
    ctx.rotate(bay.rot);
    ctx.globalAlpha = bay.alpha;
    stencil(ctx, bay.n, 0, 0, bay.size, '#c3d2d6', 6);
    ctx.restore();
  }

  // Painted arrows pointing traffic through the yard.
  const arrows = [
    { x: 300, y: 596, rot: -0.45, scale: 1.1 },
    { x: 1000, y: 646, rot: 0.2, scale: 0.8 },
  ];
  for (const arrow of arrows) {
    ctx.save();
    ctx.translate(arrow.x, arrow.y);
    ctx.rotate(arrow.rot);
    ctx.scale(arrow.scale, arrow.scale);
    ctx.globalAlpha = 0.11;
    ctx.fillStyle = '#d9c07a';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(46, 0);
    ctx.lineTo(26, 0);
    ctx.lineTo(26, 26);
    ctx.lineTo(-26, 26);
    ctx.lineTo(-26, 0);
    ctx.lineTo(-46, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Scuffs and tyre drag: long dark smears with a pale lip.
  for (let i = 0; i < 14; i += 1) {
    const x = between(random, 80, FIELD.width - 80);
    const y = between(random, 80, FIELD.height - 80);
    const angle = between(random, 0, Math.PI * 2);
    const len = between(random, 40, 150);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = `rgba(0, 0, 0, ${between(random, 0.1, 0.26)})`;
    ctx.lineWidth = between(random, 2, 7);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(0, between(random, -6, 6), len / 2, 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160, 180, 190, 0.045)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-len / 2, -4);
    ctx.quadraticCurveTo(0, -2, len / 2, -4);
    ctx.stroke();
    ctx.restore();
  }

  // Small painted plate numbers and a drain grate near the wall.
  ctx.save();
  ctx.translate(118, 402);
  ctx.rotate(-Math.PI / 2);
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = '#8fa3ac';
  ctx.lineWidth = 1.5;
  roundPath(ctx, 0, 0, 54, 26, 3);
  ctx.stroke();
  ctx.globalAlpha = 0.28;
  stencil(ctx, 'DOCK 2', 27, 18, 13, '#aebfc6', 3, 'center');
  ctx.restore();

  // Drain: a grate sunk into the slab.
  ctx.save();
  ctx.translate(742, 646);
  ctx.rotate(0.06);
  ctx.fillStyle = 'rgba(3, 6, 9, 0.75)';
  roundPath(ctx, -34, -13, 68, 26, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 140, 150, 0.16)';
  ctx.lineWidth = 1.2;
  for (let i = -28; i < 30; i += 7) {
    ctx.beginPath();
    ctx.moveTo(i, -10);
    ctx.lineTo(i, 10);
    ctx.stroke();
  }
  ctx.restore();
}

/** The wall the yard is bounded by: dark steel plates, hazard chevrons at the corners, bolts. */
function boundary(ctx, random) {
  const band = 26;
  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 14, 0.86)';
  ctx.fillRect(0, 0, FIELD.width, band);
  ctx.fillRect(0, FIELD.height - band, FIELD.width, band);
  ctx.fillRect(0, 0, band, FIELD.height);
  ctx.fillRect(FIELD.width - band, 0, band, FIELD.height);

  // Plate seams along the top and bottom rails.
  for (let x = 40; x < FIELD.width; x += 96) {
    ctx.strokeStyle = 'rgba(120, 145, 160, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 2);
    ctx.lineTo(x, band - 2);
    ctx.moveTo(x, FIELD.height - band + 2);
    ctx.lineTo(x, FIELD.height - 2);
    ctx.stroke();
  }
  // A hazard strip on the inner lip, worn by traffic: broken segments, not a clean border.
  for (let x = 26; x < FIELD.width - 26; x += 190) {
    const w = Math.min(150, FIELD.width - 26 - x);
    if (w < 30 || random() > 0.72) continue;
    ctx.save();
    ctx.globalAlpha = 0.5;
    hazardBand(ctx, x, band - 7, w, 6, 7, 0.45);
    ctx.globalAlpha = 0.34;
    hazardBand(ctx, x + 40, FIELD.height - band + 1, Math.max(40, w - 60), 6, 7, 0.5);
    ctx.restore();
  }
  // Bolts every plate width, and the rim light the lamps throw on the steel.
  for (let x = 40; x < FIELD.width; x += 96) {
    for (const y of [band / 2, FIELD.height - band / 2]) {
      ctx.fillStyle = 'rgba(130, 150, 163, 0.35)';
      ctx.beginPath();
      ctx.arc(x + 8, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(150, 180, 195, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, band);
  ctx.lineTo(FIELD.width, band);
  ctx.moveTo(0, FIELD.height - band);
  ctx.lineTo(FIELD.width, FIELD.height - band);
  ctx.stroke();
  ctx.restore();
}

/**
 * Paint the whole floor, once. Returns the canvas to blit and the lamp positions the lighting pass
 * and the ambient embers use.
 */
export function buildArena(random) {
  const canvas = document.createElement('canvas');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');
  base(ctx);
  mottle(ctx, random);
  stains(ctx, random);
  cracks(ctx, random);
  markings(ctx, random);
  boundary(ctx, random);
  // Ambient pool under the play area: a soft cool light on the centre so the fight is not the
  // darkest part of the frame. Two layers — a broad wash and a tighter hot core.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pool = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2 + 20, 20, FIELD.width / 2, FIELD.height / 2 + 20, 400);
  pool.addColorStop(0, 'rgba(88, 136, 160, 0.28)');
  pool.addColorStop(0.45, 'rgba(58, 98, 120, 0.16)');
  pool.addColorStop(1, 'rgba(30, 50, 62, 0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(FIELD.width / 2, FIELD.height / 2 + 20, 400, 260, 0, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2 + 10, 8, FIELD.width / 2, FIELD.height / 2 + 10, 190);
  core.addColorStop(0, 'rgba(170, 212, 226, 0.14)');
  core.addColorStop(1, 'rgba(158, 200, 214, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.ellipse(FIELD.width / 2, FIELD.height / 2 + 10, 190, 124, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return { canvas };
}