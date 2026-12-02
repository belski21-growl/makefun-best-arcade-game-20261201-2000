// Lighting: the yard is lit by two failing sodium lamps and whatever cyan Mag's reactor spills. The
// static pools are baked into the floor (so they sit under the machines standing in them), then an
// atmosphere pass dims the edges of the frame and drifts haze through it, and one lamp flickers.
import { FIELD } from './config.js';
import { between } from './random.js';

/** Lamp positions and their pools, shared by the bake, the flicker and the ambient embers. */
export const LAMPS = [
  { x: 196, y: 74, radius: 330, colour: '255, 176, 92', strength: 0.23, flicker: 0 },
  { x: 1092, y: 96, radius: 300, colour: '255, 190, 120', strength: 0.19, flicker: 1 },
  { x: 620, y: 700, radius: 260, colour: '120, 220, 232', strength: 0.10, flicker: 0 },
  { x: 60, y: 470, radius: 210, colour: '110, 200, 220', strength: 0.11, flicker: 0 },
  { x: 372, y: 322, radius: 180, colour: '120, 200, 226', strength: 0.07, flicker: 1 },
  { x: 892, y: 470, radius: 200, colour: '255, 150, 90', strength: 0.06, flicker: 0 },
];

/** Bake the still light into the floor layer: pools, spill on the props, and a floor reflection. */
export function bakeLampLight(ctx) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const lamp of LAMPS) {
    const g = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, lamp.radius);
    g.addColorStop(0, `rgba(${lamp.colour}, ${lamp.strength})`);
    g.addColorStop(0.4, `rgba(${lamp.colour}, ${lamp.strength * 0.42})`);
    g.addColorStop(0.75, `rgba(${lamp.colour}, ${lamp.strength * 0.11})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lamp.x, lamp.y, lamp.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Two long shafts falling from the lamps onto the floor: they give the slab a direction.
  for (const shaft of [{ x: 330, y: 120, w: 150, h: 420, rot: 0.22 }, { x: 1040, y: 140, w: 120, h: 340, rot: -0.16 }]) {
    ctx.save();
    ctx.translate(shaft.x, shaft.y);
    ctx.rotate(shaft.rot);
    const g = ctx.createLinearGradient(0, 0, 0, shaft.h);
    g.addColorStop(0, 'rgba(255, 196, 130, 0.07)');
    g.addColorStop(1, 'rgba(255, 196, 130, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-shaft.w * 0.2, 0);
    ctx.lineTo(shaft.w * 0.2, 0);
    ctx.lineTo(shaft.w * 0.5, shaft.h);
    ctx.lineTo(-shaft.w * 0.5, shaft.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** One lamp trembles: a cheap flicker painted every frame over the baked pool. */
export function drawLampFlicker(ctx, time) {
  const lamp = LAMPS[1];
  const noise = Math.sin(time * 13.3) * 0.5 + Math.sin(time * 31.7 + 1.3) * 0.3 + Math.sin(time * 5.1) * 0.2;
  if (noise < -0.25) return;
  const strength = 0.05 + (noise + 0.25) * 0.05;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, lamp.radius * 0.9);
  g.addColorStop(0, `rgba(${lamp.colour}, ${strength})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(lamp.x, lamp.y, lamp.radius * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * The atmosphere pass, drawn over the world and under the HUD: corner falloff so the eye stays on
 * the middle, a slow haze, and a cold tint in the shadows that keeps the warm lamps warm.
 */
export function drawAtmosphere(ctx, time) {
  const { width, height } = FIELD;
  // Vignette.
  const vignette = ctx.createRadialGradient(width / 2, height / 2 - 20, height * 0.28, width / 2, height / 2, height * 0.92);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(0.62, 'rgba(2, 5, 8, 0.22)');
  vignette.addColorStop(1, 'rgba(1, 3, 5, 0.72)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Haze: two wide slow bands that breathe, never touching the centre of the frame.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i += 1) {
    const drift = Math.sin(time * 0.07 + i * 2.1) * 60;
    const cx = i === 0 ? 300 + drift : 1000 + drift * 0.6;
    const g = ctx.createRadialGradient(cx, 210 + i * 260, 0, cx, 210 + i * 260, 420);
    g.addColorStop(0, `rgba(${i === 0 ? '70, 110, 130' : '90, 70, 120'}, 0.055)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();

  // A cool wash in the corners: sodium lamps stay the only warm source.
  const cool = ctx.createLinearGradient(0, height, 0, height * 0.35);
  cool.addColorStop(0, 'rgba(20, 56, 70, 0.16)');
  cool.addColorStop(1, 'rgba(20, 56, 70, 0)');
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, width, height);
}

/** The two lamp heads visible at the frame's top edge, so the pools have a source. */
export function drawLampHeads(ctx, time) {
  const heads = [
    { x: 196, y: 8, w: 46 },
    { x: 1092, y: 10, w: 38 },
  ];
  for (const head of heads) {
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.fillStyle = 'rgba(10, 13, 16, 0.9)';
    ctx.fillRect(-head.w / 2, 0, head.w, 10);
    ctx.fillStyle = 'rgba(255, 196, 130, 0.85)';
    ctx.fillRect(-head.w / 2 + 5, 9, head.w - 10, 3);
    ctx.restore();
  }
}

/** Embers drifting up from the yard's hot spots, and dust in the lamp shafts. */
export function makeAmbient(random, dustCount, emberCount) {
  const dust = [];
  for (let i = 0; i < dustCount; i += 1) {
    dust.push({
      x: between(random, 0, FIELD.width),
      y: between(random, 0, FIELD.height),
      r: between(random, 0.6, 1.9),
      speed: between(random, 3, 12),
      drift: between(random, -6, 6),
      alpha: between(random, 0.06, 0.22),
    });
  }
  const embers = [];
  for (let i = 0; i < emberCount; i += 1) {
    embers.push({
      x: between(random, 0, FIELD.width),
      y: between(random, 0, FIELD.height),
      r: between(random, 0.7, 1.7),
      speed: between(random, 9, 26),
      drift: between(random, -10, 10),
      life: between(random, 0, 1),
      alpha: between(random, 0.25, 0.6),
    });
  }
  return { dust, embers };
}

export function drawAmbient(ctx, ambient, time, dt) {
  ctx.save();
  for (const mote of ambient.dust) {
    mote.y += mote.speed * dt;
    mote.x += Math.sin(time * 0.6 + mote.y * 0.01) * mote.drift * dt;
    if (mote.y > FIELD.height) {
      mote.y = -4;
      mote.x = (mote.x + 380) % FIELD.width;
    }
    ctx.fillStyle = `rgba(206, 224, 232, ${mote.alpha})`;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const ember of ambient.embers) {
    ember.y -= ember.speed * dt;
    ember.x += Math.sin(time * 1.3 + ember.y * 0.02) * ember.drift * dt;
    ember.life = (ember.life + dt * 0.35) % 1;
    if (ember.y < -4) {
      ember.y = FIELD.height + 4;
      ember.x = (ember.x + 240) % FIELD.width;
    }
    const fade = Math.sin(ember.life * Math.PI);
    ctx.fillStyle = `rgba(255, 168, 96, ${ember.alpha * fade})`;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
