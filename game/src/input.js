// Pointer and keyboard input for a point-and-click game. Clicks are reported in
// logical 1280x720 coordinates (the canvas is scaled to the window, so the client
// point is mapped back through the same scale the renderer uses). Keyboard: Tab
// cycles hotspots, Enter/Space uses the focused one, 1/2 pick inventory items,
// R restarts after a win. Events are queued and taken once by the loop, so a press
// between two frames is never lost and never counted twice.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;

export function createInput(target) {
  const queue = [];
  let pointer = { x: 0, y: 0, inside: false };

  function toLogical(event) {
    const rect = target.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  target.addEventListener('pointermove', (event) => {
    pointer = { ...toLogical(event), inside: true };
  });
  target.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    pointer = { ...p, inside: true };
    queue.push({ type: 'click', x: p.x, y: p.y });
  });

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Tab') {
      event.preventDefault();
      queue.push({ type: 'cycle', dir: event.shiftKey ? -1 : 1 });
    } else if (event.code === 'Enter' || event.code === 'Space') {
      if (!event.repeat) {
        event.preventDefault();
        queue.push({ type: 'confirm' });
      }
    } else if (event.code === 'KeyR') {
      if (!event.repeat) queue.push({ type: 'restart' });
    } else if (event.code === 'Digit1') {
      if (!event.repeat) queue.push({ type: 'select', index: 0 });
    } else if (event.code === 'Digit2') {
      if (!event.repeat) queue.push({ type: 'select', index: 1 });
    }
  });
  window.addEventListener('blur', () => {
    pointer.inside = false;
  });

  return {
    pointer() {
      return pointer;
    },
    /** The queued events since the last call. */
    takeEvents() {
      const taken = queue.splice(0, queue.length);
      return taken;
    },
  };
}
