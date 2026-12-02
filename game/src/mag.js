// MAG, the salvage robot: everything about how she looks. A compact ivory-armoured body with an
// oversized sensor head, a layered magnetic reactor in the chest, two articulated arms with magnet
// grippers and two short legs with wide feet — plus the animation states the game drives: idle bob,
// walking gait, lean into movement, arms reaching toward what the magnet is pulling, eyes that
// narrow when charging and flash when overloaded.
import { PALETTE, MAG } from './config.js';
import { bolt, fillRound, linearGradient, roundPath } from './paint.js';

const BODY = {
  torsoTop: -57,
  torsoBottom: -16,
  halfWidth: 23,
  reactor: { x: 0, y: -37, r: 14.5 },
  head: { x: 0, y: -74, w: 30, h: 22 },
  shoulder: 21,
  hip: 10.5,
};

/** Two-bone IK: the elbow that puts the hand at (hx,hy) from (sx,sy), bending outward (`side`). */
function elbow(sx, sy, hx, hy, upper, lower, side) {
  const dx = hx - sx;
  const dy = hy - sy;
  const dist = Math.min(Math.hypot(dx, dy), upper + lower - 0.01);
  const a = Math.atan2(dy, dx);
  const cos = (upper * upper + dist * dist - lower * lower) / (2 * upper * dist);
  const bend = Math.acos(Math.max(-1, Math.min(1, cos))) * side;
  return { x: sx + Math.cos(a + bend) * upper, y: sy + Math.sin(a + bend) * upper };
}

