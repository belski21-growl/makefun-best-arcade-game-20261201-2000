// Drawing: one function that paints a frame from the scene, in layers, back to front. The yard is
// blitted from a canvas baked once at boot; everything above it is drawn live. Nothing here decides
// a rule — it reads the scene and turns it into pixels.
import { FIELD, MAG, PALETTE, ORBIT, WAVES, TIPS, ENEMY } from './config.js';
import { buildArena } from './arena.js';
import { drawProps } from './props.js';
import { bakeLampLight, drawAtmosphere, drawLampFlicker, drawLampHeads, drawAmbient, makeAmbient } from './lighting.js';
import { drawMag, drawMagGlow } from './mag.js';
import { drawScrap, layoutOrbit, SCRAP_TYPES } from './scrap.js';
import { drawEnemy, drawEnemyPips } from './enemies.js';
import { drawBoss, drawBossTelegraph, drawOil } from './boss.js';
import { drawHud, drawMagRange, drawBossBar, drawBanner, drawOverlay, drawBossMoveText } from './hud.js';
import { drawMagneticThread, drawOrbitArcs, drawReleaseFan, drawRing, drawPopup, drawOrbitBand } from './fx.js';
import { drawSfx, bannerZones } from './sfx.js';
import { createRandom } from './random.js';

