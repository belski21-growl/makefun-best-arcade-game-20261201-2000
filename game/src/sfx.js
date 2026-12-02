// Sound-effect words: the comic-book onomatopoeia that pops off the action. Every word in here is
// one of the approved set, tagged with the size of the action it belongs to (and therefore how big
// it is drawn) and the kind of action (and therefore its colour). One family, four weights: the
// word's LOOK says what happened before the player reads it.
import { FONT, FIELD } from './config.js';
import { placeBox } from './place.js';

/**
 * word -> { size: 'big' | 'med' | 'small', tone }.
 * big   = boss hits, heavy fling, overload, spring landing, big metal crash.
 * med   = ordinary metal contact, whips, sparks, oil, grinding.
 * small = loose scrap taps, magnet hum, tiny impacts.
 */
export const SFX_WORDS = {
  // magnet / electric — cyan
  WHIRR: { size: 'small', tone: 'magnet' },
  HUM: { size: 'small', tone: 'magnet' },
  ZZZT: { size: 'small', tone: 'magnet' },
  BZZZT: { size: 'big', tone: 'magnet' },
  SPARK: { size: 'med', tone: 'magnet' },
  CRACKLE: { size: 'med', tone: 'magnet' },
  // metal impact — hot amber. Small scrap has its own silver set below.
  CLANK: { size: 'med', tone: 'metal' },
  CLANG: { size: 'big', tone: 'metal' },
  KLANG: { size: 'med', tone: 'metal' },
  THUNK: { size: 'med', tone: 'metal' },
  THUD: { size: 'big', tone: 'metal' },
  CRASH: { size: 'big', tone: 'metal' },
  WHAM: { size: 'big', tone: 'metal' },
  // small scrap — silver
  CLINK: { size: 'small', tone: 'scrap' },
  TINK: { size: 'small', tone: 'scrap' },
  PLINK: { size: 'small', tone: 'scrap' },
  RATTLE: { size: 'small', tone: 'scrap' },
  CLATTER: { size: 'small', tone: 'scrap' },
  // boss attacks — crimson
  SWISH: { size: 'med', tone: 'boss' },
  SNAP: { size: 'med', tone: 'boss' },
  'WHIP-CRACK': { size: 'big', tone: 'boss' },
  BOING: { size: 'big', tone: 'boss' },
  SPROING: { size: 'big', tone: 'boss' },
  // oil / steam — yellow-green
  HISSS: { size: 'med', tone: 'oil' },
  SPLAT: { size: 'med', tone: 'oil' },
  SQUELCH: { size: 'med', tone: 'oil' },
  // grinding / scraping — yellow
  SCREECH: { size: 'med', tone: 'grind' },
  GRIND: { size: 'med', tone: 'grind' },
  SCRAPE: { size: 'med', tone: 'grind' },
  CREAK: { size: 'med', tone: 'grind' },
  // overload — red-orange, flashing
  'OVERLOAD!': { size: 'big', tone: 'overload' },
};

/** Colour, glow and heft per action tone. `rgb` is the additive glow, `fill` the glyph colour. */
export const SFX_TONES = {
  magnet: { fill: '#9df6ff', glow: '120, 240, 255', rim: 'rgba(4, 26, 34, 0.92)' },
  metal: { fill: '#ffb45e', glow: '255, 150, 60', rim: 'rgba(30, 12, 2, 0.92)' },
  scrap: { fill: '#e2ecf2', glow: '190, 214, 228', rim: 'rgba(10, 16, 22, 0.9)' },
  boss: { fill: '#ff5d6c', glow: '255, 60, 70', rim: 'rgba(32, 2, 6, 0.94)' },
  oil: { fill: '#cde86a', glow: '180, 220, 90', rim: 'rgba(16, 24, 4, 0.92)' },
  grind: { fill: '#ffe45f', glow: '255, 214, 80', rim: 'rgba(28, 22, 2, 0.92)' },
  overload: { fill: '#ff7a3a', glow: '255, 106, 40', rim: 'rgba(34, 8, 2, 0.95)' },
};

/** Glyph size in playfield pixels, per action size. */
const SIZE = {
  big: { px: 52, weight: '900', rim: 7, shadow: 2.6, alpha: 1 },
  med: { px: 31, weight: '700', rim: 4, shadow: 1.4, alpha: 1 },
  small: { px: 18, weight: '400', rim: 1.4, shadow: 0.4, alpha: 0.86 },
};

