// Capture the 4 deterministic screenshots and play through the live game once.
// Usage: node shoot.mjs  (serve.ts must be running on :8080 first)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = 'http://localhost:8080';
const SHOTS = [
  ['1-start.jpg', '?shot=start&seed=1'],
  ['2-play.jpg', '?shot=play&seed=1'],
  ['3-puzzle.jpg', '?shot=puzzle&seed=1'],
  ['4-end.jpg', '?shot=end&seed=1'],
];

mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (err) => console.error('PAGE ERROR:', err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
});

for (const [name, query] of SHOTS) {
  await page.goto(BASE + '/' + query, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
  await page.screenshot({ path: `screenshots/${name}`, type: 'jpeg', quality: 82 });
  console.log('shot', name);
}

// Live playthrough: title -> click to start -> telescope -> chest -> lamp -> lamp = win.
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.mouse.click(640, 360); // start
await page.waitForTimeout(300);
await page.mouse.click(200, 350); // telescope: key
await page.waitForTimeout(300);
await page.mouse.click(300, 520); // chest: oil can
await page.waitForTimeout(300);
await page.mouse.click(860, 400); // lamp: fill
await page.waitForTimeout(300);
await page.mouse.click(860, 400); // lamp: light -> win
await page.waitForTimeout(800);
await page.screenshot({ path: '/tmp/playthrough-win.jpg', type: 'jpeg', quality: 82 });
console.log('playthrough done');
// Restart from the win screen via the R key, then confirm the title is back.
await page.keyboard.press('KeyR');
await page.waitForTimeout(400);
await page.screenshot({ path: '/tmp/playthrough-restart.jpg', type: 'jpeg', quality: 82 });
console.log('restart done');
await browser.close();
