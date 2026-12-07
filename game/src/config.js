// "Mira and the Clockwork Lighthouse" — a point-and-click adventure.
// Every tuning number, colour and hotspot in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 600, horizonY: 430 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PALETTE = {
  backdrop: '#1a1030',
  skyTop: '#2b1b4e',
  skyMid: '#7a3b6e',
  skyLow: '#e8703f',
  sun: '#ffd27a',
  sunCore: '#fff3c4',
  sea: '#3a4a7d',
  seaDark: '#2c3a66',
  seaLight: '#e8703f',
  cliff: '#4a3550',
  cliffDark: '#38273e',
  grass: '#5d6b3a',
  tower: '#f3e3c8',
  towerStripe: '#c65a4a',
  roof: '#3a2a4a',
  wood: '#7a5230',
  woodDark: '#5d3d22',
  brass: '#e8b64c',
  brassDark: '#a87c2a',
  chest: '#6b4423',
  lampGlow: '#ffd27a',
  panel: '#241a33',
  panelEdge: '#e8b64c',
  text: '#fdf3d8',
  muted: '#c9b8a3',
  miraDress: '#3f6fb5',
  miraHair: '#4a2c1a',
  miraSkin: '#f2c9a0',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Hotspots: id, label, rect in logical coordinates. */
export const HOTSPOTS = [
  { id: 'telescope', label: 'Brass telescope', x: 118, y: 300, w: 170, h: 190 },
  { id: 'chest', label: 'Locked sea chest', x: 210, y: 496, w: 210, h: 64 },
  { id: 'lamp', label: 'Oil lamp', x: 820, y: 352, w: 80, h: 118 },
];

export const ITEMS = {
  key: { id: 'key', label: 'Brass key', color: '#e8b64c' },
  oil: { id: 'oil', label: 'Oil can', color: '#b8b0a0' },
};

/** Where the fastest finish (seconds) is kept between visits (this browser only). */
export const BEST_KEY = 'mira-lighthouse.best-seconds';
