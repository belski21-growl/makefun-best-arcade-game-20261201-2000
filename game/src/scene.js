// The world: Mag's position and pose, the scrap she has hold of or has left loose on the floor, the
// machines working the yard, the run state (lives, waves, pause, game over) and the Scrap Titan that
// closes it out. Every number here comes from config.js; every draw call lives in render.js.
import { FIELD, MAG, ENEMY, ORBIT, WAVES, BOSS, AMBIENT } from './config.js';
import { between, createRandom, intBetween, pick } from './random.js';
import { buildStartingScrap, makeScrap, layoutOrbit } from './scrap.js';
import { createParticles, burstSparks } from './fx.js';
import { spawnSfx } from './sfx.js';

const SPAWN_MARGIN = 96;
const CAPACITY = ORBIT.maxPieces;

function clampToArena(x, y) {
  return {
    x: Math.max(64, Math.min(FIELD.width - 64, x)),
    y: Math.max(78, Math.min(FIELD.height - 84, y)),
  };
}

function spawnEnemy(random, kind, x, y) {
  const spec = ENEMY[kind] ?? ENEMY.runner;
  return {
    kind,
    x,
    y,
    baseHeading: between(random, 0, Math.PI * 2),
    heading: 0,
    speed: spec.speed,
    health: spec.health,
    maxHealth: spec.health,
    radius: spec.radius,
    seed: random(),
    dead: 0,
    hitFlash: 0,
  };
}

/** A spawn point just off the walls, so machines walk in rather than pop into the fight. */
function spawnPoint(random) {
  const edge = intBetween(random, 0, 3);
  if (edge === 0) return { x: between(random, 140, FIELD.width - 140), y: 92 };
  if (edge === 1) return { x: between(random, 140, FIELD.width - 140), y: FIELD.height - 108 };
  if (edge === 2) return { x: 108, y: between(random, 150, FIELD.height - 150) };
  return { x: FIELD.width - 108, y: between(random, 150, FIELD.height - 150) };
}

export function createScene({ seed = 7, scrapCount = 12, startWave = 1 } = {}) {
  const random = createRandom(seed);
  const scene = {
    time: 0,
    random,
    state: 'playing',
    mag: {
      x: FIELD.width / 2,
      y: FIELD.height / 2 + 40,
      vx: 0,
      vy: 0,
      aim: 0,
      lean: 0,
      walk: 0,
      speed: 0,
      charge: 0,
      attracting: false,
      eyeState: 'calm',
      time: 0,
      invuln: 0,
      dash: 0,
      dashCooldown: 0,
      dashAngle: 0,
      slide: 0,
    },
    scrap: buildStartingScrap(random, scrapCount),
    loose: [],
    flying: [],
    enemies: [],
    particles: createParticles(420),
    popups: [],
    sfx: [],
    sfxGap: {},
    log: [],
    stats: { pulled: 0, flung: 0, damage: 0, heaviest: 0 },
    humTimer: 0.4,
    pullShown: 0,
    rings: [],
    oil: [],
    boss: null,
    best: 41250,
    score: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    lastPoints: 0,
    wave: startWave,
    waveTotal: 6,
    waveProgress: 0,
    waveQuota: 5,
    waveKills: 0,
    waveDelay: 0,
    spawnQueue: [],
    spawnTimer: 0,
    lives: 3,
    maxLives: 3,
    kills: 0,
    releaseFlash: 0,
    releaseAngle: 0,
    shake: 0,
    banner: null,
    tierShown: -1,
    ambient: null,
    gameOverTimer: 0,
    victory: false,
  };

  // Scrap already lying in the yard: loose pieces the magnet can take without a fight.
  for (let i = 0; i < 14; i += 1) {
    const piece = makeScrap(random);
    const side = intBetween(random, 0, 3);
    const x = side === 0 ? between(random, 120, FIELD.width - 120) : side === 1 ? between(random, 96, 280) : side === 2 ? between(random, FIELD.width - 280, FIELD.width - 96) : between(random, 120, FIELD.width - 120);
    const y = side === 2 || side === 3 ? between(random, 110, 300) : between(random, 400, FIELD.height - 120);
    scene.loose.push({ ...piece, x, y, spin: between(random, 0, Math.PI * 2), vx: 0, vy: 0 });
  }

  if (startWave <= 1) {
    // Machines in the yard, spread so each silhouette is clear of the next.
    const placed = [
      ['runner', 300, 250],
      ['runner', 980, 300],
      ['runner', 350, 560],
      ['drone', 1010, 520],
      ['runner', 760, 168],
      ['drone', 240, 430],
      ['brute', 880, 420],
    ];
    for (const [kind, x, y] of placed) scene.enemies.push(spawnEnemy(random, kind, x, y));
  }

  startWaveOf(scene, startWave, true);
  return scene;
}

function addPopup(scene, x, y, text, colour, size) {
  scene.popups.push({ x, y, text, colour, life: 1.05, maxLife: 1.05, size: size ?? 17 });
  // A full ring landing on one target can produce a dozen numbers in a few frames; keep the
  // newest so the stack stays a readable column instead of a smear.
  if (scene.popups.length > 12) scene.popups.splice(0, scene.popups.length - 12);
}

