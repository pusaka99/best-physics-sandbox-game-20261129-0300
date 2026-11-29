// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 664, toolbarW: 150 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;
/** Constraint solver passes per step: 3 keeps box towers standing without jitter. */
export const ITERATIONS = 3;
/** Gravity in px/s^2 for each gravity setting. */
export const GRAVITY = { normal: 1500, low: 520, zero: 0 };
/** Air drag applied to velocity each step (1 = none). */
export const DRAG = 0.999;
/** How much sideways speed a bounce keeps when a particle slides along a surface. */
export const SURFACE_FRICTION = 0.86;
/** Restitution of the bounciest material; the rest scale from it. */
export const BOUNCE = { rubber: 0.82, wood: 0.25, metal: 0.35, glass: 0.45, heavy: 0.1 };

/** The build toolbar, top to bottom: key, label, and what a click in the field spawns. */
export const TOOLS = [
  { id: 'grab', key: '1', label: 'Grab', hint: 'Drag parts' },
  { id: 'ball', key: '2', label: 'Ball', hint: 'Light ball' },
  { id: 'bouncy', key: '3', label: 'Bouncy', hint: 'Super ball' },
  { id: 'heavy', key: '4', label: 'Heavy', hint: 'Wrecking ball' },
  { id: 'box', key: '5', label: 'Box', hint: 'Wood crate' },
  { id: 'plank', key: '6', label: 'Plank', hint: 'Wood beam' },
  { id: 'chain', key: '7', label: 'Chain', hint: 'Hanging chain' },
  { id: 'erase', key: '8', label: 'Erase', hint: 'Remove parts' },
];

/** Preset scenes the player (and the screenshot stager) can drop in with one key. */
export const PRESETS = [
  { id: 'tower', key: 'T', label: 'Tower' },
  { id: 'bridge', key: 'B', label: 'Bridge' },
  { id: 'wreck', key: 'W', label: 'Wrecker' },
  { id: 'rain', key: 'R', label: 'Rain' },
];

export const PALETTE = {
  backdropTop: '#1c2438',
  backdropBottom: '#0d1320',
  sky: '#1b1f2a',
  ground: '#2a3040',
  groundTop: '#3a4152',
  panel: '#202634',
  panelEdge: '#39415a',
  text: '#eef1f5',
  muted: '#8b93a3',
  accent: '#f2c94c',
  wood: '#b07a45',
  woodDark: '#8a5f33',
  metal: '#9aa7b5',
  metalDark: '#6e7b8a',
  rubber: '#e5534b',
  glass: '#7fd4e6',
  heavy: '#3d4454',
  heavyDark: '#232833',
  chain: '#c8ccd4',
  ball: '#4fc3f7',
  ball2: '#7ee081',
  ball3: '#f28bb1',
  selected: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best topple score is kept between visits (this browser only). */
export const BEST_KEY = 'tumbleyard.best';
