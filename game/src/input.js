// Keyboard and mouse, kept as plain state the world reads each frame: which
// tool is in hand, which seed is picked, where the pointer is, what was clicked.
import { TOOLS } from './config.js';

export const TOOL_KEYS = { Digit1: 'hoe', Digit2: 'seed', Digit3: 'water', Digit4: 'harvest' };

export function createInput() {
  return {
    mouseX: 0, mouseY: 0, mouseDown: false,
    clicked: null, // {x, y} consumed by the world each frame
    tool: 'hoe', seed: 'sproutlet',
    endDayPressed: false, restartPressed: false, mutePressed: false,
    pausePressed: false, helpPressed: false,
  };
}

/** Wire the canvas and window to an input state. Returns a detach function. */
export function attachInput(input, canvas) {
  const onMove = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  };
  const onDown = (event) => {
    onMove(event);
    input.mouseDown = true;
    input.clicked = { x: input.mouseX, y: input.mouseY };
  };
  const onUp = () => { input.mouseDown = false; };
  const onKey = (event) => {
    if (TOOL_KEYS[event.code]) {
      input.tool = TOOL_KEYS[event.code];
      if (event.code === 'Digit2') input.tool = 'seed';
    }
    if (event.code === 'Space') { input.endDayPressed = true; event.preventDefault(); }
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'KeyM') input.mutePressed = true;
    if (event.code === 'KeyP' || event.code === 'Escape') input.pausePressed = true;
    if (event.code === 'KeyH') input.helpPressed = true;
  };
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mouseup', onUp);
  window.addEventListener('keydown', onKey);
  return () => {
    canvas.removeEventListener('mousemove', onMove);
    canvas.removeEventListener('mousedown', onDown);
    window.removeEventListener('mouseup', onUp);
    window.removeEventListener('keydown', onKey);
  };
}

/** Clear the one-frame presses after the world has read them. */
export function consumePresses(input) {
  input.clicked = null;
  input.endDayPressed = false;
  input.restartPressed = false;
  input.mutePressed = false;
  input.pausePressed = false;
  input.helpPressed = false;
}