/**
 * A sound-effect word, gated by a per-word cooldown so a spread of hits does not stack ten CLANKs
 * at once. The spec (size class, colour tone) lives in sfx.js; an unapproved word is dropped there.
 */
function addSfx(scene, word, x, y, gap = 0, opts = {}) {
  if (gap > 0 && (scene.sfxGap[word] ?? 0) > 0) return;
  if (gap > 0) scene.sfxGap[word] = gap;
  spawnSfx(scene, word, x, y, opts);
}

/** One line in the HUD's system log; newest first, five kept. */
function addLog(scene, text, colour = 'rgba(196, 226, 238, 0.92)') {
  scene.log.unshift({ text, colour, at: scene.time });
  if (scene.log.length > 5) scene.log.length = 5;
}

function addRing(scene, x, y, radius, colour, life = 0.55) {
  scene.rings.push({ x, y, radius, colour, life, maxLife: life });
}

/** Queue the machines for a wave and raise its banner. */
function startWaveOf(scene, index, silent = false) {
  const wave = WAVES[Math.min(WAVES.length - 1, index - 1)];
  scene.wave = index;
  addLog(scene, `WAVE ${String(index).padStart(2, '0')} — ${wave.name}`, 'rgba(150, 224, 236, 0.95)');
  scene.waveKills = 0;
  scene.waveQuota = wave.quota;
  scene.waveProgress = 0;
  scene.waveDelay = 0;
  scene.spawnQueue = [];
  scene.spawnTimer = 0;
  if (wave.boss) {
    spawnBoss(scene);
    return;
  }
  // Every enemy of the wave, spread over the next few seconds.
  for (let i = 0; i < wave.quota; i += 1) scene.spawnQueue.push(pick(scene.random, wave.mix));
  scene.spawnTimer = silent ? 1.4 : 0.6;
  if (!silent) {
    scene.banner = { text: `WAVE ${String(index).padStart(2, '0')}`, sub: wave.name, life: 2.6, maxLife: 2.6, boss: false };
  } else {
    scene.banner = { text: `WAVE ${String(index).padStart(2, '0')}`, sub: wave.name, life: 2.2, maxLife: 2.2, boss: false };
  }
}

function spawnBoss(scene) {
  scene.boss = {
    x: FIELD.width / 2 + 180,
    y: 520,
    health: BOSS.health,
    maxHealth: BOSS.health,
    phase: 1,
    phaseShown: 1,
    pose: 'idle',
    poseT: 0,
    moveTimer: 2.4,
    moveIndex: 0,
    aim: Math.PI / 2,
    z: 0,
    hitFlash: 0,
    seed: 0.37,
    telegraph: null,
    landing: null,
  };
  scene.banner = { text: 'SCRAP TITAN', sub: 'THE YARD FOREMAN IS AWAKE — DODGE THE WHIP', life: 3.6, maxLife: 3.6, boss: true };
  addLog(scene, 'BOSS — SCRAP TITAN ONLINE', 'rgba(255, 150, 96, 0.95)');
  scene.shake = 16;
  addRing(scene, scene.boss.x, scene.boss.y, 90, '255, 150, 70', 0.9);
  burstSparks(scene.particles, scene.boss.x, scene.boss.y - 90, 40, 320, '255, 180, 110');
}

/** The pull: loose scrap inside the field slides toward Mag and joins the ring. */
function attractLoose(scene, dt, range, strength) {
  const { mag } = scene;
  for (let i = scene.loose.length - 1; i >= 0; i -= 1) {
    const piece = scene.loose[i];
    const dx = mag.x - piece.x;
    const dy = mag.y - 20 - piece.y;
    const dist = Math.hypot(dx, dy);
    if (dist > range) continue;
    const pull = (1 - dist / range) * (420 + strength * 520);
    piece.vx += (dx / (dist || 1)) * pull * dt;
    piece.vy += (dy / (dist || 1)) * pull * dt;
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.spin += dt * 6;
    if (scene.scrap.length + scene.flying.length < CAPACITY && dist < 38) {
      scene.scrap.push(makeScrap(scene.random, piece.type));
      scene.loose.splice(i, 1);
      scene.stats.pulled += 1;
      burstSparks(scene.particles, mag.x, mag.y - 30, 4, 80, '150, 240, 250');
      addSfx(scene, 'CLINK', piece.x, piece.y - 14, 0.1, { scale: 0.8 + piece.weight * 0.08 });
    }
  }
  // Loose pieces outside the field drift to a stop.
  for (const piece of scene.loose) {
    if (Math.hypot(mag.x - piece.x, mag.y - 20 - piece.y) > range) {
      piece.vx *= 0.92;
      piece.vy *= 0.92;
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.spin += dt * 0.6;
    }
  }
}

