// The screenshot scenes behind ?shot=start|play|puzzle|end. Each one plays the real
// rules forward from a fresh world by clicking the real hotspots in order, so the
// frame is what a short game really looks like and the same seed always gives the
// same frame.
import { STEP } from './config.js';
import { SCREEN_PLAY, SCREEN_WIN } from './render.js';

function advance(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP);
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * time to show. start: the opening (no items yet). play: key + oil can in the
 * inventory, chest open. puzzle: lamp filled, about to be lit. end: the win.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    world.click(200, 350); // telescope -> brass key
    world.click(300, 520); // chest -> oil can
    world.state.focus = 1; // next step: the chest is done, the lamp is next
    advance(world, 2);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'puzzle') {
    world.click(200, 350);
    world.click(300, 520);
    world.click(860, 400); // lamp -> fill it
    world.state.focus = 2; // highlight the lamp: it is ready to light
    advance(world, 2);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    world.click(200, 350);
    world.click(300, 520);
    world.click(860, 400);
    advance(world, 42); // a believable play time before the final click
    world.click(860, 400); // lamp -> light it: win
    world.state.focus = 2;
    advance(world, 3);
    return { screen: SCREEN_WIN, best: 42 };
  }
  // start: the opening scene itself (no title panel), so Mira, the hotspots, the
  // opening dialogue and the inventory strip are all visible.
  advance(world, 2);
  return { screen: SCREEN_PLAY, best: 0 };
}
