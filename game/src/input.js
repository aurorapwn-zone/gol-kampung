// Gol Kampung — keyboard (and pointer) input state, kept apart from game logic.
export function createInput() {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered: consumed once per keydown
  let clicked = false;
  let clickX = 0;
  let clickY = 0;

  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!keys.has(e.key)) pressed.add(e.key);
    keys.add(e.key);
  };
  const up = (e) => keys.delete(e.key);
  const onClick = (e) => {
    clicked = true;
    clickX = e.clientX;
    clickY = e.clientY;
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('mousedown', onClick);

  const axis = () => {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('A') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('d') || keys.has('D') || keys.has('ArrowRight')) x += 1;
    if (keys.has('w') || keys.has('W') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('s') || keys.has('S') || keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y) || 1;
    return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
  };

  return {
    axis,
    sprint: () => keys.has('Shift'),
    wasPressed(key) {
      if (pressed.has(key)) {
        pressed.delete(key);
        return true;
      }
      return false;
    },
    takeClick() {
      if (!clicked) return null;
      clicked = false;
      return { x: clickX, y: clickY };
    },
    endFrame() {
      pressed.clear();
    },
  };
}