/** Release: every orbiting piece leaves along the aim, fanned out by its weight. */
function releaseScrap(scene, aim) {
  const { mag } = scene;
  if (scene.scrap.length === 0) return;
  const count = scene.scrap.length;
  for (let i = 0; i < count; i += 1) {
    const piece = scene.scrap[i];
    const fan = (i / Math.max(1, count - 1) - 0.5) * 0.62;
    const speed = 760 + piece.weight * 34;
    scene.flying.push({
      ...piece,
      x: mag.x + Math.cos(aim) * 26,
      y: mag.y - 30 + Math.sin(aim) * 18,
      vx: Math.cos(aim + fan) * speed + between(scene.random, -40, 40),
      vy: Math.sin(aim + fan) * speed + between(scene.random, -40, 40),
      spin: between(scene.random, 0, Math.PI * 2),
      spinRate: between(scene.random, -12, 12),
      air: 0,
    });
  }
  scene.scrap.length = 0;
  scene.releaseFlash = 0.32;
  scene.releaseAngle = aim;
  scene.shake = Math.min(9, 3 + (count / 16) * 7);
  addRing(scene, mag.x, mag.y - 12, 46, '180, 245, 255', 0.4);
  burstSparks(scene.particles, mag.x + Math.cos(aim) * 34, mag.y - 30 + Math.sin(aim) * 26, 26, 340, '190, 250, 255');
  scene.stats.flung += count;
  scene.stats.heaviest = Math.max(scene.stats.heaviest, count);
  // The fling is heard at the muzzle: the louder the ring, the bigger the word.
  const fx = mag.x + Math.cos(aim) * 96;
  const fy = mag.y - 34 + Math.sin(aim) * 62;
  if (count >= 15) {
    addSfx(scene, 'OVERLOAD!', fx, fy - 40, 0, { scale: 1.06 });
    addSfx(scene, 'WHAM', mag.x - Math.cos(aim) * 40, mag.y - 96, 0, { scale: 0.9 });
  } else if (count >= 10) {
    addSfx(scene, 'CRASH', fx, fy, 0);
  } else if (count >= 5) {
    addSfx(scene, 'THUNK', fx, fy, 0, { scale: 0.95 });
  } else {
    addSfx(scene, 'CLANK', fx, fy, 0, { scale: 0.9 });
  }
  addLog(scene, `FLING — ${count} SCRAP`, count >= 10 ? 'rgba(255, 190, 130, 0.95)' : 'rgba(190, 236, 244, 0.9)');
  if (count >= 10) addPopup(scene, mag.x, mag.y - 120, count >= 15 ? 'OVERLOAD FLING!' : 'HEAVY FLING!', '#ffd7a8', 20);
}

/** A spent piece drops back into the yard, ready to be pulled again. */
function landPiece(scene, piece, x, y) {
  const px = Math.max(110, Math.min(FIELD.width - 110, x));
  const py = Math.max(110, Math.min(FIELD.height - 110, y));
  scene.loose.push({ ...piece, x: px, y: py, vx: 0, vy: 0 });
  // Heavy scrap hitting the deck is heard; a nut is not.
  if (piece.weight >= 3) {
    addSfx(scene, piece.weight >= 4 ? 'CLATTER' : 'RATTLE', px, py - 12, 0.32, { scale: 0.85 + piece.weight * 0.05 });
  }
}

