// Keyboard and mouse state, sampled once per frame by the game loop.
// Movement keys set a direction; the mouse aims; holding the button
// (or Space) fires; Shift or the right button dashes.

export function makeInput(canvas, toField) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    aimX: 640,
    aimY: 200,
    firing: false,
    dashPressed: false,
    startPressed: false,
    pausePressed: false,
    mutePressed: false,
    pointerSeen: false,
  };

  const MOVE_KEYS = {
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0],
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
  };

  function refreshMove() {
    let x = 0;
    let y = 0;
    for (const code of keys) {
      const dir = MOVE_KEYS[code];
      if (dir) {
        x += dir[0];
        y += dir[1];
      }
    }
    const len = Math.hypot(x, y);
    state.moveX = len > 0 ? x / len : 0;
    state.moveY = len > 0 ? y / len : 0;
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    refreshMove();
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') state.dashPressed = true;
    if (event.code === 'Enter' || event.code === 'Space' || event.code === 'KeyR') state.startPressed = true;
    if (event.code === 'KeyP' || event.code === 'Escape') state.pausePressed = true;
    if (event.code === 'KeyM') state.mutePressed = true;
    if (event.code === 'Space') state.firing = true;
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refreshMove();
    if (event.code === 'Space') state.firing = false;
  });

  window.addEventListener('blur', () => {
    keys.clear();
    refreshMove();
    state.firing = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = toField(event.clientX, event.clientY);
    state.aimX = point.x;
    state.aimY = point.y;
    state.pointerSeen = true;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toField(event.clientX, event.clientY);
    state.aimX = point.x;
    state.aimY = point.y;
    state.pointerSeen = true;
    if (event.button === 2) state.dashPressed = true;
    else {
      state.firing = true;
      state.startPressed = true;
    }
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointerup', (event) => {
    if (event.button !== 2) state.firing = keys.has('Space');
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /** Read the one-shot presses, then clear them for the next frame. */
  state.takePresses = function takePresses() {
    const taken = {
      dash: state.dashPressed,
      start: state.startPressed,
      pause: state.pausePressed,
      mute: state.mutePressed,
    };
    state.dashPressed = false;
    state.startPressed = false;
    state.pausePressed = false;
    state.mutePressed = false;
    return taken;
  };

  return state;
}
