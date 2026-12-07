// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is drawn in code — painted dusk coast, lighthouse, Mira, hotspots,
// dialogue box and inventory strip. No images, no network.
import { FIELD, FONT, HOTSPOTS, ITEMS, PALETTE, UI_FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

const DIALOGUE = { x: 24, y: 566, w: 1232, h: 74 };
const INVENTORY = { x: 24, y: 646, w: 1232, h: 66 };
const RESTART = { x: 540, y: 428, w: 200, h: 52 };

function wrapText(ctx, value, maxWidth) {
  const words = value.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font || FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font || FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function rect(x, y, w, h, color) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  function drawSky(state) {
    const g = context.createLinearGradient(0, 0, 0, FIELD.horizonY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.horizonY);
    // Stars fading in at dusk.
    for (let i = 0; i < 40; i += 1) {
      const sx = (i * 397) % 1280;
      const sy = (i * 173) % 190;
      const tw = 0.35 + 0.3 * Math.sin(state.elapsed * 2 + i);
      context.fillStyle = `rgba(255, 244, 200, ${Math.max(0.1, tw)})`;
      context.fillRect(sx, sy, 2.5, 2.5);
    }
    // Setting sun over the sea.
    circle(300, 372, 52, PALETTE.sun);
    circle(300, 372, 38, PALETTE.sunCore);
    // Clouds, warm-lit underneath.
    context.fillStyle = 'rgba(43, 27, 78, 0.85)';
    for (const [cx, cy, cw] of [[620, 120, 260], [880, 70, 200], [90, 90, 180]]) {
      context.beginPath();
      context.ellipse(cx, cy, cw / 2, 22, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = 'rgba(232, 112, 63, 0.5)';
    for (const [cx, cy, cw] of [[620, 138, 260], [880, 88, 200], [90, 108, 180]]) {
      context.beginPath();
      context.ellipse(cx, cy, cw / 2, 8, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Gulls.
    context.strokeStyle = '#241a33';
    context.lineWidth = 3;
    for (const [gx, gy, f] of [[700, 180, 0], [760, 150, 1], [520, 130, 2]]) {
      const flap = Math.sin(state.elapsed * 3 + f * 2) * 6;
      context.beginPath();
      context.moveTo(gx - 14, gy + flap);
      context.quadraticCurveTo(gx, gy - 6, gx, gy);
      context.quadraticCurveTo(gx, gy - 6, gx + 14, gy + flap);
      context.stroke();
    }
  }

  function drawSea(state) {
    const g = context.createLinearGradient(0, FIELD.horizonY, 0, 560);
    g.addColorStop(0, PALETTE.sea);
    g.addColorStop(1, PALETTE.seaDark);
    context.fillStyle = g;
    context.fillRect(0, FIELD.horizonY, FIELD.width, 140);
    // Sun's path on the water.
    for (let i = 0; i < 9; i += 1) {
      const w = 60 + i * 22;
      const y = 408 + i * 13;
      const shimmer = 0.25 + 0.15 * Math.sin(state.elapsed * 2 + i * 1.3);
      context.fillStyle = `rgba(255, 210, 122, ${shimmer})`;
      context.fillRect(300 - w / 2, y, w, 4);
    }
    // Wave lines.
    context.strokeStyle = 'rgba(253, 243, 216, 0.35)';
    context.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const y = 425 + i * 20;
      context.beginPath();
      for (let x = 0; x <= FIELD.width; x += 32) {
        const yy = y + Math.sin(x / 90 + state.elapsed * 1.2 + i) * 3;
        if (x === 0) context.moveTo(x, yy);
        else context.lineTo(x, yy);
      }
      context.stroke();
    }
    // A distant ship, lights on, heading for the lighthouse.
    context.fillStyle = '#1d1428';
    context.fillRect(1080, 448, 90, 14);
    context.fillRect(1110, 432, 26, 16);
    circle(1112, 428, 2, PALETTE.lampGlow);
    circle(1128, 428, 2, PALETTE.lampGlow);
    circle(1150, 428, 2, PALETTE.lampGlow);
    // Distant headland.
    context.fillStyle = PALETTE.cliffDark;
    context.beginPath();
    context.moveTo(0, 470);
    context.lineTo(0, 430);
    context.lineTo(120, 430);
    context.lineTo(180, 470);
    context.closePath();
    context.fill();
  }

  function drawGround(state) {
    // Cliff-top grass, sloping down to the left.
    context.fillStyle = PALETTE.cliff;
    context.beginPath();
    context.moveTo(0, 470);
    context.lineTo(FIELD.width, 470);
    context.lineTo(FIELD.width, 566);
    context.lineTo(0, 566);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 470, FIELD.width, 10);
    // Grass tufts and pebbles.
    context.strokeStyle = PALETTE.grass;
    context.lineWidth = 2;
    for (let i = 0; i < 26; i += 1) {
      const gx = (i * 173 + 40) % 1260;
      const gy = 478 + ((i * 47) % 70);
      context.beginPath();
      context.moveTo(gx, gy);
      context.lineTo(gx - 4, gy - 9);
      context.moveTo(gx, gy);
      context.lineTo(gx + 4, gy - 8);
      context.stroke();
    }
    context.fillStyle = PALETTE.cliffDark;
    for (let i = 0; i < 12; i += 1) {
      circle((i * 211 + 90) % 1260, 540 + ((i * 31) % 20), 4, PALETTE.cliffDark);
    }
    void state;
  }

  function drawLighthouse(state) {
    const tx = 950;
    const tw = 150;
    // Stone steps up to the door — the third step hides the key.
    context.fillStyle = PALETTE.cliffDark;
    for (let i = 0; i < 3; i += 1) {
      context.fillRect(tx - 30 - i * 14, 540 - i * 12, 60 + i * 28, 12);
    }
    if (!state.hasKey) {
      const glint = 0.5 + 0.5 * Math.sin(state.elapsed * 4);
      context.fillStyle = `rgba(255, 210, 122, ${glint})`;
      context.beginPath();
      context.moveTo(tx - 8, 500);
      context.lineTo(tx + 2, 494);
      context.lineTo(tx + 12, 500);
      context.lineTo(tx + 2, 506);
      context.closePath();
      context.fill();
    }
    // Tower with red stripes.
    rect(tx, 150, tw, 400, PALETTE.tower);
    context.fillStyle = PALETTE.towerStripe;
    context.fillRect(tx, 230, tw, 46);
    context.fillRect(tx, 350, tw, 46);
    context.fillRect(tx, 470, tw, 46);
    // Shading on the tower's right edge.
    context.fillStyle = 'rgba(43, 27, 78, 0.18)';
    context.fillRect(tx + tw - 22, 150, 22, 400);
    // Door.
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(tx + 58, 480, 44, 66);
    circle(tx + 92, 512, 3, PALETTE.brass);
    // Lamp room and roof.
    rect(tx - 8, 108, tw + 16, 44, PALETTE.roof);
    context.fillStyle = state.lampLit ? PALETTE.lampGlow : '#3a2a4a';
    context.fillRect(tx + 18, 116, tw - 36, 30);
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      context.beginPath();
      context.moveTo(tx + 18 + i * 38, 116);
      context.lineTo(tx + 18 + i * 38, 146);
      context.stroke();
    }
    context.fillStyle = PALETTE.roof;
    context.beginPath();
    context.moveTo(tx - 14, 108);
    context.lineTo(tx + tw / 2, 62);
    context.lineTo(tx + tw + 14, 108);
    context.closePath();
    context.fill();
    // The beam, sweeping when the lamp is lit.
    if (state.lampLit) {
      const angle = Math.sin(state.elapsed * 0.6) * 0.45 - 0.35;
      const bx = tx + tw / 2;
      const by = 130;
      const len = 1150;
      const spread = 0.16;
      context.fillStyle = 'rgba(255, 210, 122, 0.28)';
      context.beginPath();
      context.moveTo(bx, by);
      context.lineTo(bx + Math.cos(angle - spread) * len, by + Math.sin(angle - spread) * len);
      context.lineTo(bx + Math.cos(angle + spread) * len, by + Math.sin(angle + spread) * len);
      context.closePath();
      context.fill();
      const glow = 26 + 6 * Math.sin(state.elapsed * 5);
      circle(bx, by, glow, 'rgba(255, 210, 122, 0.55)');
    }
  }

  function drawTelescope(state) {
    const cx = 203;
    // Tripod legs.
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(cx, 380);
    context.lineTo(cx - 42, 470);
    context.moveTo(cx, 380);
    context.lineTo(cx + 42, 470);
    context.moveTo(cx, 380);
    context.lineTo(cx, 470);
    context.stroke();
    // Brass tube, angled up toward the sea.
    context.save();
    context.translate(cx, 350);
    context.rotate(-0.5);
    context.fillStyle = PALETTE.brass;
    context.fillRect(-78, -16, 156, 32);
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(62, -20, 26, 40);
    context.fillStyle = '#2b1b4e';
    context.fillRect(84, -12, 10, 24);
    context.restore();
    void state;
  }

  function drawChest(state) {
    const x = 210;
    const y = 496;
    const w = 210;
    const h = 64;
    context.fillStyle = PALETTE.chest;
    context.fillRect(x, y, w, h);
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(x, y, w, 10);
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(x + 40, y);
    context.lineTo(x + 40, y + h);
    context.moveTo(x + w - 40, y);
    context.lineTo(x + w - 40, y + h);
    context.stroke();
    if (state.chestOpen) {
      // Lid swung open, chest empty.
      context.fillStyle = PALETTE.chest;
      context.save();
      context.translate(x + 6, y + 4);
      context.rotate(-0.5);
      context.fillRect(0, -34, w - 12, 34);
      context.restore();
      context.fillStyle = '#241a33';
      context.fillRect(x + 12, y + 12, w - 24, 26);
    } else {
      // Brass lock.
      rect(x + w / 2 - 14, y + 18, 28, 26, PALETTE.brass);
      circle(x + w / 2, y + 30, 5, PALETTE.woodDark);
    }
  }

  function drawLampPost(state) {
    const px = 860;
    // Post beside the lighthouse door.
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(px - 5, 372, 10, 98);
    context.beginPath();
    context.moveTo(px - 5, 372);
    context.lineTo(px + 30, 352);
    context.lineTo(px + 30, 362);
    context.lineTo(px + 5, 380);
    context.closePath();
    context.fill();
    // Hanging oil lamp.
    const lx = px + 30;
    const ly = 392;
    if (state.lampLit) {
      circle(lx, ly, 44 + 5 * Math.sin(state.elapsed * 5), 'rgba(255, 210, 122, 0.35)');
    } else if (state.lampFilled) {
      circle(lx, ly, 20, 'rgba(255, 210, 122, 0.18)');
    }
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(lx, 362);
    context.lineTo(lx, ly - 14);
    context.stroke();
    context.fillStyle = PALETTE.brass;
    context.fillRect(lx - 12, ly - 14, 24, 28);
    context.fillStyle = state.lampLit ? PALETTE.sunCore : '#3a2a4a';
    context.fillRect(lx - 8, ly - 8, 16, 16);
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(lx - 14, ly + 14, 28, 5);
  }

  function drawMira(state) {
    const x = state.miraX;
    const top = state.miraY;
    // Gentle idle sway.
    const sway = Math.sin(state.elapsed * 1.4) * 2;
    // Dress.
    context.fillStyle = PALETTE.miraDress;
    context.beginPath();
    context.moveTo(x - 14, top + 62);
    context.lineTo(x + 14, top + 62);
    context.lineTo(x + 26, top + 128);
    context.lineTo(x - 26, top + 128);
    context.closePath();
    context.fill();
    // Apron and belt.
    context.fillStyle = '#fdf3d8';
    context.fillRect(x - 12, top + 66, 24, 34);
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(x - 14, top + 98, 28, 5);
    // Arms.
    context.strokeStyle = PALETTE.miraSkin;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(x - 12, top + 66);
    context.lineTo(x - 24 + sway, top + 92);
    context.moveTo(x + 12, top + 66);
    context.lineTo(x + 24 - sway, top + 92);
    context.stroke();
    // Head, hair, scarf.
    circle(x, top + 34, 17, PALETTE.miraSkin);
    context.fillStyle = PALETTE.miraHair;
    context.beginPath();
    context.arc(x, top + 28, 18, Math.PI, 0);
    context.fill();
    context.fillRect(x - 18, top + 24, 8, 34);
    context.fillRect(x + 10, top + 24, 8, 34);
    context.fillStyle = '#c65a4a';
    context.fillRect(x - 16, top + 52, 32, 10);
    // Eyes and smile.
    context.fillStyle = '#241a33';
    circle(x - 6, top + 34, 2, '#241a33');
    circle(x + 6, top + 34, 2, '#241a33');
    context.strokeStyle = '#241a33';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, top + 40, 5, 0.2, Math.PI - 0.2);
    context.stroke();
    // Boots.
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(x - 16, top + 128, 12, 8);
    context.fillRect(x + 4, top + 128, 12, 8);
  }

  function drawHotspotHighlights(state) {
    const active = state.hover || HOTSPOTS[state.focus].id;
    for (const hot of HOTSPOTS) {
      const isActive = hot.id === active;
      if (isActive) {
        context.save();
        context.strokeStyle = PALETTE.brass;
        context.lineWidth = 3;
        context.setLineDash([8, 6]);
        context.lineDashOffset = -state.elapsed * 20;
        context.strokeRect(hot.x - 6, hot.y - 6, hot.w + 12, hot.h + 12);
        context.restore();
        context.fillStyle = 'rgba(255, 210, 122, 0.12)';
        context.fillRect(hot.x - 6, hot.y - 6, hot.w + 12, hot.h + 12);
        // Label above the hotspot.
        const label = hot.id === 'chest' && !state.chestOpen && !state.hasKey
          ? 'Locked sea chest'
          : hot.id === 'chest' && state.chestOpen
            ? 'Sea chest (open)'
            : hot.id === 'lamp' && state.lampLit
              ? 'Oil lamp (lit)'
              : hot.label;
        context.font = `600 20px ${UI_FONT}`;
        const w = context.measureText(label).width + 20;
        const lx = Math.min(Math.max(hot.x + hot.w / 2 - w / 2, 8), FIELD.width - w - 8);
        const ly = Math.max(hot.y - 34, 8);
        context.fillStyle = 'rgba(36, 26, 51, 0.92)';
        context.fillRect(lx, ly, w, 28);
        context.fillStyle = PALETTE.text;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(label, lx + w / 2, ly + 15);
      } else {
        // A soft sparkle so every hotspot reads as usable even without hover.
        const tw = 0.4 + 0.4 * Math.sin(state.elapsed * 2.5 + hot.x);
        context.fillStyle = `rgba(255, 210, 122, ${tw})`;
        context.beginPath();
        context.arc(hot.x + hot.w - 8, hot.y + 8, 4, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawDialogue(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h);
    context.font = `italic 24px ${FONT}`;
    const lines = wrapText(context, state.dialogue, DIALOGUE.w - 140);
    context.fillStyle = PALETTE.text;
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    const startY = DIALOGUE.y + DIALOGUE.h / 2 - ((lines.length - 1) * 15);
    lines.slice(0, 2).forEach((line, i) => {
      context.fillText(line, DIALOGUE.x + 20, startY + i * 30);
    });
    text('Mira', DIALOGUE.x + DIALOGUE.w - 110, DIALOGUE.y + 26, 16, PALETTE.muted, 'right', UI_FONT);
    text('Click a hotspot · Tab + Enter', DIALOGUE.x + DIALOGUE.w - 110, DIALOGUE.y + 52, 14, PALETTE.muted, 'right', UI_FONT);
  }

  function drawItemIcon(id, x, y, size) {
    if (id === 'key') {
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 5;
      context.beginPath();
      context.arc(x + 16, y + size / 2, 9, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(x + 25, y + size / 2);
      context.lineTo(x + 48, y + size / 2);
      context.moveTo(x + 40, y + size / 2);
      context.lineTo(x + 40, y + size / 2 + 9);
      context.moveTo(x + 48, y + size / 2);
      context.lineTo(x + 48, y + size / 2 + 9);
      context.stroke();
    } else if (id === 'oil') {
      context.fillStyle = '#b8b0a0';
      context.beginPath();
      context.moveTo(x + 12, y + 14);
      context.lineTo(x + 34, y + 14);
      context.lineTo(x + 40, y + 30);
      context.lineTo(x + 40, y + 46);
      context.lineTo(x + 12, y + 46);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.brassDark;
      context.fillRect(x + 38, y + 18, 12, 6);
      context.fillStyle = '#8a7a5a';
      context.fillRect(x + 18, y + 8, 10, 8);
    }
  }

  function drawInventory(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(INVENTORY.x, INVENTORY.y, INVENTORY.w, INVENTORY.h);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(INVENTORY.x, INVENTORY.y, INVENTORY.w, INVENTORY.h);
    text('Inventory', INVENTORY.x + 18, INVENTORY.y + 42, 20, PALETTE.text, 'left', UI_FONT);
    const slotSize = 52;
    const slots = Math.max(state.inventory.length, 2);
    for (let i = 0; i < slots; i += 1) {
      const sx = INVENTORY.x + 170 + i * (slotSize + 14);
      const sy = INVENTORY.y + 7;
      context.fillStyle = i === state.selected ? 'rgba(232, 182, 76, 0.25)' : 'rgba(253, 243, 216, 0.07)';
      context.fillRect(sx, sy, slotSize, slotSize);
      context.strokeStyle = i === state.selected ? PALETTE.brass : 'rgba(253, 243, 216, 0.4)';
      context.lineWidth = i === state.selected ? 3 : 1;
      context.strokeRect(sx, sy, slotSize, slotSize);
      const id = state.inventory[i];
      if (id) {
        drawItemIcon(id, sx, sy, slotSize);
        text(ITEMS[id].label, sx + slotSize / 2, INVENTORY.y + 62, 13, PALETTE.muted, 'center', UI_FONT);
      } else {
        text('—', sx + slotSize / 2, INVENTORY.y + 40, 20, PALETTE.muted, 'center', UI_FONT);
      }
    }
    const steps = ['1 Find the key', '2 Open the chest', '3 Fill the lamp', '4 Light it'];
    const done = [state.hasKey, state.chestOpen, state.lampFilled, state.lampLit];
    let tx = INVENTORY.x + 560;
    context.font = `15px ${UI_FONT}`;
    steps.forEach((step, i) => {
      const label = `${done[i] ? '✓' : '○'} ${step}`;
      context.fillStyle = done[i] ? PALETTE.brass : PALETTE.muted;
      context.textAlign = 'left';
      context.textBaseline = 'middle';
      context.fillText(label, tx, INVENTORY.y + 34);
      tx += context.measureText(label).width + 22;
    });
  }

  function drawTopBar(state, best) {
    text('Mira and the Clockwork Lighthouse', 24, 34, 26, PALETTE.text, 'left');
    const mins = Math.floor(state.elapsed / 60);
    const secs = Math.floor(state.elapsed % 60);
    const clock = `${mins}:${String(secs).padStart(2, '0')}`;
    text(clock, FIELD.width - 24, 34, 24, PALETTE.text, 'right', UI_FONT);
    if (best > 0) {
      text(`Best ${best}s`, FIELD.width - 110, 34, 18, PALETTE.muted, 'right', UI_FONT);
    }
  }

  function drawPanel(title, lines, prompt) {
    const w = 720;
    const h = 150 + lines.length * 34;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2 - 40;
    context.fillStyle = 'rgba(20, 12, 32, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, w, h);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, w, h);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 68, 36, PALETTE.text, 'center');
    lines.forEach((line, i) => {
      text(line, FIELD.width / 2, y + 122 + i * 34, 21, PALETTE.muted, 'center');
    });
    text(prompt, FIELD.width / 2, y + h - 30, 22, PALETTE.brass, 'center');
  }

  /** Paint one frame: the scene, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawSea(state);
    drawGround(state);
    drawLighthouse(state);
    drawTelescope(state);
    drawChest(state);
    drawLampPost(state);
    drawMira(state);
    if (screen !== SCREEN_TITLE) drawHotspotHighlights(state);
    drawDialogue(state);
    drawInventory(state);
    drawTopBar(state, best);
    if (screen === SCREEN_TITLE) {
      drawPanel(
        'Mira and the Clockwork Lighthouse',
        [
          'Dusk is falling on the harbour. The lighthouse lamp is dry,',
          'the ships are coming in, and only Mira can light the way.',
          'Click the telescope, the sea chest and the oil lamp.',
          'Mouse: click hotspots · Keyboard: Tab to choose, Enter to use,',
          '1 / 2 to pick an inventory item · R to restart.',
        ],
        'Click or press Enter to begin',
      );
    } else if (screen === SCREEN_WIN) {
      drawPanel(
        'The lighthouse is lit!',
        [
          `Mira lit the lamp in ${Math.round(state.winSeconds)} second${Math.round(state.winSeconds) === 1 ? '' : 's'}.`,
          'The beam sweeps the sea — every ship finds its way home.',
        ],
        '',
      );
      // Restart button.
      context.fillStyle = PALETTE.brass;
      context.fillRect(RESTART.x, RESTART.y, RESTART.w, RESTART.h);
      text('Play again (R)', RESTART.x + RESTART.w / 2, RESTART.y + 34, 22, '#241a33', 'center', UI_FONT);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, restartRect: RESTART };
}