function leg(ctx, hipX, hipY, kneeX, kneeY, footX, footY, tone) {
  // Thigh and shin: rounded struts with a visible joint between them.
  ctx.lineCap = 'round';
  ctx.strokeStyle = tone.dark;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.stroke();
  ctx.strokeStyle = tone.mid;
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.stroke();
  // Knee joint disc.
  ctx.beginPath();
  ctx.arc(kneeX, kneeY, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = tone.joint;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Shin down to the ankle.
  ctx.strokeStyle = tone.dark;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(kneeX, kneeY);
  ctx.lineTo(footX, footY);
  ctx.stroke();
  ctx.strokeStyle = tone.light;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(kneeX - 0.6, kneeY);
  ctx.lineTo(footX - 0.6, footY);
  ctx.stroke();
  // Wide mechanical foot with a toe plate.
  fillRound(ctx, footX - 9, footY - 2.5, 19, 7, 3, linearGradient(ctx, footX - 9, footY - 2.5, footX + 10, footY + 4.5, [[0, tone.light], [1, tone.dark]]));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(footX - 9, footY + 3.4, 19, 1.6);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(footX + 5, footY - 1.5, 3, 5);
}

function arm(ctx, side, aim, extend, tone, charge) {
  const sx = side * BODY.shoulder;
  const sy = -49;
  // The hand reaches out when the magnet works, otherwise rests at the hip.
  const reach = 15 + extend * 9 + charge * 3;
  const hx = sx + side * (Math.cos(aim) * reach * 0.5 + reach * 0.62);
  const hy = sy + Math.sin(aim) * reach * 0.35 + 8 + extend * 3;
  const e = elbow(sx, sy, hx, hy, 14, 13, side);
  // Upper arm, forearm and the gripper at the hand.
  ctx.lineCap = 'round';
  ctx.strokeStyle = tone.dark;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(e.x, e.y);
  ctx.stroke();
  ctx.strokeStyle = tone.mid;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(e.x, e.y);
  ctx.stroke();
  ctx.strokeStyle = tone.dark;
  ctx.lineWidth = 6.4;
  ctx.beginPath();
  ctx.moveTo(e.x, e.y);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.strokeStyle = tone.light;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(e.x, e.y);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  // Shoulder and elbow joints.
  for (const [jx, jy, jr] of [[sx, sy, 6], [e.x, e.y, 4]]) {
    ctx.beginPath();
    ctx.arc(jx, jy, jr, 0, Math.PI * 2);
    ctx.fillStyle = tone.joint;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Magnet gripper: two prongs that open with the charge.
  const ga = Math.atan2(hy - e.y, hx - e.x);
  const open = 0.32 + charge * 0.42;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(ga);
  ctx.fillStyle = tone.dark;
  roundPath(ctx, -3, -5.2, 8, 10.4, 3);
  ctx.fill();
  ctx.strokeStyle = charge > 0.65 ? 'rgba(120, 238, 246, 0.95)' : 'rgba(120, 190, 200, 0.5)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(4, dir * 1.6);
    ctx.quadraticCurveTo(9, dir * (4 + open * 5), 13.5, dir * (3 + open * 9));
    ctx.stroke();
  }
  ctx.restore();
  void BODY;
  return { hx, hy };
}

function head(ctx, charge, eyeState, time) {
  const { x, y, w, h } = BODY.head;
  // Neck.
  ctx.fillStyle = '#2a333b';
  ctx.fillRect(x - 5, y + h - 4, 10, 8);
  // Helmet: a rounded housing with a slight forward tilt.
  ctx.save();
  ctx.translate(0, y);
  ctx.rotate(-0.02);
  fillRound(ctx, -w / 2, -h / 2, w, h, 7, linearGradient(ctx, -w / 2, -h / 2, w / 2, h / 2, [[0, PALETTE.ivoryEdge], [0.35, PALETTE.ivory], [1, '#9c917a']]));
  // Helmet rim light: bright ivory edge on the upper-left so the head reads against the dark floor.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.95)';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  roundPath(ctx, -w / 2, -h / 2, w, h, 7);
  // Clip to upper-left half of the helmet.
  ctx.clip();
  ctx.stroke();
  ctx.restore();
  // Dark glass face panel, inset.
  fillRound(ctx, -w / 2 + 4.5, -h / 2 + 5.5, w - 9, h - 10.5, 4.5, linearGradient(ctx, 0, -h / 2 + 5, 0, h / 2 - 4, [[0, '#0b1a20'], [1, '#071014']]));
  // Glass sheen across the top-left.
  ctx.save();
  roundPath(ctx, -w / 2 + 4.5, -h / 2 + 5.5, w - 9, h - 10.5, 4.5);
  ctx.clip();
  ctx.fillStyle = 'rgba(120, 200, 210, 0.1)';
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 4, -h / 2 + 5);
  ctx.lineTo(2, -h / 2 + 5);
  ctx.lineTo(-8, h / 2 - 4);
  ctx.lineTo(-w / 2 + 4, h / 2 - 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Eyes: two cyan lozenges; shape and glow follow the state.
  const narrow = eyeState === 'charge' ? 0.55 : eyeState === 'overload' ? 1.15 : 1;
  const eyeGlow = eyeState === 'overload' ? 1 : eyeState === 'charge' ? 0.85 : 0.7;
  const eyeY = 0.5;
  for (const ex of [-7.2, 7.2]) {
    ctx.save();
    ctx.translate(ex, eyeY);
    ctx.scale(1, narrow);
    ctx.shadowColor = 'rgba(120, 244, 252, 0.95)';
    ctx.shadowBlur = 9 * eyeGlow;
    ctx.fillStyle = eyeState === 'hurt' ? '#ff9a66' : '#bdfaff';
    roundPath(ctx, -4.6, -2.6, 9.2, 5.2, 2.6);
    ctx.fill();
    ctx.restore();
    // A hot core and a darker top lip make the eye read as a light behind glass.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    roundPath(ctx, ex - 2.4, eyeY - 1.2, 4.8, 2.4, 1.2);
    ctx.fill();
  }
  // Helmet seams, side vents and bolts.
  ctx.strokeStyle = 'rgba(70, 62, 50, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 2, -h / 2 + 3);
  ctx.lineTo(w / 2 - 4, -h / 2 + 3);
  ctx.stroke();
  ctx.fillStyle = 'rgba(40, 46, 50, 0.65)';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(w / 2 - 2.5, -6 + i * 4.4, 3.4, 2.4);
  for (let i = 0; i < 3; i += 1) ctx.fillRect(-w / 2 - 0.9, -6 + i * 4.4, 3.4, 2.4);
  bolt(ctx, -w / 2 + 4.4, -h / 2 + 4.4, 1.9);
  bolt(ctx, w / 2 - 4.4, -h / 2 + 4.4, 1.9);
  // Antenna with its warning bead.
  ctx.strokeStyle = '#4a545c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(9, -h / 2 + 1);
  ctx.lineTo(13, -h / 2 - 8);
  ctx.stroke();
  const bead = 0.55 + Math.sin(time * (eyeState === 'overload' ? 22 : 5)) * 0.45;
  ctx.beginPath();
  ctx.arc(13.2, -h / 2 - 9.6, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = eyeState === 'overload' || eyeState === 'charge' ? `rgba(255, 138, 60, ${0.55 + bead * 0.45})` : 'rgba(120, 230, 240, 0.6)';
  ctx.fill();
  ctx.restore();
}

function torso(ctx, charge, time) {
  const top = BODY.torsoTop;
  const bottom = BODY.torsoBottom;
  const hw = BODY.halfWidth;
  // Silhouette: broad shoulders, a waist, a chest plate proud of the frame.
  ctx.beginPath();
  ctx.moveTo(-hw + 3, top + 2);
  ctx.quadraticCurveTo(-hw, top + 12, -hw - 1, top + 22);
  ctx.quadraticCurveTo(-hw - 2, top + 30, -hw + 4, top + 34);
  ctx.quadraticCurveTo(-hw + 6, bottom - 6, -hw + 2, bottom);
  ctx.quadraticCurveTo(0, bottom + 4, hw - 2, bottom);
  ctx.quadraticCurveTo(hw - 6, bottom - 6, hw - 4, top + 34);
  ctx.quadraticCurveTo(hw + 2, top + 30, hw + 1, top + 22);
  ctx.quadraticCurveTo(hw, top + 12, hw - 3, top + 2);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -hw, top, hw, bottom, [[0, PALETTE.ivoryEdge], [0.28, PALETTE.ivory], [0.62, PALETTE.ivoryMid], [1, '#7f7764']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(18, 22, 24, 0.85)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Rim light: a bright ivory edge along the upper-left armour so it reads against the dark floor.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.95)';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-hw + 3, top + 2);
  ctx.quadraticCurveTo(-hw, top + 12, -hw - 1, top + 22);
  ctx.quadraticCurveTo(-hw - 2, top + 30, -hw + 4, top + 34);
  ctx.quadraticCurveTo(-hw + 6, bottom - 6, -hw + 2, bottom);
  ctx.quadraticCurveTo(0, bottom + 4, hw - 2, bottom);
  ctx.quadraticCurveTo(hw - 6, bottom - 6, hw - 4, top + 34);
  ctx.quadraticCurveTo(hw + 2, top + 30, hw + 1, top + 22);
  ctx.quadraticCurveTo(hw, top + 12, hw - 3, top + 2);
  ctx.closePath();
  // Clip to the upper-left quadrant of the torso so the rim reads as a directional edge.
  ctx.clip();
  ctx.stroke();
  ctx.restore();
  // Lower belly plate, darker, with vents.
  ctx.beginPath();
  ctx.moveTo(-hw + 6, top + 34);
  ctx.quadraticCurveTo(-hw + 8, bottom - 4, -hw + 4, bottom - 1);
  ctx.quadraticCurveTo(0, bottom + 3, hw - 4, bottom - 1);
  ctx.quadraticCurveTo(hw - 8, bottom - 4, hw - 6, top + 34);
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, 0, top + 34, 0, bottom, [[0, '#b0a48b'], [1, '#6c6454']]);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = 'rgba(30, 34, 36, 0.55)';
    ctx.fillRect(-11, top + 38 + i * 4.4, 22, 2.2);
  }
  // Chest bevel: a lighter plate over the left side, a shade over the right.
  ctx.beginPath();
  ctx.moveTo(-hw + 4, top + 6);
  ctx.quadraticCurveTo(-2, top + 2, 8, top + 7);
  ctx.lineTo(6, top + 24);
  ctx.quadraticCurveTo(-6, top + 20, -hw + 3, top + 24);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fill();
  // Panel seams and bolts.
  ctx.strokeStyle = 'rgba(60, 54, 44, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-hw + 5, top + 30);
  ctx.lineTo(hw - 5, top + 30);
  ctx.stroke();
  bolt(ctx, -hw + 6, top + 8, 2.1);
  bolt(ctx, hw - 6, top + 8, 2.1);
  bolt(ctx, -hw + 5, top + 26, 1.8);
  bolt(ctx, hw - 5, top + 26, 1.8);
  // Hazard chevron chipped onto the right hip.
  ctx.save();
  ctx.beginPath();
  ctx.rect(hw - 12, bottom - 14, 9, 12);
  ctx.clip();
  ctx.rotate(-0.35);
  ctx.fillStyle = 'rgba(214, 156, 48, 0.85)';
  ctx.fillRect(hw - 20, bottom - 20, 6, 26);
  ctx.fillStyle = 'rgba(28, 30, 30, 0.9)';
  ctx.fillRect(hw - 13, bottom - 20, 5, 26);
  ctx.restore();
  // Wear: a few bright scratches on the armour.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-hw + 8, top + 12);
  ctx.lineTo(-hw + 13, top + 16);
  ctx.moveTo(-hw + 9, top + 15);
  ctx.lineTo(-hw + 12, top + 20);
  ctx.stroke();
}

