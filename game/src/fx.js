// Effects: the cyan threads that tie Mag to the metal, the arcs that jump between orbiting pieces,
// sparks and dust thrown by impacts, expanding rings and floating score text. Every effect here has
// a job — it shows what the magnet is doing — so nothing is drawn just to fill the frame.
import { between } from './random.js';
import { placeBox } from './place.js';

/** A particle pool: fixed capacity, oldest slot reused, nothing allocated during play. */
export function createParticles(capacity) {
  const items = [];
  for (let i = 0; i < capacity; i += 1) {
    items.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 1, colour: '255,180,90', gravity: 0, drag: 0.94 });
  }
  let cursor = 0;
  function spawn(config) {
    const p = items[cursor];
    cursor = (cursor + 1) % items.length;
    Object.assign(p, { active: true, gravity: 0, drag: 0.94, colour: '255,180,90', size: 1.6 }, config);
    p.maxLife = config.life ?? 0.6;
    p.life = p.maxLife;
    return p;
  }
  function update(dt) {
    for (const p of items) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  function draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of items) {
      if (!p.active) continue;
      const t = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = `rgba(${p.colour}, ${t * 0.9})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + t * 0.9), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  return { items, spawn, update, draw };
}

/** A burst of sparks, sized for the hit. */
export function burstSparks(particles, x, y, count, speed, colour) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.9);
    particles.spawn({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      life: 0.3 + Math.random() * 0.6,
      size: 0.8 + Math.random() * 1.6,
      colour: colour ?? '255, 176, 96',
      gravity: 260,
      drag: 0.9,
    });
  }
}

/**
 * Magnetic threads: a bent line from each pulled piece to Mag's reactor, brightest at the reactor.
 * `order` is a 0..1 hint so the threads in a big pull are not all identical.
 */
export function drawMagneticThread(ctx, fromX, fromY, toX, toY, strength, time, bend = 0) {
  const mx = (fromX + toX) / 2 + bend;
  const my = (fromY + toY) / 2 - 14;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(fromX, fromY, toX, toY);
  g.addColorStop(0, `rgba(90, 226, 240, ${0.08 * strength})`);
  g.addColorStop(0.55, `rgba(150, 244, 255, ${0.42 * strength})`);
  g.addColorStop(1, `rgba(226, 255, 255, ${0.6 * strength})`);
  ctx.strokeStyle = g;
  ctx.lineWidth = 1.4 + strength * 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.quadraticCurveTo(mx, my, toX, toY);
  ctx.stroke();
  // A travelling bead of light makes the pull read as motion, not a static wire.
  const t = (time * 0.9 + bend * 0.001) % 1;
  const bx = (1 - t) * (1 - t) * fromX + 2 * (1 - t) * t * mx + t * t * toX;
  const by = (1 - t) * (1 - t) * fromY + 2 * (1 - t) * t * my + t * t * toY;
  ctx.fillStyle = `rgba(220, 255, 255, ${0.75 * strength})`;
  ctx.beginPath();
  ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Electric arcs jumping between neighbouring pieces in a charged ring. */
export function drawOrbitArcs(ctx, laid, charge, time) {
  if (charge <= 0.25) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < laid.length; i += 1) {
    const a = laid[i];
    const b = laid[(i + 2) % laid.length];
    if (a === b) continue;
    const phase = Math.sin(time * 9 + i * 2.4);
    if (phase < 0.45) continue;
    const dx = b.wx - a.wx;
    const dy = b.wy - a.wy;
    const dist = Math.hypot(dx, dy);
    if (dist > 130) continue;
    ctx.strokeStyle = `rgba(160, 246, 255, ${0.1 + charge * 0.22 * (phase - 0.45)})`;
    ctx.lineWidth = 0.9 + charge * 1.1;
    ctx.beginPath();
    ctx.moveTo(a.wx, a.wy);
    // A jagged two-step arc rather than a straight line.
    ctx.lineTo(a.wx + dx * 0.33 + Math.sin(time * 21 + i) * 6, a.wy + dy * 0.33 + Math.cos(time * 17 + i) * 6);
    ctx.lineTo(a.wx + dx * 0.66 - Math.cos(time * 19 + i) * 5, a.wy + dy * 0.66 + Math.sin(time * 23 + i) * 5);
    ctx.lineTo(b.wx, b.wy);
    ctx.stroke();
  }
  ctx.restore();
}

/** The launch fan: a widening wedge in the aim direction, drawn for a tenth of a second. */
export function drawReleaseFan(ctx, x, y, angle, alpha, length) {
  ctx.save();
  ctx.translate(x, y - 30);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, 0, length, 0);
  g.addColorStop(0, `rgba(220, 255, 255, ${alpha * 0.5})`);
  g.addColorStop(1, 'rgba(90, 220, 240, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.arc(0, 0, length, -0.32, 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** An expanding ground ring, used for impacts and for the release shock. */
export function drawRing(ctx, x, y, radius, alpha, colour = '150, 235, 245') {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(${colour}, ${alpha})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.55, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** A faint elliptical band on the floor under the orbit, so the ring of metal reads as a ring. */
export function drawOrbitBand(ctx, cx, cy, radius, alpha, time) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(96, 214, 232, ${alpha})`;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([16, 10]);
  ctx.lineDashOffset = -time * 18;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 58, radius, radius * 0.52, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Two inner guides: the band the pieces ride, not a single hairline.
  ctx.strokeStyle = `rgba(120, 230, 244, ${alpha * 0.5})`;
  ctx.setLineDash([7, 16]);
  for (const k of [0.82, 0.64]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy - 58, radius * k, radius * k * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A short-lived score popup that rises and fades. Kept inside the frame and, when a zone is passed
 * (the wave banner), placed clear of it — a callout never lands on another callout.
 */
export function drawPopup(ctx, popup, zones = []) {
  const t = Math.max(0, popup.life / popup.maxLife);
  const rise = (1 - t) * 26;
  const size = popup.size ?? 17;
  ctx.save();
  ctx.globalAlpha = Math.min(1, t * 2.2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${size}px MagDisplay, sans-serif`;
  const w = ctx.measureText(popup.text).width + 12;
  const h = size * 1.3;
  const spot = placeBox(popup.x, popup.y - rise, w, h + 26, zones);
  ctx.fillStyle = popup.colour ?? '#f2f7fa';
  ctx.strokeStyle = 'rgba(4, 8, 10, 0.85)';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeText(popup.text, spot.x, spot.y);
  ctx.fillText(popup.text, spot.x, spot.y);
  ctx.restore();
}

/** Random spread for props and dust the scenes use. */
export function scatter(random, cx, cy, spread) {
  return { x: cx + between(random, -spread, spread), y: cy + between(random, -spread, spread) };
}
