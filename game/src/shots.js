// Staged scenes for the screenshots the review needs (?shot=cover). They only set up a world
// state through the real entities — no painting is bypassed and no overlay is added — so what the
// camera sees is the game's own renderer drawing its own objects. The staged state includes the
// log, the run stats and the SFX words the same events would have produced in play.
import { between } from './random.js';
import { makeScrap } from './scrap.js';
import { spawnSfx } from './sfx.js';

function placeEnemies(scene, list) {
  for (const enemy of scene.enemies) {
    const spot = list.shift();
    if (!spot) {
      enemy.dead = 0.001;
      continue;
    }
    enemy.x = spot.x;
    enemy.y = spot.y;
    enemy.heading = Math.atan2((spot.ty ?? 450) - enemy.y, (spot.tx ?? 600) - enemy.x);
    enemy.health = spot.health ?? enemy.maxHealth;
    enemy.hitFlash = spot.hit ? 0.16 : 0;
    enemy.dead = 0;
  }
}

function fillOrbit(scene, types, time) {
  scene.scrap = types.map((type) => ({ ...makeScrap(scene.random, type), angle: 0 }));
  scene.time = time;
}

/** Turn the live scene into the cover frame: a full ring, machines closing, one already breaking. */
export function stageScene(scene, name) {
  if (name !== 'cover') return;
  scene.mag.x = 588;
  scene.mag.y = 474;
  scene.mag.aim = -0.42;
  scene.mag.attracting = true;
  scene.mag.charge = 0.84;
  scene.mag.eyeState = 'charge';
  scene.mag.lean = 0.08;
  fillOrbit(scene, ['gear', 'plate', 'core', 'bolt', 'engine', 'nut', 'pipe', 'gear', 'coil', 'plate', 'bolt', 'core', 'gear'], 3.4);
  placeEnemies(scene, [
    { x: 352, y: 300, tx: 588, ty: 474 },
    { x: 908, y: 356, tx: 588, ty: 474, health: 1, hit: true },
    { x: 404, y: 610, tx: 588, ty: 474 },
    { x: 946, y: 566, tx: 588, ty: 474 },
    { x: 754, y: 214, tx: 588, ty: 474 },
    { x: 268, y: 452, tx: 588, ty: 474 },
  ]);
  scene.score = 128940;
  scene.best = 241600;
  scene.combo = 5;
  scene.comboTimer = 1.8;
  scene.bestCombo = 9;
  scene.lastPoints = 250;
  scene.wave = 3;
  scene.waveTotal = 6;
  scene.waveKills = 4;
  scene.waveQuota = 9;
  scene.waveProgress = 0.52;
  scene.lives = 3;
  scene.kills = 38;
  scene.stats = { pulled: 96, flung: 71, damage: 412, heaviest: 14 };
  scene.log = [
    { text: 'RUST RUNNER DOWN +150', colour: 'rgba(255, 196, 150, 0.95)', at: 183.4 },
    { text: 'FLING — 14 SCRAP', colour: 'rgba(255, 190, 130, 0.95)', at: 181.2 },
    { text: 'CRITICAL MASS', colour: 'rgba(150, 230, 244, 0.95)', at: 178.6 },
    { text: 'WAVE 03 — DRONE SCREEN', colour: 'rgba(150, 224, 236, 0.95)', at: 172.1 },
    { text: 'SCRAP DRONE DOWN +150', colour: 'rgba(255, 196, 150, 0.95)', at: 167.4 },
  ];
  // The frame is a run in progress, not a boot: move the clock (and every animation with it) to
  // three minutes in, so the log timestamps and the run data read as the same run.
  scene.time = 187;
  scene.banner = null;
  scene.state = 'playing';
  // A release just landed on the right: sparks, a ring, and the score that came with it.
  for (let i = 0; i < 26; i += 1) {
    const a = between(scene.random, -0.4, 1.2);
    const v = between(scene.random, 60, 300);
    scene.particles.spawn({
      x: 908,
      y: 356,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      life: between(scene.random, 0.25, 0.6),
      size: between(scene.random, 1, 2.6),
      colour: i % 3 === 0 ? '255, 220, 150' : '255, 160, 90',
      gravity: 220,
    });
  }
  scene.popups.push({ x: 908, y: 316, text: '×5', colour: '#ffd7b0', life: 0.8, maxLife: 0.8 });
  scene.popups.push({ x: 470, y: 250, text: '+250', colour: '#dffcff', life: 0.65, maxLife: 0.65 });
  scene.rings.push({ x: 908, y: 356, radius: 26, colour: '255, 160, 96', life: 0.4, maxLife: 0.4 });
  scene.rings.push({ x: 588, y: 462, radius: 60, colour: '140, 236, 248', life: 0.3, maxLife: 0.3 });
  scene.releaseFlash = 0.18;
  scene.releaseAngle = -0.4;
  // The words the last beat would have sounded: one big metal hit, the magnet's hum, the small
  // taps of the pieces still arriving. Ages are staggered so they read as a sequence.
  scene.sfx = [];
  const say = (word, x, y, age, scale) => {
    const item = spawnSfx(scene, word, x, y, { scale });
    if (item) item.life = item.maxLife - age;
  };
  say('CLANG', 908, 296, 0.18, 1.05);
  say('WHIRR', 430, 402, 0.32, 0.95);
  say('CLINK', 505, 566, 0.1, 0.9);
  say('CLINK', 706, 552, 0.34, 0.85);
  say('SPARK', 712, 336, 0.46, 0.9);
}