function reactor(ctx, charge, time) {
  const { x, y, r } = BODY.reactor;
  const pulse = 0.5 + 0.5 * Math.sin(time * (3 + charge * 7));
  // Housing ring: six lugs around a steel collar.
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
    const px = Math.cos(a) * (r + 2.6);
    const py = Math.sin(a) * (r + 2.6);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = linearGradient(ctx, -r, -r, r, r, [[0, '#9aa5ae'], [0.5, '#4d5860'], [1, '#1e262c']]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    bolt(ctx, Math.cos(a) * (r + 0.4), Math.sin(a) * (r + 0.4), 1.7);
  }
  // Inner collar.
  ctx.beginPath();
  ctx.arc(0, 0, r - 2.4, 0, Math.PI * 2);
  ctx.fillStyle = linearGradient(ctx, -r, -r, r, r, [[0, '#232c33'], [1, '#0b1013']]);
  ctx.fill();
  // Energy core: a radial cyan well whose brightness follows the charge.
  const core = 0.35 + charge * 0.65;
  const g = ctx.createRadialGradient(-1.5, -1.5, 0.5, 0, 0, r - 3.2);
  g.addColorStop(0, `rgba(232, 255, 255, ${0.95})`);
  g.addColorStop(0.35, `rgba(126, 246, 255, ${0.65 + core * 0.35})`);
  g.addColorStop(0.75, `rgba(31, 150, 170, ${0.55 + core * 0.3})`);
  g.addColorStop(1, 'rgba(10, 64, 78, 0.9)');
  ctx.beginPath();
  ctx.arc(0, 0, r - 3.2, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  // Three spokes turning inside the well.
  ctx.strokeStyle = `rgba(226, 255, 255, ${0.35 + charge * 0.4})`;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i += 1) {
    const a = time * (1.1 + charge * 2.4) + (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r * 0.5), Math.sin(a) * (r * 0.5));
    ctx.lineTo(Math.cos(a + 0.5) * (r * 0.5), Math.sin(a + 0.5) * (r * 0.5));
    ctx.stroke();
  }
  // Iris: a dark iris ring that opens with charge.
  ctx.beginPath();
  ctx.arc(0, 0, 3.4 + charge * 2.2, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(240, 255, 255, ${0.5 + pulse * 0.5})`;
  ctx.fill();
  // Heat ring on the armour around the core.
  ctx.strokeStyle = `rgba(96, 240, 250, ${0.12 + charge * 0.3})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r + 5.5 + pulse * 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function backpack(ctx, tone) {
  // Utility pack slung on the left, with a capacitor and two hoses running into the chest.
  ctx.save();
  ctx.translate(-16, -44);
  ctx.rotate(-0.08);
  fillRound(ctx, -8, -14, 17, 30, 5, linearGradient(ctx, -8, -14, 9, 16, [[0, '#59636c'], [1, '#242c33']]));
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 1.3;
  roundPath(ctx, -8, -14, 17, 30, 5);
  ctx.stroke();
  // Capacitor bottle.
  fillRound(ctx, -4, -10, 8, 13, 3.5, linearGradient(ctx, -4, -10, 4, 3, [[0, '#5fd2dc'], [0.5, '#1d6d78'], [1, '#0d2f35']]));
  ctx.fillStyle = 'rgba(220, 255, 255, 0.5)';
  ctx.fillRect(-2.6, -8.6, 1.8, 8);
  // Valve and hoses.
  ctx.strokeStyle = tone.dark;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.quadraticCurveTo(12, 2, 10, 12);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 122, 44, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.quadraticCurveTo(12, 2, 10, 12);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw Mag. `mag` carries the pose the world has already worked out:
 * x, y (floor point), aim (radians, the cursor), lean (radians), walk (0..1 gait phase),
 * charge (0..1), eyeState, time.
 */
export function drawMag(ctx, mag) {
  const tone = { light: '#c8cdd3', mid: '#8b939c', dark: '#333c44', joint: '#5d6771' };
  const charge = mag.charge ?? 0;
  const walk = mag.walk ?? 0;
  const gait = Math.sin(walk * Math.PI * 2);
  const bob = Math.sin(walk * Math.PI * 4) * 1.1;

  ctx.save();
  ctx.translate(mag.x, mag.y);
  // Lean into travel is a small body rotation; the sprite itself never turns upside down, so the
  // face stays readable at every heading.
  ctx.rotate((mag.lean ?? 0) * 0.5);
  ctx.translate(0, bob * 0.4);
  // Scale the whole sprite so Mag dominates the frame.
  ctx.scale(MAG.scale, MAG.scale);

  // Machine shadow: two soft ellipses, the wider one from the ambient lamp.
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(1, 2, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Back leg first, so the front one overlaps it.
  leg(ctx, -BODY.hip, -19 + gait * 1.6, -13 + gait * 3.4, -9, -12 + gait * 4.6, -1, tone);
  backpack(ctx, tone);
  arm(ctx, -1, mag.aim ?? Math.PI * 0.85, charge, tone, charge);

  torso(ctx, charge, mag.time);
  reactor(ctx, charge, mag.time);

  leg(ctx, BODY.hip, -19 - gait * 1.6, 13 - gait * 3.4, -9, 12 - gait * 4.6, -1, tone);
  head(ctx, charge, mag.eyeState ?? 'calm', mag.time);
  arm(ctx, 1, mag.aim ?? Math.PI * 0.15, charge, tone, charge);

  // Small tool clipped to the right hip: a wrench head.
  ctx.save();
  ctx.translate(BODY.halfWidth + 1, -22);
  ctx.rotate(0.5);
  ctx.fillStyle = '#3a444c';
  ctx.fillRect(-1.5, 0, 3, 9);
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#6a747d';
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** The light Mag throws on the floor and the air, drawn additively after the world. */
export function drawMagGlow(ctx, mag) {
  const charge = mag.charge ?? 0;
  const r = (54 + charge * 74) * MAG.scale;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(mag.x, mag.y - 34 * MAG.scale, 2, mag.x, mag.y - 34 * MAG.scale, r);
  g.addColorStop(0, `rgba(120, 246, 255, ${0.18 + charge * 0.18})`);
  g.addColorStop(0.45, `rgba(46, 158, 178, ${0.08 + charge * 0.12})`);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(mag.x, mag.y - 34 * MAG.scale, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