/** Flying scrap hits machines and the Titan; the hit pays score and feeds the combo. */
function resolveHits(scene, dt) {
  for (let i = scene.flying.length - 1; i >= 0; i -= 1) {
    const piece = scene.flying[i];
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.vx *= 0.985;
    piece.vy *= 0.985;
    piece.spin += piece.spinRate * dt;
    piece.air += dt;
    const off = piece.x < -60 || piece.x > FIELD.width + 60 || piece.y < -60 || piece.y > FIELD.height + 60;
    if (off || piece.air > 1.5) {
      landPiece(scene, piece, piece.x, piece.y);
      scene.flying.splice(i, 1);
      continue;
    }

    // The Titan takes the hit once, then the piece drops.
    const boss = scene.boss;
    if (boss && boss.health > 0) {
      const bd = Math.hypot(piece.x - boss.x, piece.y - (boss.y - 200));
      if (bd < BOSS.radius * 0.9) {
        boss.health -= piece.damage;
        boss.hitFlash = 0.2;
        scene.stats.damage += piece.damage;
        scene.combo += 1;
        scene.comboTimer = 2.4;
        scene.bestCombo = Math.max(scene.bestCombo, scene.combo);
        const points = 30 * piece.weight * Math.max(1, scene.combo);
        if (scene.combo % 5 === 0) {
          addPopup(scene, boss.x, boss.y - 200, `COMBO ×${scene.combo}`, '#ffd0a0', 16);
          addLog(scene, `COMBO ×${scene.combo}`, 'rgba(255, 200, 150, 0.95)');
        }
        scene.score += points;
        scene.lastPoints = points;
        addPopup(scene, boss.x + between(scene.random, -40, 40), boss.y - 170, `+${points}`, '#ffe0c0');
        addPopup(scene, boss.x + between(scene.random, -56, 56), boss.y - 132, `-${piece.damage} HP`, 'rgba(226, 214, 204, 0.95)', 13);
        addSfx(scene, 'CLANG', piece.x + between(scene.random, -12, 12), piece.y - 16, 0.08, { scale: 1 + piece.weight * 0.04 });
        burstSparks(scene.particles, piece.x, piece.y, 14, 240, '255, 200, 130');
        landPiece(scene, piece, piece.x, piece.y);
        scene.flying.splice(i, 1);
        if (boss.health <= 0) {
          boss.health = 0;
          scene.score += 5000;
          scene.victory = true;
          scene.state = 'victory';
          scene.banner = { text: 'TITAN DOWN', sub: 'THE YARD IS YOURS — 5,000 BONUS', life: 5, maxLife: 5, boss: true };
          addLog(scene, 'SCRAP TITAN DOWN — +5,000', 'rgba(255, 200, 140, 0.98)');
          addSfx(scene, 'CRASH', boss.x, boss.y - 150, 0);
          scene.shake = 18;
          addRing(scene, boss.x, boss.y, 70, '255, 170, 90', 1.2);
          burstSparks(scene.particles, boss.x, boss.y - 100, 70, 420, '255, 190, 120');
        }
        continue;
      }
    }

    for (const enemy of scene.enemies) {
      if (enemy.dead > 0) continue;
      if (Math.hypot(piece.x - enemy.x, piece.y - enemy.y) > (enemy.radius ?? 24) + piece.size * 0.5) continue;
      const damage = Math.ceil(piece.damage / 3);
      enemy.health -= damage;
      enemy.hitFlash = 0.18;
      scene.stats.damage += damage;
      scene.combo += 1;
      scene.comboTimer = 2.4;
      scene.bestCombo = Math.max(scene.bestCombo, scene.combo);
      const points = 25 * piece.weight * Math.max(1, scene.combo);
      scene.score += points;
      scene.lastPoints = points;
      if (scene.combo % 5 === 0) {
        addPopup(scene, enemy.x, enemy.y - 84, `COMBO ×${scene.combo}`, '#ffd0a0', 16);
        addLog(scene, `COMBO ×${scene.combo}`, 'rgba(255, 200, 150, 0.95)');
      }
      addPopup(scene, enemy.x, enemy.y - 40, `+${points}`, '#eafcff');
      if (piece.weight >= 3) addPopup(scene, enemy.x, enemy.y - 22, `-${damage} HP`, 'rgba(226, 214, 204, 0.95)', 12);
      addSfx(scene, 'CLANK', piece.x, piece.y - 12, 0.06, { scale: 0.85 + piece.weight * 0.06 });
      burstSparks(scene.particles, piece.x, piece.y, 12, 220, '255, 190, 120');
      if (enemy.health <= 0) {
        enemy.dead = 1.1;
        scene.kills += 1;
        scene.waveKills += 1;
        scene.score += 150;
        addPopup(scene, enemy.x, enemy.y - 58, 'DOWN +150', '#ffc08a');
        addLog(scene, `${ENEMY[enemy.kind]?.name ?? 'MACHINE'} DOWN +150`, 'rgba(255, 196, 150, 0.95)');
        addSfx(scene, 'CRASH', enemy.x, enemy.y - 24, 0.1, { scale: 0.9 });
        addRing(scene, enemy.x, enemy.y, 20, '255, 150, 90', 0.5);
        burstSparks(scene.particles, enemy.x, enemy.y, 26, 300, '255, 150, 80');
        scene.shake = Math.max(scene.shake, 4);
      }
      landPiece(scene, piece, piece.x, piece.y);
      scene.flying.splice(i, 1);
      break;
    }
  }
}

/** Machines work their way toward Mag; a dead one waits out its wreck then comes back at the wall. */
function updateEnemies(scene, dt) {
  const { mag } = scene;
  for (const enemy of scene.enemies) {
    if (enemy.dead > 0) {
      enemy.dead -= dt;
      if (enemy.dead <= 0) {
        const spot = spawnPoint(scene.random);
        enemy.x = spot.x;
        enemy.y = spot.y;
        enemy.health = enemy.maxHealth;
        enemy.dead = 0;
      }
      continue;
    }
    const dx = mag.x - enemy.x;
    const dy = mag.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Machines press all the way in: touching Mag is what costs her a core.
    const keep = 34;
    if (dist > keep) {
      enemy.x += (dx / dist) * enemy.speed * dt;
      enemy.y += (dy / dist) * enemy.speed * dt;
      enemy.heading = Math.atan2(dy, dx);
    } else {
      const orbit = Math.atan2(dy, dx) + 0.9 * dt * 3.2;
      enemy.x = mag.x - Math.cos(orbit) * keep;
      enemy.y = mag.y - Math.sin(orbit) * keep;
      enemy.heading = Math.atan2(mag.y - enemy.y, mag.x - enemy.x);
    }
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
  }
}