function tierFor(count) {
  let index = 0;
  for (let i = 0; i < ORBIT.tiers.length; i += 1) if (count >= ORBIT.tiers[i].at) index = i;
  return { index, ...ORBIT.tiers[index] };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  // The yard, baked once: floor art, then the machines standing on it, then the lamp light over both.
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = FIELD.width;
  floorCanvas.height = FIELD.height;
  const bakeCtx = floorCanvas.getContext('2d');
  const decorRandom = createRandom(0x5ca1ab1e);
  const arena = buildArena(decorRandom);
  bakeCtx.drawImage(arena.canvas, 0, 0);
  drawProps(bakeCtx, decorRandom);
  bakeLampLight(bakeCtx);

  const ambient = makeAmbient(createRandom(0x1234abcd), 104, 76);

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** The frame the playfield sits in: a dark bezel with a faint cool gradient, never flat black. */
  function drawBackdrop() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = PALETTE.void;
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a1118');
    g.addColorStop(0.5, '#060a0e');
    g.addColorStop(1, '#080d12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  /**
   * Paint one frame. `hud` may be null to suppress the HUD (used only by internal probes);
   * the review screenshots always get it.
   */
  function draw(scene, options = {}) {
    const time = scene.time;
    drawBackdrop();
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    // Shake: a small offset of the whole world, never of the HUD.
    const shake = scene.shake > 0 ? scene.shake : 0;
    const sx = shake ? (Math.random() - 0.5) * shake : 0;
    const sy = shake ? (Math.random() - 0.5) * shake * 0.6 : 0;
    ctx.save();
    ctx.translate(sx, sy);

    // 1. The yard and its baked light.
    ctx.drawImage(floorCanvas, 0, 0);

    // 2. Drifting light: flicker, embers, dust.
    drawLampFlicker(ctx, time);
    drawAmbient(ctx, ambient, time, options.dt ?? 1 / 60);
    drawLampHeads(ctx, time);

  // 2b. A boss intro card is world art, not HUD: painted here so the Titan stands in front of it.
  if (scene.banner && scene.banner.boss) drawBanner(ctx, scene.banner, time);

    // 3. Oil on the floor: sprayed by the Titan, drawn under everything that moves.
    for (const slick of scene.oil) drawOil(ctx, slick, time);

    // 4. Loose scrap on the floor, under everything that moves.
    for (const piece of scene.loose) {
      drawScrap(ctx, piece, piece.x, piece.y, 1, piece.spin, time);
    }

    // 5. The magnet's reach, only while it is working.
    const rangeAlpha = scene.mag.attracting ? 0.3 : 0;
    drawMagRange(ctx, scene.mag.x, scene.mag.y, MAG.attractRange, rangeAlpha);

    // 6. The Titan's telegraph, then the machines sorted by floor point. The Titan himself is
    // painted at the end of the world layer (see step 9): a boss frame must never lose the boss.
    if (scene.boss) drawBossTelegraph(ctx, scene.boss, time);
    if (scene.boss) drawBossMoveText(ctx, scene.boss, time);
    const sortedEnemies = [...scene.enemies].sort((a, b) => a.y - b.y);
    for (const enemy of sortedEnemies) {
      if (enemy.dead > 0) {
        // Wreck: a dim, flattened silhouette with smoke, fading out before the respawn.
        const fade = Math.min(1, enemy.dead / 1.1);
        ctx.save();
        ctx.globalAlpha = fade * 0.5;
        drawEnemy(ctx, enemy, time);
        ctx.restore();
        continue;
      }
      if (enemy.hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawEnemy(ctx, enemy, time);
        ctx.restore();
      } else {
        drawEnemy(ctx, enemy, time);
      }
      drawEnemyPips(ctx, enemy);
    }

    // 6. The orbit: far half behind Mag, near half in front, with threads to the reactor.
    const laid = layoutOrbit(scene.scrap, scene.mag.x, scene.mag.y, time);
    const back = laid.filter((item) => !item.front);
    const front = laid.filter((item) => item.front);
    drawOrbitBand(ctx, scene.mag.x, scene.mag.y, ORBIT.bands[scene.scrap.length >= 9 ? 2 : scene.scrap.length >= 5 ? 1 : 0], scene.scrap.length >= 3 ? 0.16 + scene.mag.charge * 0.12 : 0, time);

    for (const item of back) {
      if (scene.mag.attracting) {
        drawMagneticThread(ctx, item.wx, item.wy, scene.mag.x, scene.mag.y - 36, 0.35 + scene.mag.charge * 0.5, time, Math.sin(item.piece.wobble) * 40);
      }
      drawScrap(ctx, item.piece, item.wx, item.wy, item.scale, item.piece.spin + time * item.piece.spinRate, time);
    }

    // 7. Flying scrap, over the machines it is about to hit.
    for (const piece of scene.flying) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      drawScrap(ctx, piece, piece.x, piece.y, 1.05, piece.spin, time);
      ctx.restore();
      // Motion streak.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(piece.x, piece.y, piece.x - piece.vx * 0.05, piece.y - piece.vy * 0.05);
      g.addColorStop(0, 'rgba(150, 240, 250, 0.35)');
      g.addColorStop(1, 'rgba(150, 240, 250, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(piece.x, piece.y);
      ctx.lineTo(piece.x - piece.vx * 0.05, piece.y - piece.vy * 0.05);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Mag, her glow, and the near half of the ring.
    drawMagGlow(ctx, scene.mag);
    drawMag(ctx, scene.mag);

    for (const item of front) {
      if (scene.mag.attracting) {
        drawMagneticThread(ctx, item.wx, item.wy, scene.mag.x, scene.mag.y - 36, 0.35 + scene.mag.charge * 0.5, time, Math.cos(item.piece.wobble) * 40);
      }
      drawScrap(ctx, item.piece, item.wx, item.wy, item.scale, item.piece.spin + time * item.piece.spinRate, time);
    }
    drawOrbitArcs(ctx, laid, scene.mag.charge, time);

    // 9. Release feedback: the fan, expanding rings, sparks, popups.
    if (scene.releaseFlash > 0) {
      drawReleaseFan(ctx, scene.mag.x, scene.mag.y, scene.releaseAngle, scene.releaseFlash / 0.32, 260);
    }
    for (const ring of scene.rings) {
      const t = 1 - ring.life / ring.maxLife;
      drawRing(ctx, ring.x, ring.y, ring.radius + t * 90, (1 - t) * 0.55, ring.colour);
    }
    scene.particles.draw(ctx);
    const zones = bannerZones(scene);
    // SFX words over everything in the world: they are the loudest thing on the floor.
    for (const word of scene.sfx) drawSfx(ctx, word, time);
    // ...except the Titan. A boss frame exists to show the boss, so his body is painted last: a
    // word placed against a moving target may still graze him, and this makes that impossible.
    if (scene.boss && scene.boss.health > 0) {
      const boss = scene.boss;
      drawBoss(ctx, boss, time);
      // Whatever stands in front of the Titan (the player, a machine below his feet) is put back on
      // top, so painting him over the words never buries the thing the player is driving.
      if (scene.mag.y > boss.y) {
        drawMagGlow(ctx, scene.mag);
        drawMag(ctx, scene.mag);
      }
      for (const enemy of scene.enemies) {
        if (enemy.dead > 0 || enemy.y <= boss.y) continue;
        drawEnemy(ctx, enemy, time);
        drawEnemyPips(ctx, enemy);
      }
    }
    // Score numbers last of all: a damage figure printed on the Titan has to stay readable.
    for (const popup of scene.popups) drawPopup(ctx, popup, zones);

    ctx.restore();

    // 10. Atmosphere over the world, then the HUD, which the vignette must never dim.
    drawAtmosphere(ctx, time);

    if (options.hud !== false) {
      const tier = tierFor(scene.scrap.length);
      const waveSpec = WAVES[Math.min(WAVES.length - 1, scene.wave - 1)];
      // Threat read: the closest live machine, and how many are standing.
      let nearest = null;
      let nearestDist = Infinity;
      let alive = 0;
      for (const enemy of scene.enemies) {
        if (enemy.dead > 0) continue;
        alive += 1;
        const d = Math.hypot(enemy.x - scene.mag.x, enemy.y - scene.mag.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = enemy;
        }
      }
      const chargeState = scene.mag.charge > 0.86 ? 'OVERLOADED' : scene.mag.attracting && scene.mag.charge > 0.22 ? 'CHARGING' : scene.mag.charge > 0.06 ? 'COOLING' : 'IDLE';
      drawHud(ctx, {
        score: scene.score,
        best: scene.best,
        combo: scene.combo,
        comboLast: scene.lastPoints,
        comboFrac: Math.max(0, Math.min(1, scene.comboTimer / 2.4)),
        wave: scene.wave,
        waveTotal: scene.waveTotal,
        waveProgress: scene.waveProgress,
        waveName: waveSpec.name,
        waveObjective: waveSpec.objective,
        waveKills: scene.waveKills,
        waveQuota: scene.waveQuota,
        kills: scene.kills,
        lives: scene.lives,
        maxLives: scene.maxLives,
        scrap: scene.scrap.length,
        maxScrap: ORBIT.maxPieces,
        tierIndex: tier.index,
        tierName: tier.name,
        charge: scene.mag.charge,
        chargeState,
        attracting: scene.mag.attracting,
        time,
        log: scene.log,
        stats: scene.stats,
        nearest: nearest ? { name: ENEMY[nearest.kind]?.name ?? 'MACHINE', dist: nearestDist, health: nearest.health, maxHealth: nearest.maxHealth } : null,
        alive,
        tip: TIPS[Math.floor(time / 8) % TIPS.length],
        boss: scene.boss && scene.boss.health > 0 ? { phase: scene.boss.phase, frac: scene.boss.health / scene.boss.maxHealth, move: scene.boss.moveName, pose: scene.boss.pose, telegraph: scene.boss.telegraph } : null,
      });
      if (scene.boss && scene.boss.health > 0) drawBossBar(ctx, scene.boss);
      if (!scene.banner || !scene.banner.boss) drawBanner(ctx, scene.banner, time);
      if (scene.state === 'paused' || scene.state === 'gameover' || scene.state === 'victory') {
        drawOverlay(ctx, scene.state === 'paused' ? 'paused' : scene.state === 'victory' ? 'victory' : 'gameover', { score: scene.score, best: scene.best, wave: scene.wave }, time);
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}

export { SCRAP_TYPES };