const LIFE = { big: 1.15, med: 0.95, small: 0.78 };

const RANK = { small: 0, med: 1, big: 2 };

/** Look a word up; null when it is not on the approved list (so a typo can never invent one). */
export function sfxSpec(word) {
  return SFX_WORDS[word] ?? null;
}

/** A scratch 2D context, used only to measure a word before it is placed. Never drawn to. */
let measureCtx = null;
export function measureText(value, font) {
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = font;
  return measureCtx.measureText(value).width;
}

/**
 * The patches of screen a floating word may not cover: the HUD plates (a word drawn under them is
 * invisible), the wave banner, and the Titan's body. All read off the live scene, so a word spawned
 * mid-fight is placed against where the fight actually is.
 */
export function hudZones() {
  const { width, height } = FIELD;
  const magY = height - 18 - 116;
  return [
    { x: 0, y: 0, w: width, h: 176 }, // score / wave / cores plates, and the boss bar under them
    { x: 24, y: 168, w: 300, h: 178 }, // system log
    { x: 24, y: 356, w: 300, h: 118 }, // objective
    { x: width - 324, y: 172, w: 300, h: 150 }, // run data
    { x: width - 324, y: 334, w: 300, h: 136 }, // threat read / boss read
    { x: 24, y: magY, w: 268, h: 112 }, // magnet state
    { x: (width - 356) / 2, y: height - 92, w: 356, h: 74 }, // reactor
    { x: width - 160, y: height - 90, w: 136, h: 90 }, // controls
  ];
}

export function bannerZones(scene) {
  const banner = scene.banner;
  if (!banner || banner.life <= 0) return [];
  // Mirrors drawBanner: the wave card sits in the top band, the boss card over the left of the yard.
  return banner.boss
    ? [{ x: 328, y: 204, w: 372, h: 116 }]
    : [{ x: 332, y: 122, w: 616, h: 112 }];
}

export function keepoutZones(scene) {
  const zones = [...hudZones(), ...bannerZones(scene)];
  const boss = scene.boss;
  if (boss && boss.health > 0) {
    // The Titan's drawn silhouette at floor point (x, y): hammer arm to whip drum, hood to feet.
    zones.push({ x: boss.x - 120, y: boss.y - 348, w: 300, h: 356 });
  }
  // Words already on screen: a new one steps around them instead of stacking on the same spot, and
  // it will shrink to fit rather than print on top of another word.
  for (const other of scene.sfx) {
    const cfg = SIZE[other.size] ?? SIZE.med;
    const widest = cfg.px * other.scale * 1.12;
    const w = measureText(other.word, `${cfg.weight} ${widest}px ${FONT.display}`) + cfg.rim * 2;
    const h = widest * 1.12 + cfg.rim * 2;
    zones.push({ x: other.x - w / 2, y: other.y - other.drift - h / 2, w, h: h + other.drift });
  }
  return zones;
}

/**
 * Push one SFX word at a world point. `opts.scale` nudges the size for the same word (a small
 * CLINK from one nut vs. a bigger CLINK from a plate), but the size class still rules.
 *
 * Words compete for the same patch of screen: when a new one lands on top of an older one, the
 * bigger action keeps the space. That is how the mix stays readable at the peak of a fight.
 *
 * The word is then measured and placed: a sound effect may be big, but it is never allowed to run
 * off the frame or to sit on the Titan or the banner. Its centre moves to the nearest free spot, so
 * the word keeps its size and colour and still reads as coming from the hit that made it.
 */