/** Contact damage: a machine touching Mag costs a core and knocks her back. */
function damageMag(scene, sourceX, sourceY, power = 1) {
  const { mag } = scene;
  if (mag.invuln > 0 || scene.state !== 'playing') return;
  mag.invuln = MAG.invuln;
  scene.lives = Math.max(0, scene.lives - power);
  scene.combo = 0;
  scene.shake = Math.max(scene.shake, 10);
  const ang = Math.atan2(mag.y - sourceY, mag.x - sourceX);
  mag.vx += Math.cos(ang) * 340;
  mag.vy += Math.sin(ang) * 300;
  addPopup(scene, mag.x, mag.y - 150, power > 1 ? 'CORE LOST!' : 'HIT — CORE LOST', '#ff9a72', 19);
  addSfx(scene, 'CLANG', mag.x, mag.y - 96, 0, { scale: 1.05 });
  addLog(scene, `CORE LOST — ${Math.max(0, scene.lives)} LEFT`, 'rgba(255, 140, 110, 0.98)');
  addRing(scene, mag.x, mag.y, 26, '255, 110, 70', 0.5);
  burstSparks(scene.particles, mag.x, mag.y - 40, 24, 260, '255, 130, 90');
  if (scene.lives <= 0) {
    scene.state = 'gameover';
    scene.gameOverTimer = 0;
    scene.banner = null;
  }
}

/** Oil slicks under Mag: she keeps sliding when she tries to stop. */
function updateOil(scene, dt) {
  for (let i = scene.oil.length - 1; i >= 0; i -= 1) {
    const slick = scene.oil[i];
    slick.life -= dt;
    if (slick.life <= 0) {
      scene.oil.splice(i, 1);
      continue;
    }
    if (Math.hypot(scene.mag.x - slick.x, scene.mag.y - slick.y) < 70) scene.mag.slide = 1;
  }
}

