// Emberlight — keyboard and mouse input. The mouse aims the beam by
// position; the keyboard turns it with the arrow keys or A/D. A click or
// Space flashes the beam. Every action is consumed once, so holding a key
// never double-fires a menu.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FLASH = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouse = { x: 480, y: 200, inside: false };
  let flashHeld = false;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      if (!flashHeld) {
        actions |= ACTION_FLASH;
        flashHeld = true;
      }
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyM') {
      actions |= ACTION_MUTE;
    } else if (event.code === 'KeyR') {
      actions |= ACTION_CONFIRM;
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    if (event.code === 'Space' || event.code === 'Enter') flashHeld = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    mouse = { ...canvasPoint(event), inside: true };
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    mouse = { ...canvasPoint(event), inside: true };
    actions |= ACTION_CONFIRM;
    actions |= ACTION_FLASH;
    event.preventDefault();
  });
  // Keep the page from scrolling on Space when the canvas has focus.
  canvas.addEventListener('keydown', (event) => {
    if (event.code === 'Space') event.preventDefault();
  });

  return {
    // -1, 0 or 1: which way the keyboard is turning the beam this frame.
    turnDirection() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    // The mouse aim point in canvas pixels, or null when the mouse is away.
    aim() {
      return mouse.inside ? mouse : null;
    },
    // Take the actions queued since the last call, then clear them.
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
