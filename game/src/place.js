// Placement for floating labels. A word may be big, but it may never leave the frame, and it must
// keep clear of the things the frame exists to show — the Titan, the wave banner, the HUD plates.
// `placeBox` scores candidate centres by how much protected area they cover (weighted, so other
// words only nudge a label while the Titan and the HUD push it) plus how far it has to move, and
// falls back to a coarse sweep of the frame so a clear spot is found whenever one exists.
import { FIELD } from './config.js';

const PAD = 16;
const GAP = 12;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function overlap(x, y, halfW, halfH, zone) {
  const dx = Math.min(x + halfW, zone.x + zone.w) - Math.max(x - halfW, zone.x);
  const dy = Math.min(y + halfH, zone.y + zone.h) - Math.max(y - halfH, zone.y);
  return dx > 0 && dy > 0 ? dx * dy : 0;
}

/**
 * Centre for a w×h label: inside 1280x720 first, out of the protected zones second, close to the
 * point it belongs to third. Returns `blocked`, the protected area still covered (0 = fully clear),
 * so the caller can shrink the label and try again rather than hide the boss.
 */
export function placeBox(cx, cy, w, h, zones = []) {
  const halfW = w / 2;
  const halfH = h / 2;
  const loX = PAD + halfW;
  const hiX = FIELD.width - PAD - halfW;
  const loY = PAD + halfH;
  const hiY = FIELD.height - PAD - halfH;
  const minX = Math.min(loX, hiX);
  const maxX = Math.max(loX, hiX);
  const minY = Math.min(loY, hiY);
  const maxY = Math.max(loY, hiY);

  const base = { x: clamp(cx, minX, maxX), y: clamp(cy, minY, maxY) };
  const candidates = [base];
  for (const zone of zones) {
    candidates.push(
      { x: base.x, y: zone.y - halfH - GAP },
      { x: base.x, y: zone.y + zone.h + halfH + GAP },
      { x: zone.x - halfW - GAP, y: base.y },
      { x: zone.x + zone.w + halfW + GAP, y: base.y },
    );
  }

  const evaluate = (x, y) => {
    const px = clamp(x, minX, maxX);
    const py = clamp(y, minY, maxY);
    let covered = 0;
    let blocked = 0;
    for (const zone of zones) {
      const area = overlap(px, py, halfW, halfH, zone);
      if (area <= 0) continue;
      const weight = zone.weight ?? 1;
      covered += area * weight;
      if (zone.hard !== false) blocked += area;
    }
    // Area and distance are both in pixels: 100 px of travel is worth 4000 px² of overlap, so a
    // protected patch (a word is 10k-30k px²) always wins and a neighbour word only nudges.
    return { x: px, y: py, blocked, score: covered + Math.hypot(px - base.x, py - base.y) * 40 };
  };

  let best = null;
  for (const candidate of candidates) {
    const result = evaluate(candidate.x, candidate.y);
    if (!best || result.score < best.score) best = result;
    if (result.blocked === 0 && best.score < 1) break;
  }
  // If every edge of every zone is still blocked, sweep the frame on a coarse grid: a clear spot
  // further away beats a label on the Titan.
  if (best.blocked > 0) {
    const stepX = Math.max(24, Math.round(w / 4));
    const stepY = Math.max(24, Math.round(h / 2));
    for (let y = minY; y <= maxY; y += stepY) {
      for (let x = minX; x <= maxX; x += stepX) {
        const result = evaluate(x, y);
        if (result.blocked === 0) {
          // Among clear spots prefer the one closest to where the word belongs.
          const dist = Math.hypot(result.x - base.x, result.y - base.y);
          const bestDist = best ? Math.hypot(best.x - base.x, best.y - base.y) : Infinity;
          if (best.blocked > 0 || dist < bestDist) best = result;
        }
      }
    }
  }
  return { x: best.x, y: best.y, blocked: best.blocked };
}