/** Pick and run the Titan's moves. Each one telegraphs before it lands. */
function updateBoss(scene, dt) {
  const boss = scene.boss;
  if (!boss || boss.health <= 0) return;
  const { mag } = scene;
  boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  const ratio = boss.health / boss.maxHealth;
  boss.phase = ratio <= 0.5 ? 2 : 1;
  if (boss.phase >= 2 && boss.phaseShown !== 2) {
    boss.phaseShown = 2;
    addLog(scene, 'TITAN PHASE 2 — MELTDOWN', 'rgba(255, 120, 70, 1)');
    addPopup(scene, boss.x, boss.y - 250, 'PHASE 2 — MELTDOWN', '#ff9a5c', 20);
    addSfx(scene, 'BZZZT', boss.x, boss.y - 210, 0, { scale: 1 });
    scene.shake = Math.max(scene.shake, 9);
  }
  const fast = boss.phase >= 2;
  boss.aim = Math.atan2(mag.y - boss.y, mag.x - boss.x);

  if (boss.pose === 'idle') {
    // Drift toward Mag, never quite reaching.
    const dx = mag.x - boss.x;
    const dy = mag.y - boss.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > 240) {
      boss.x += (dx / dist) * BOSS.speed * (fast ? 1.7 : 1) * dt;
      boss.y += (dy / dist) * BOSS.speed * (fast ? 1.7 : 1) * dt * 0.7;
    }
    boss.moveTimer -= dt;
    if (boss.moveTimer <= 0) {
      const order = ['whip', 'oil', 'slam'];
      const move = order[boss.moveIndex % 3];
      boss.moveIndex += 1;
      boss.pose = 'windup';
      boss.poseT = 0;
      boss.pending = move;
      boss.lockAim = Math.atan2(mag.y - boss.y, mag.x - boss.x);
      boss.whipHit = false;
      boss.windup = fast ? 0.62 : 0.9;
      const target = move === 'slam' ? { x: mag.x, y: mag.y, radius: 150, kind: 'slam' }
        : move === 'oil' ? { x: mag.x, y: mag.y, radius: 120, kind: 'oil' }
        : { x: mag.x, y: mag.y, radius: 210, kind: 'whip' };
      boss.telegraph = { ...target, t: 0 };
      const moveName = move === 'whip' ? 'CHAIN WHIP' : move === 'oil' ? 'OIL SPRAY' : 'SPRING SLAM';
      boss.moveName = moveName;
      addLog(scene, `TITAN — ${moveName}`, 'rgba(255, 130, 90, 0.98)');
      addSfx(scene, 'SCREECH', boss.x + between(scene.random, -34, 34), boss.y - 120, 0, { scale: 0.9 });
    }
    return;
  }

  if (boss.pose === 'windup') {
    boss.poseT = Math.min(1, boss.poseT + dt / boss.windup);
    if (boss.telegraph) boss.telegraph.t = boss.poseT;
    if (boss.poseT >= 1) {
      if (boss.pending === 'whip') {
        boss.pose = 'whip';
        boss.poseT = 0;
        boss.poseTime = fast ? 0.72 : 0.55;
        addSfx(scene, 'SWISH', boss.x + Math.cos(boss.lockAim) * 150, boss.y - 70 + Math.sin(boss.lockAim) * 90, 0, { scale: 1 });
      } else if (boss.pending === 'oil') {
        boss.pose = 'oil';
        boss.poseT = 0;
        boss.poseTime = 0.7;
        // Three slicks sprayed between the Titan and Mag.
        for (let i = 0; i < 3; i += 1) {
          const t = 0.35 + i * 0.3;
          const sx = boss.x + (mag.x - boss.x) * t + between(scene.random, -40, 40);
          const sy = boss.y + (mag.y - boss.y) * t + between(scene.random, -26, 26);
          const lobes = [];
          for (let l = 0; l < 5; l += 1) {
            lobes.push([between(scene.random, -34, 34), between(scene.random, -14, 14), between(scene.random, 18, 34), between(scene.random, 9, 17)]);
          }
          scene.oil.push({ x: sx, y: sy, rot: between(scene.random, 0, Math.PI), lobes, life: 9 });
          addPopup(scene, sx, sy - 26, 'OIL SLICK', '#c8e26a', 15);
          addSfx(scene, i === 0 ? 'HISSS' : i === 1 ? 'SPLAT' : 'SQUELCH', sx, sy - 16, 0, { scale: 0.95 });
        }
        scene.shake = Math.max(scene.shake, 5);
      } else {
        boss.pose = 'jump';
        boss.poseT = 0;
        boss.poseTime = fast ? 0.55 : 0.75;
        boss.jumpFrom = { x: boss.x, y: boss.y };
        boss.jumpTo = { x: mag.x, y: mag.y };
        addSfx(scene, 'BOING', boss.x, boss.y - 140, 0, { scale: 1.05 });
      }
      boss.telegraph = null;
    }
    return;
  }

  if (boss.pose === 'whip') {
    boss.poseT = Math.min(1, boss.poseT + dt / boss.poseTime);
    // The arc sweeps the angle it committed to at wind-up; one swing costs at most one core.
    const reach = 250;
    const ang = Math.atan2(mag.y - boss.y, mag.x - boss.x);
    let delta = ang - boss.lockAim;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    const sweep = boss.poseT * 1.5 - 0.75;
    if (!boss.whipHit && boss.poseT > 0.15 && boss.poseT < 0.85 && Math.hypot(mag.x - boss.x, mag.y - boss.y) < reach && Math.abs(delta - sweep) < 0.55) {
      boss.whipHit = true;
      damageMag(scene, boss.x, boss.y, 1);
      addSfx(scene, 'WHIP-CRACK', mag.x, mag.y - 110, 0, { scale: 1.1 });
    }
    if (Math.random() < dt * 30) {
      const a = boss.lockAim + sweep;
      burstSparks(scene.particles, boss.x + Math.cos(a) * 160, boss.y - 70 + Math.sin(a) * 90, 2, 120, '255, 170, 80');
    }
    if (boss.poseT >= 1) {
      boss.pose = 'idle';
      boss.poseT = 0;
      boss.moveTimer = fast ? 1.15 : 1.9;
    }
    return;
  }

  if (boss.pose === 'oil') {
    boss.poseT = Math.min(1, boss.poseT + dt / boss.poseTime);
    if (boss.poseT >= 1) {
      boss.pose = 'idle';
      boss.poseT = 0;
      boss.moveTimer = fast ? 1.2 : 2;
    }
    return;
  }

  if (boss.pose === 'jump') {
    boss.poseT = Math.min(1, boss.poseT + dt / boss.poseTime);
    const t = boss.poseT;
    boss.x = boss.jumpFrom.x + (boss.jumpTo.x - boss.jumpFrom.x) * t;
    boss.y = boss.jumpFrom.y + (boss.jumpTo.y - boss.jumpFrom.y) * t;
    boss.z = Math.sin(t * Math.PI) * 150;
    if (t >= 1) {
      boss.pose = 'slam';
      boss.poseT = 0;
      boss.poseTime = 0.45;
      boss.z = 0;
      scene.shake = 16;
      addSfx(scene, 'WHAM', boss.x, boss.y - 60, 0, { scale: 1.08 });
      addLog(scene, 'TITAN SLAM', 'rgba(255, 140, 100, 0.95)');
      addRing(scene, boss.x, boss.y, 60, '255, 160, 70', 0.8);
      burstSparks(scene.particles, boss.x, boss.y, 40, 380, '255, 190, 120');
      if (Math.hypot(mag.x - boss.x, mag.y - boss.y) < 130) damageMag(scene, boss.x, boss.y, 1);
    }
    return;
  }

  if (boss.pose === 'slam') {
    boss.poseT = Math.min(1, boss.poseT + dt / boss.poseTime);
    if (boss.poseT >= 1) {
      boss.pose = 'idle';
      boss.poseT = 0;
      boss.moveTimer = fast ? 1.3 : 2.1;
    }
  }
}

/** Advance the run: spawn queue, wave transitions, boss spawning. */
function updateRun(scene, dt) {
  // Spawn the wave in over a few seconds.
  if (scene.spawnQueue.length > 0) {
    scene.spawnTimer -= dt;
    if (scene.spawnTimer <= 0) {
      const kind = scene.spawnQueue.shift();
      const spot = spawnPoint(scene.random);
      scene.enemies.push(spawnEnemy(scene.random, kind, spot.x, spot.y));
      scene.spawnTimer = 0.55;
    }
  }

  // Wave progress from kills; advance when the quota is met.
  scene.waveProgress = scene.boss
    ? 1 - scene.boss.health / scene.boss.maxHealth
    : Math.min(1, scene.waveKills / Math.max(1, scene.waveQuota));

  if (!scene.boss && scene.waveKills >= scene.waveQuota) {
    scene.waveDelay += dt;
    if (scene.waveDelay > 1.6) {
      if (scene.wave >= scene.waveTotal) {
        scene.state = 'victory';
        scene.banner = { text: 'YARD CLEAR', sub: 'ALL SIX WAVES SURVIVED', life: 5, maxLife: 5, boss: false };
      } else {
        startWaveOf(scene, scene.wave + 1);
      }
    }
  }
}

