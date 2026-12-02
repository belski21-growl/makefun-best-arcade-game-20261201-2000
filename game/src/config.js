// Every tuning number and colour for MAGNETRON in one place. The playfield is a fixed 1280x720
// logical area that the renderer scales into the window, so no drawing or rule below depends on
// the screen size. Colours are grouped by what they mean: the yard, Mag, scrap, enemies, effects.

export const FIELD = { width: 1280, height: 720 };

/** The simulation runs on a fixed step so the game plays the same whatever the display's rate. */
export const STEP = 1 / 60;

export const PALETTE = {
  // The Dead Yard: blue-black concrete, steel, and the amber of old sodium lamps.
  void: '#05080c',
  groundDeep: '#0d1319',
  ground: '#151d25',
  groundLit: '#1d2731',
  steel: '#2b3742',
  steelDark: '#161e26',
  steelEdge: '#4d5f6e',
  hazard: '#c99a34',
  hazardDark: '#6d5220',
  lamp: '#ffb35c',

  // Mag: warm ivory armour, cyan energy, orange warning paint.
  ivory: '#f0e6d2',
  ivoryMid: '#cbbfa6',
  ivoryShade: '#8d846f',
  ivoryEdge: '#fffaf0',
  cyan: '#4fe6ef',
  cyanHot: '#d8fdff',
  cyanDeep: '#1b8ea0',
  orange: '#ff7a2c',

  // Scrap materials.
  rust: '#a8542a',
  rustLight: '#d37a44',
  rustDeep: '#5e2d18',
  copper: '#c8763c',
  iron: '#6b7683',
  ironDark: '#2f3944',
  ironLight: '#b6c2cf',
  gold: '#e8b83c',
  energy: '#67f0ff',

  // Enemies.
  hostile: '#ff5236',
  hostileDark: '#7c2013',
  toxic: '#b6e33b',
  violet: '#9a6bff',

  // HUD.
  hudPlate: 'rgba(9, 15, 20, 0.82)',
  hudEdge: '#4a6070',
  hudCyan: '#6ef0f7',
  hudText: '#f2f7fa',
  hudMuted: '#a9c0cc',
  hudDanger: '#ff6a3d',
};

/** Font families: two vendored faces, loaded in main.js before the first frame. */
export const FONT = {
  display: '"MagDisplay", sans-serif',
  mono: '"MagMono", monospace',
};

export const MAG = {
  speed: 262,
  /** Body radius on the floor, used for contact and for the enemies' stopping distance. */
  radius: 40,
  /** The sprite is drawn at this multiple of its authoring size: Mag dominates the frame. */
  scale: 1.9,
  /** How far a loose piece is felt. Hugs the outer orbit band, so the ring is the ring. */
  attractRange: 182,
  dash: { speed: 760, time: 0.15, cooldown: 0.85 },
  /** Contact damage: a machine this close hurts, then Mag is briefly untouchable. */
  hitRange: 52,
  invuln: 1.7,
};

export const ORBIT = {
  /** Three concentric bands the metal rides, so the ring closes into a band instead of a line. */
  bands: [112, 142, 172],
  spin: 1.15,
  maxPieces: 18,
  /** Charge tiers, by piece count: the label the HUD shows and the movement penalty. */
  tiers: [
    { at: 0, name: 'IDLE', penalty: 1, colour: 'idle' },
    { at: 1, name: 'LIGHT', penalty: 0.96, colour: 'low' },
    { at: 5, name: 'HEAVY', penalty: 0.84, colour: 'mid' },
    { at: 10, name: 'CRITICAL', penalty: 0.68, colour: 'high' },
    { at: 15, name: 'OVERLOAD', penalty: 0.5, colour: 'over' },
  ],
};

export const ENEMY = {
  runner: { speed: 94, health: 3, radius: 30, scale: 2.35, score: 150, name: 'RUST RUNNER' },
  drone: { speed: 66, health: 2, radius: 26, scale: 2.4, score: 200, name: 'SCRAP DRONE' },
  brute: { speed: 54, health: 8, radius: 38, scale: 2.6, score: 400, name: 'SLAG BRUTE' },
};

/** The six waves. Each has a name for the banner, the mix of machines that arrives, and the
 *  objective line the HUD keeps on screen so the player always knows what this wave wants. */
export const WAVES = [
  { name: 'YARD PATROL', objective: 'DOWN 5 MACHINES', mix: ['runner', 'runner', 'runner', 'drone'], quota: 5 },
  { name: 'RUST SWARM', objective: 'DOWN 7 MACHINES', mix: ['runner', 'runner', 'drone', 'drone', 'runner'], quota: 7 },
  { name: 'DRONE SCREEN', objective: 'BREAK THE DRONE SCREEN', mix: ['drone', 'drone', 'runner', 'brute', 'drone'], quota: 9 },
  { name: 'SLAG LINE', objective: 'HOLD THE SLAG LINE', mix: ['brute', 'runner', 'runner', 'drone', 'brute'], quota: 11 },
  { name: 'MELTDOWN', objective: 'SURVIVE 13 MACHINES', mix: ['brute', 'drone', 'brute', 'runner', 'drone', 'runner'], quota: 13 },
  { name: 'SCRAP TITAN', objective: 'WRECK THE SCRAP TITAN', mix: [], quota: 1, boss: true },
];

/** One-line hints the HUD cycles along the bottom edge. Every one is true of the game as built. */
export const TIPS = [
  'HOLD SPACE TO PULL SCRAP INTO THE RING',
  'LEFT CLICK FLINGS THE RING AT THE CURSOR',
  'HEAVIER SCRAP HITS HARDER',
  '15 PIECES = OVERLOAD FLING',
  'SHIFT DASHES OUT OF THE WHIP ARC',
  'OIL SLICKS MAKE YOU SLIDE',
  'THE WHIP SWEEPS ITS TELEGRAPHED ARC',
];

/** The Scrap Titan: a slow, armoured hulk that changes gear as it is worn down. */
export const BOSS = {
  health: 260,
  radius: 96,
  scale: 2.9,
  speed: 34,
  phases: [
    { at: 1.0, name: 'WINDING UP', speed: 30 },
    { at: 0.66, name: 'CHAINGUN', speed: 46 },
    { at: 0.33, name: 'MELTDOWN', speed: 62 },
  ],
};

/** How many dust motes and embers the arena keeps alive; a fixed pool, nothing grows during play. */
export const AMBIENT = { dust: 104, embers: 76 };
