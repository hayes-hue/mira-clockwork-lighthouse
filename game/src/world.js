// The game's rules and state, with no drawing and no browser in it: Mira, the three
// hotspots, the two inventory objects and the puzzle chain. step() advances one fixed
// step and returns what happened as bit flags, so the caller can react (and play a
// sound) without the world knowing about screens. Nothing here allocates after
// createWorld returns.
import { FIELD, HOTSPOTS, ITEMS } from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_UNLOCK = 2;
export const EVENT_FILL = 4;
export const EVENT_WIN = 8;
export const EVENT_EXAMINE = 16;

const START_DIALOGUE =
  'Dusk is falling, and the lighthouse lamp is dry. Light it before the ships come in.';

function hotspotAt(x, y) {
  for (const hot of HOTSPOTS) {
    if (x >= hot.x && x < hot.x + hot.w && y >= hot.y && y < hot.y + hot.h) return hot.id;
  }
  return null;
}

export function createWorld(random) {
  // random is kept for the seeded harness; this adventure is fully deterministic.
  void random;
  const state = {
    elapsed: 0,
    dialogue: START_DIALOGUE,
    inventory: [], // item ids, in pickup order: 'key', then 'oil'
    selected: -1, // index into inventory, or -1
    hasKey: false,
    chestOpen: false,
    lampFilled: false,
    lampLit: false,
    won: false,
    winSeconds: 0,
    hover: null, // hotspot id under the pointer, or null
    focus: 0, // keyboard-focused hotspot index
    miraX: 600,
    miraY: 340,
  };

  function reset() {
    state.elapsed = 0;
    state.dialogue = START_DIALOGUE;
    state.inventory = [];
    state.selected = -1;
    state.hasKey = false;
    state.chestOpen = false;
    state.lampFilled = false;
    state.lampLit = false;
    state.won = false;
    state.winSeconds = 0;
    state.hover = null;
    state.focus = 0;
  }

  function addItem(id) {
    if (!state.inventory.includes(id)) state.inventory.push(id);
  }

  function examine(id) {
    let events = EVENT_EXAMINE;
    if (id === 'telescope') {
      if (!state.hasKey) {
        state.hasKey = true;
        addItem('key');
        state.dialogue =
          'Through the telescope: something glints under the third step — a brass key! Mira pockets it.';
        events |= EVENT_PICKUP;
      } else {
        state.dialogue =
          'The telescope shows the harbour lights blinking on, one by one. The ships are coming.';
      }
    } else if (id === 'chest') {
      if (!state.chestOpen) {
        if (!state.hasKey) {
          state.dialogue = 'Locked tight. The sea chest needs a brass key — where would a keeper hide one?';
        } else {
          state.chestOpen = true;
          addItem('oil');
          state.dialogue = 'The brass key turns! Inside the chest: an oil can, still full. Mira takes it.';
          events |= EVENT_UNLOCK | EVENT_PICKUP;
        }
      } else {
        state.dialogue = 'The chest is empty now, except for a coil of old rope and the smell of salt.';
      }
    } else if (id === 'lamp') {
      if (state.lampLit) {
        state.dialogue = 'The lamp burns bright and steady. The beam is already sweeping the sea.';
      } else if (!state.lampFilled) {
        if (!state.inventory.includes('oil')) {
          state.dialogue = 'The oil lamp is dry as a bone. It needs oil — and the chest is still locked.';
        } else {
          state.lampFilled = true;
          state.dialogue = 'Mira pours the oil into the lamp. It sloshes, ready. Now it only needs a flame.';
          events |= EVENT_FILL;
        }
      } else {
        state.lampLit = true;
        state.won = true;
        state.winSeconds = state.elapsed;
        state.dialogue = 'Light! The beam sweeps the sea — the ships are safe tonight. The lighthouse is lit!';
        events |= EVENT_WIN;
      }
    }
    return events;
  }

  /** Click at logical (x, y). Returns event flags. Clicking Mira gives her a line. */
  function click(x, y) {
    if (state.won) return 0;
    const id = hotspotAt(x, y);
    if (id) return examine(id);
    // Mira herself: a generous click target around her figure.
    if (x >= state.miraX - 55 && x < state.miraX + 55 && y >= state.miraY && y < state.miraY + 136) {
      state.dialogue =
        'Mira, the keeper: "Three things, love: the key, the oil, the flame. The sea waits for no one."';
      return EVENT_EXAMINE;
    }
    return 0;
  }

  /** Keyboard: activate the focused hotspot. */
  function activateFocused() {
    if (state.won) return 0;
    return examine(HOTSPOTS[state.focus].id);
  }

  function cycleFocus(dir) {
    state.focus = (state.focus + dir + HOTSPOTS.length) % HOTSPOTS.length;
    state.hover = HOTSPOTS[state.focus].id;
  }

  function selectItem(index) {
    if (index >= 0 && index < state.inventory.length) state.selected = index;
  }

  function step(dt) {
    state.elapsed += dt;
    return 0;
  }

  reset();
  return { state, reset, step, click, examine, activateFocused, cycleFocus, selectItem, hotspotAt };
}