/**
 * One fixed step. `controls` is { up, down, left, right, attract, release, dash, pause, aimX, aimY }.
 */
export function updateScene(scene, dt, controls) {
  const { mag } = scene;
  scene.time += dt;
  mag.time = scene.time;

  // SFX words and their cooldowns age on the wall clock, so they still fade during a pause.
  for (let i = scene.sfx.length - 1; i >= 0; i -= 1) {
    scene.sfx[i].life -= dt;
    if (scene.sfx[i].life <= 0) scene.sfx.splice(i, 1);
  }
  for (const key of Object.keys(scene.sfxGap)) {
    if (scene.sfxGap[key] > 0) scene.sfxGap[key] = Math.max(0, scene.sfxGap[key] - dt);
  }

  // Pause toggles even while the run is over (so ESC can clear a paused game over).
  if (controls.pause) {
    if (scene.state === 'paused') scene.state = 'playing';
    else if (scene.state === 'playing') scene.state = 'paused';
  }
  if (scene.state === 'gameover' || scene.state === 'victory') {
    scene.gameOverTimer += dt;
    scene.particles.update(dt);
    scene.shake = Math.max(0, scene.shake - dt * 26);
    if (controls.confirm && scene.gameOverTimer > 0.6) restart(scene);
    return;
  }
  if (scene.state === 'paused') return;

  // --- Movement: velocity based so oil can keep her sliding past the input.
  let ix = 0;
  let iy = 0;
  if (controls.left) ix -= 1;
  if (controls.right) ix += 1;
  if (controls.up) iy -= 1;
  if (controls.down) iy += 1;
  const len = Math.hypot(ix, iy) || 1;
  const penalty = 1 - Math.min(0.42, scene.scrap.length * 0.024);
  const targetSpeed = MAG.speed * penalty;

  // Dash: a short burst along the input (or the aim when standing still), on a cooldown.
  mag.dashCooldown = Math.max(0, mag.dashCooldown - dt);
  mag.dash = Math.max(0, mag.dash - dt);
  if (controls.dash && mag.dashCooldown <= 0) {
    mag.dash = MAG.dash.time;
    mag.dashCooldown = MAG.dash.cooldown;
    mag.dashAngle = ix || iy ? Math.atan2(iy, ix) : mag.aim;
    addPopup(scene, mag.x, mag.y - 140, 'DASH', '#a8f4ff', 16);
    addSfx(scene, 'ZZZT', mag.x, mag.y - 96, 0, { scale: 0.8 });
    burstSparks(scene.particles, mag.x, mag.y - 20, 14, 160, '150, 240, 255');
  }

  const oiled = mag.slide > 0;
  const accel = mag.dash > 0 ? 1 : oiled ? 0.055 : 0.24;
  if (mag.dash > 0) {
    mag.vx = Math.cos(mag.dashAngle) * MAG.dash.speed;
    mag.vy = Math.sin(mag.dashAngle) * MAG.dash.speed;
    mag.walk += dt * 8;
    scene.particles.spawn({ x: mag.x + between(scene.random, -10, 10), y: mag.y - between(scene.random, 10, 80), vx: -mag.vx * 0.12, vy: between(scene.random, -20, 20), life: 0.35, size: 1.8, colour: '130, 230, 250', gravity: 0, drag: 0.9 });
  } else {
    mag.vx += ((ix / len) * targetSpeed - mag.vx) * accel;
    mag.vy += ((iy / len) * targetSpeed - mag.vy) * accel;
  }
  mag.x += mag.vx * dt;
  mag.y += mag.vy * dt;
  const clamped = clampToArena(mag.x, mag.y);
  mag.x = clamped.x;
  mag.y = clamped.y;
  const moving = Math.hypot(mag.vx, mag.vy);
  if (moving > 20) {
    mag.walk += dt * 3.4;
    mag.lean = (mag.vx / Math.max(60, moving)) * 0.22;
    mag.speed = moving;
  } else {
    mag.lean *= 0.86;
    mag.walk += dt * 0.6;
    mag.speed = 0;
  }
  mag.invuln = Math.max(0, mag.invuln - dt);

  // Magnet: hold to pull, release to let the ring coast.
  mag.attracting = Boolean(controls.attract);
  const target = mag.attracting ? 1 : Math.min(0.5, scene.scrap.length / 16);
  mag.charge += (target - mag.charge) * Math.min(1, dt * 3.2);
  if (mag.attracting) attractLoose(scene, dt, MAG.attractRange, mag.charge);
  mag.aim = Math.atan2(controls.aimY - (mag.y - 30), controls.aimX - mag.x);

  // The magnet's own voice: a quiet hum while there is loose metal to feel, never while idle.
  if (mag.attracting && mag.charge > 0.18) {
    scene.humTimer -= dt;
    if (scene.humTimer <= 0) {
      scene.humTimer = between(scene.random, 0.45, 0.8);
      const near = scene.loose.some((p) => Math.hypot(mag.x - p.x, mag.y - 20 - p.y) <= MAG.attractRange);
      if (near) addSfx(scene, pick(scene.random, ['WHIRR', 'HUM', 'ZZZT']), mag.x + between(scene.random, -46, 46), mag.y - 118, 0.5, { scale: 0.85 });
    }
  }
  // Naming the mechanic the first time the pull bites: a short callout, not a permanent label.
  if (mag.attracting && !scene.pullShown) {
    const gripping = scene.loose.some((p) => Math.hypot(mag.x - p.x, mag.y - 20 - p.y) <= MAG.attractRange);
    if (gripping) {
      scene.pullShown = 2.4;
      addPopup(scene, mag.x, mag.y - 150, 'MAGNET PULL', '#a8f4ff', 16);
    }
  }
  scene.pullShown = Math.max(0, (scene.pullShown ?? 0) - dt);

  // Eye state follows the load: calm, narrowed while pulling, wide and hot at overload.
  mag.eyeState = scene.scrap.length >= 14 ? 'overload' : mag.attracting ? 'charge' : 'calm';

  // Feature callouts on tier changes keep the screen talking.
  let tier = 0;
  for (let i = 0; i < ORBIT.tiers.length; i += 1) if (scene.scrap.length >= ORBIT.tiers[i].at) tier = i;
  if (tier !== scene.tierShown) {
    if (tier > 0 && tier !== scene.tierShown) {
      const name = ['', 'MAGNET LOCKED', 'HEAVY PULL', 'CRITICAL MASS', 'OVERLOAD'][tier];
      addPopup(scene, mag.x, mag.y - 170, name, tier >= 4 ? '#ffb27a' : '#bff6ff', 18);
      addLog(scene, name, tier >= 4 ? 'rgba(255, 170, 110, 1)' : 'rgba(150, 230, 244, 0.95)');
      if (tier >= 4) {
        addSfx(scene, 'BZZZT', mag.x, mag.y - 130, 0, { scale: 1.05 });
        addSfx(scene, 'OVERLOAD!', mag.x, mag.y - 196, 0, { scale: 0.92 });
      } else if (tier === 3) {
        addSfx(scene, 'CRACKLE', mag.x, mag.y - 120, 0, { scale: 0.95 });
      } else if (tier === 2) {
        addSfx(scene, 'SPARK', mag.x, mag.y - 112, 0, { scale: 0.9 });
      } else {
        addSfx(scene, 'ZZZT', mag.x, mag.y - 104, 0, { scale: 0.85 });
      }
    }
    scene.tierShown = tier;
  }

  // Release (left click only; Space never releases).
  if (controls.release) {
    releaseScrap(scene, mag.aim);
    controls.release = false;
  }

  updateOil(scene, dt);
  mag.slide = Math.max(0, mag.slide - dt * 2.2);

  resolveHits(scene, dt);
  updateEnemies(scene, dt);
  updateBoss(scene, dt);

  // Contact damage from machines.
  for (const enemy of scene.enemies) {
    if (enemy.dead > 0) continue;
    if (Math.hypot(enemy.x - mag.x, enemy.y - mag.y) < MAG.hitRange + (enemy.radius ?? 24) * 0.5) {
      damageMag(scene, enemy.x, enemy.y, 1);
    }
  }

  scene.particles.update(dt);
  updateRun(scene, dt);

  // Popups and rings age out.
  for (let i = scene.popups.length - 1; i >= 0; i -= 1) {
    scene.popups[i].life -= dt;
    if (scene.popups[i].life <= 0) scene.popups.splice(i, 1);
  }
  for (let i = scene.rings.length - 1; i >= 0; i -= 1) {
    scene.rings[i].life -= dt;
    if (scene.rings[i].life <= 0) scene.rings.splice(i, 1);
  }
  if (scene.banner) {
    scene.banner.life -= dt;
    if (scene.banner.life <= 0) scene.banner = null;
  }

  if (scene.comboTimer > 0) {
    scene.comboTimer -= dt;
    if (scene.comboTimer <= 0) scene.combo = 0;
  }
  scene.releaseFlash = Math.max(0, scene.releaseFlash - dt);
  scene.shake = Math.max(0, scene.shake - dt * 26);
  if (scene.score > scene.best) scene.best = scene.score;
}

function restart(scene) {
  const seed = Math.floor(Math.random() * 1e9);
  const fresh = createScene({ seed, startWave: 1 });
  fresh.best = Math.max(scene.best, scene.score);
  Object.assign(scene, fresh);
}

/** The ring, placed for this frame. */
export function sceneOrbit(scene) {
  return layoutOrbit(scene.scrap, scene.mag.x, scene.mag.y, scene.time);
}

export { pick, AMBIENT, SPAWN_MARGIN };
