// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between three screens: title, play and win.
//
// ?seed=N fixes the run. ?shot=start|play|puzzle|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot. Tiny WebAudio bleeps are generated in code — no audio files.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FILL, EVENT_PICKUP, EVENT_UNLOCK, EVENT_WIN } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

let audio = null;
function bleep(freq, seconds = 0.09) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  } catch {
    // No audio device, or audio blocked: the game plays silent.
  }
}

function soundFor(events) {
  if (events & EVENT_WIN) {
    bleep(523, 0.12);
    setTimeout(() => bleep(659, 0.12), 110);
    setTimeout(() => bleep(784, 0.22), 220);
  } else if (events & EVENT_UNLOCK) bleep(392, 0.12);
  else if (events & EVENT_FILL) bleep(330, 0.12);
  else if (events & EVENT_PICKUP) bleep(587, 0.09);
  else if (events) bleep(440, 0.06);
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Light the lighthouse lamp before the ships come in.');
  }

  function winGame() {
    screen = SCREEN_WIN;
    const seconds = Math.round(world.state.winSeconds);
    if (best === 0 || seconds < best) {
      best = seconds;
      saveBest(best);
    }
    announce(`The lighthouse is lit! Finished in ${seconds} seconds. Best ${best}.`);
  }

  function inventorySlotAt(x, y) {
    if (y < 653 || y > 705) return -1;
    for (let i = 0; i < 2; i += 1) {
      const sx = 194 + i * 66;
      if (x >= sx && x < sx + 52) return i;
    }
    return -1;
  }

  function handleClick(x, y) {
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_WIN) {
      const r = renderer.restartRect;
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) startGame();
      return;
    }
    const slot = inventorySlotAt(x, y);
    if (slot >= 0) {
      world.selectItem(slot);
      bleep(440, 0.05);
      return;
    }
    const events = world.click(x, y);
    soundFor(events);
    if (events & EVENT_WIN) winGame();
    else if (events) announce(world.state.dialogue);
  }

  function handleEvents() {
    for (const event of input.takeEvents()) {
      if (event.type === 'click') handleClick(event.x, event.y);
      else if (event.type === 'cycle' && screen === SCREEN_PLAY) world.cycleFocus(event.dir);
      else if (event.type === 'confirm') {
        if (screen === SCREEN_TITLE) startGame();
        else if (screen === SCREEN_WIN) startGame();
        else {
          const events = world.activateFocused();
          soundFor(events);
          if (events & EVENT_WIN) winGame();
          else if (events) announce(world.state.dialogue);
        }
      } else if (event.type === 'restart' && screen === SCREEN_WIN) startGame();
      else if (event.type === 'select' && screen === SCREEN_PLAY) world.selectItem(event.index);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleEvents();
    // Hover highlight follows the pointer.
    const p = input.pointer();
    world.state.hover = p.inside ? world.hotspotAt(p.x, p.y) : null;
    canvas.style.cursor = world.state.hover ? 'pointer' : 'default';
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        world.step(STEP);
        accumulator -= STEP;
      }
    } else {
      // The title and win screens still animate (sun shimmer, beam, sparkles).
      while (accumulator >= STEP) {
        world.step(STEP);
        accumulator -= STEP;
      }
    }
    renderer.draw(world.state, screen, best);
  }

  announce('Mira and the Clockwork Lighthouse. Click or press Enter to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
