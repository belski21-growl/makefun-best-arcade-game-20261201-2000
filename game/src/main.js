// Boot, the fixed-step loop, and the screenshot protocol. The loop reads input once a frame, runs
// the simulation in 1/60 s steps (catching up after a slow frame, never replaying a hidden one),
// and paints what resulted. ?shot=cover stages a scene, paints it twice and raises window.__shotReady
// so a headless capture has a deterministic frame to take. ?wave=N starts a run at that wave (used to
// review the Titan without grinding five waves first).
import { STEP } from './config.js';
import { createScene, updateScene } from './scene.js';
import { stageScene } from './shots.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { loadFonts } from './paint.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;
const waveParam = Number.parseInt(params.get('wave') ?? '', 10);
const startWave = Number.isInteger(waveParam) ? Math.max(1, Math.min(6, waveParam)) : 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');

function announce(message) {
  status.textContent = message;
}

async function main() {
  await loadFonts();
  const scene = createScene({ seed, startWave });
  const renderer = createRenderer(canvas);
  window.__scene = scene;

  if (shot) {
    stageScene(scene, shot);
    let painted = 0;
    const paint = () => {
      renderer.draw(scene, { dt: 0 });
      painted += 1;
      if (painted < 2) requestAnimationFrame(paint);
      else window.__shotReady = true;
    };
    requestAnimationFrame(paint);
    return;
  }

  const input = createInput(canvas);
  const controls = { left: false, right: false, up: false, down: false, attract: false, release: false, dash: false, pause: false, aimX: 640, aimY: 200 };
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const move = input.move();
    const actions = input.take();
    controls.left = move.left;
    controls.right = move.right;
    controls.up = move.up;
    controls.down = move.down;
    controls.attract = input.holdingAttract();
    controls.release = actions.release;
    controls.dash = actions.dash;
    controls.pause = actions.pause;
    controls.confirm = actions.confirm;
    controls.aimX = input.pointer.x;
    controls.aimY = input.pointer.y;

    while (accumulator >= STEP) {
      updateScene(scene, STEP, controls);
      controls.release = false;
      controls.dash = false;
      controls.pause = false;
      controls.confirm = false;
      accumulator -= STEP;
    }
    renderer.draw(scene, { dt: STEP });
  }

  announce('Magnetron. WASD to move, hold Space to pull scrap, click to fling it, Shift to dash.');
  requestAnimationFrame(frame);
}

main();