export function spawnSfx(scene, word, x, y, opts = {}) {
  const spec = sfxSpec(word);
  if (!spec) return null;
  const rank = RANK[spec.size] ?? 1;
  for (let i = scene.sfx.length - 1; i >= 0; i -= 1) {
    const other = scene.sfx[i];
    if (Math.abs(other.x - x) > 150 || Math.abs(other.y - y) > 72) continue;
    const otherRank = RANK[other.size] ?? 1;
    if (otherRank > rank) return null; // the louder action already owns this patch
    if (otherRank < rank) scene.sfx.splice(i, 1); // this one is louder: it wins the space
  }
  const cfg = SIZE[spec.size] ?? SIZE.med;
  const baseScale = Math.max(0.7, Math.min(1.35, opts.scale ?? 1));
  const drift = opts.drift ?? (spec.size === 'big' ? 34 : 22);

  // The box the word sweeps through: its widest pop, the rim, and the rise up to the fade. The
  // word is placed at its full size when it fits; if the frame is too busy it steps down in size
  // rather than sit on the Titan or the banner.
  const zones = keepoutZones(scene);
  let scale = baseScale;
  let box = null;
  let spot = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const widest = cfg.px * scale * 1.12;
    const boxW = measureText(word, `${cfg.weight} ${widest}px ${FONT.display}`) + cfg.rim * 2 + 14;
    const boxH = widest * 1.16 + cfg.rim * 2;
    const candidate = placeBox(x, y - drift / 2, boxW, boxH + drift, zones);
    box = { w: boxW, h: boxH };
    spot = candidate;
    if (candidate.blocked === 0 || scale <= 0.7) break;
    scale = Math.max(0.7, scale * 0.86);
  }

  const item = {
    word,
    size: spec.size,
    tone: spec.tone,
    // Undo the half-drift offset: the word rises from here to the top of the reserved box.
    x: spot.x,
    y: spot.y + drift / 2,
    life: LIFE[spec.size],
    maxLife: LIFE[spec.size],
    scale,
    drift,
    sway: (scene.random ? scene.random() : Math.random()) * Math.PI * 2,
    rot: ((scene.random ? scene.random() : Math.random()) - 0.5) * (spec.size === 'small' ? 0.16 : 0.09),
  };
  // Belt and braces: a caller's own drift can never lift a word off the top of the frame either.
  item.y = Math.max(box.h / 2 + 20, Math.min(FIELD.height - box.h / 2 - 20, item.y));
  scene.sfx.push(item);
  if (scene.sfx.length > 26) scene.sfx.splice(0, scene.sfx.length - 26);
  return item;
}

/**
 * Draw one word. The pop is quick (overshoot then settle), the rise is slow, the fade is at the
 * tail. Big words get a heavy outline plus an additive glow; small ones are barely outlined and
 * half-transparent so they read as the quiet end of the mix.
 */
export function drawSfx(ctx, item, time) {
  const cfg = SIZE[item.size] ?? SIZE.med;
  const tone = SFX_TONES[item.tone] ?? SFX_TONES.metal;
  const t = Math.max(0, item.life / item.maxLife);
  const age = 1 - t;
  // Quick overshoot in the first 120 ms, then settle.
  const pop = age < 0.12 ? 0.5 + (age / 0.12) * 0.62 : 1.12 - Math.min(0.12, (age - 0.12) * 0.55);
  const size = cfg.px * item.scale * pop;
  const rise = age * item.drift;
  const alpha = Math.min(1, t / 0.28) * cfg.alpha;
  const px = item.x + Math.sin(time * 2.1 + item.sway) * (item.size === 'big' ? 2 : 1.2);

  ctx.save();
  ctx.translate(px, item.y - rise);
  ctx.rotate(item.rot + Math.sin(time * 3 + item.sway) * 0.014);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.font = `${cfg.weight} ${size}px ${FONT.display}`;

  // Overload pulses: the word itself breathes while it is alive.
  if (item.tone === 'overload') {
    const pulse = 1 + Math.sin(time * 26) * 0.05;
    ctx.scale(pulse, pulse);
  }

  // Glow behind the glyphs: the loud end of the mix bleeds light.
  if (item.size !== 'small') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = `rgba(${tone.glow}, 0.9)`;
    ctx.shadowBlur = item.size === 'big' ? 26 : 12;
    ctx.fillStyle = `rgba(${tone.glow}, 0.30)`;
    ctx.fillText(item.word, 0, 0);
    ctx.restore();
  }

  // Dark rim, then a shadow offset under it, then the fill.
  if (item.size !== 'small') {
    ctx.fillStyle = 'rgba(2, 4, 6, 0.55)';
    ctx.fillText(item.word, cfg.shadow, cfg.shadow * 1.7);
  }
  ctx.strokeStyle = tone.rim;
  ctx.lineWidth = cfg.rim;
  ctx.strokeText(item.word, 0, 0);
  ctx.fillStyle = tone.fill;
  ctx.fillText(item.word, 0, 0);
  // A hot top edge: a second pass a hair up in the glow colour, clipped to the upper half.
  if (item.size === 'big') {
    ctx.save();
    ctx.globalAlpha = alpha * 0.5;
    ctx.fillStyle = `rgba(${tone.glow}, 0.85)`;
    ctx.fillText(item.word, 0, -size * 0.045);
    ctx.restore();
  }
  ctx.restore();
}
