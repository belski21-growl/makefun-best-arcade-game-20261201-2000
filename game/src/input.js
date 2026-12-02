// Input: keys held for movement, one-shot presses queued as flags, and the pointer as the aim. The
// cursor is the aim, not the fire button: left click releases the ring, so the player aims by
// pointing and never has to learn a second control scheme.

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const UP = ['ArrowUp', 'KeyW'];
const DOWN = ['ArrowDown', 'KeyS'];

export function createInput(canvas) {
  const held = new Set();
  const actions = { attract: false, release: false, dash: false, confirm: false, pause: false };
  const pointer = { x: 640, y: 380, inside: false };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (LEFT.includes(event.code) || RIGHT.includes(event.code) || UP.includes(event.code) || DOWN.includes(event.code)) event.preventDefault();
      return;
    }
    // Space is the PULL: it must never release the ring, or the player cannot build it.
    if (event.code === 'Space') actions.attract = true;
    else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') actions.dash = true;
    else if (event.code === 'Enter') actions.confirm = true;
    else if (event.code === 'Escape' || event.code === 'KeyP') actions.pause = true;
    held.add(event.code);
    if (LEFT.includes(event.code) || RIGHT.includes(event.code) || UP.includes(event.code) || DOWN.includes(event.code) || event.code === 'Space') {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const ratio = canvas.width / rect.width;
    const scale = Math.min(canvas.width / 1280, canvas.height / 720);
    const offsetX = (canvas.width - 1280 * scale) / 2;
    const offsetY = (canvas.height - 720 * scale) / 2;
    const px = (event.clientX - rect.left) * ratio;
    const py = (event.clientY - rect.top) * ratio;
    return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    if (event.button === 0) actions.release = true;
  });

  return {
    pointer,
    /** Held directions this frame. */
    move() {
      return {
        left: LEFT.some((code) => held.has(code)),
        right: RIGHT.some((code) => held.has(code)),
        up: UP.some((code) => held.has(code)),
        down: DOWN.some((code) => held.has(code)),
      };
    },
    /** One-shot presses since the last call; cleared when read. */
    take() {
      const taken = { ...actions };
      actions.attract = false;
      actions.release = false;
      actions.dash = false;
      actions.confirm = false;
      actions.pause = false;
      return taken;
    },
    /** True while Space is held: the pull is a hold, not a tap. */
    holdingAttract() {
      return held.has('Space');
    },
  };
}
