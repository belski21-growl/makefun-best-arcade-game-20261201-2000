// The brush set: vector primitives every sprite and panel is built from — rounded plates, chamfered
// industrial panels, metal gradients, bolts, rivets, hazard bands, soft shadows, glow halos and
// tracked stencil text. Nothing here knows a game rule; it only turns shapes into pixels.
import { FONT } from './config.js';

export function roundPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function fillRound(ctx, x, y, w, h, r, fill) {
  roundPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A panel with its corners cut at 45 degrees: the industrial plate shape the HUD and props use. */
export function chamferPath(ctx, x, y, w, h, cut) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

export function linearGradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

export function radialGradient(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

/** A soft round shadow under something standing on the floor. */
export function groundShadow(ctx, x, y, rx, ry, alpha = 0.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(0, 0, 0, ${alpha})`);
  g.addColorStop(0.55, `rgba(0, 0, 0, ${alpha * 0.55})`);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A hexagonal steel bolt seen from above, with a slot and a light on its upper-left edge. */
export function bolt(ctx, x, y, r, light = '#8e9ba8', dark = '#2a333d') {
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, x - r, y - r, x + r, y + r, [[0, light], [0.5, '#4a5661'], [1, dark]]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = Math.max(0.6, r * 0.16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.45, y + r * 0.1);
  ctx.lineTo(x + r * 0.45, y - r * 0.1);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = Math.max(0.5, r * 0.22);
  ctx.stroke();
}

/** Yellow-black diagonal hazard paint, clipped to the rect given. */
export function hazardBand(ctx, x, y, w, h, stripe = 14, alpha = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#b98b2c';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#1b2026';
  for (let i = -h; i < w + h; i += stripe * 2) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + stripe, y + h);
    ctx.lineTo(x + i + stripe + h, y);
    ctx.lineTo(x + i + h, y);
    ctx.closePath();
    ctx.fill();
  }
  if (alpha < 1) {
    ctx.globalAlpha = 1 - alpha;
    ctx.fillStyle = '#0c1116';
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

/** An additive halo: light bleeding into the dark. */
export function glow(ctx, x, y, radius, colour, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, colour);
  g.addColorStop(0.35, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Text with manual letter tracking (canvas letterSpacing is not dependable everywhere). Returns the
 * drawn width. `align` is left, centre or right, measured from x.
 */
export function stencil(ctx, value, x, y, size, colour, tracking = 0, align = 'left', family = FONT.display) {
  ctx.save();
  ctx.font = `700 ${size}px ${family}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const chars = [...value];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((sum, w) => sum + w, 0) + tracking * (chars.length - 1);
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  ctx.fillStyle = colour;
  for (let i = 0; i < chars.length; i += 1) {
    ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + tracking;
  }
  ctx.restore();
  return total;
}

/** Outlined text: a dark rim grown behind the glyphs, for numerals over busy art. */
export function stencilOutlined(ctx, value, x, y, size, colour, track = 0, align = 'left', rim = 'rgba(3,7,10,0.85)', rimWidth = 4) {
  ctx.save();
  ctx.font = `700 ${size}px ${FONT.display}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const chars = [...value];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((sum, w) => sum + w, 0) + track * (chars.length - 1);
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  ctx.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass += 1) {
    let at = cursor;
    for (let i = 0; i < chars.length; i += 1) {
      if (pass === 0) {
        ctx.strokeStyle = rim;
        ctx.lineWidth = rimWidth;
        ctx.strokeText(chars[i], at, y);
      } else {
        ctx.fillStyle = colour;
        ctx.fillText(chars[i], at, y);
      }
      at += widths[i] + track;
    }
  }
  ctx.restore();
  return total;
}

/** The vendored faces, loaded before the first frame so no text ever paints in a fallback face. */
export async function loadFonts() {
  const faces = [
    new FontFace('MagDisplay', 'url(./assets/fonts/DejaVuSans-Bold.ttf)', { weight: '700' }),
    new FontFace('MagMono', 'url(./assets/fonts/DejaVuSansMono-Bold.ttf)', { weight: '700' }),
  ];
  await Promise.all(
    faces.map(async (face) => {
      try {
        await face.load();
        document.fonts.add(face);
      } catch {
        // A face that fails to load falls back to the stack named in config; the game still runs.
      }
    }),
  );
}
