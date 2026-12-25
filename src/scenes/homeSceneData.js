// =========================================================================
// HOME SCENE STATIC DATA — 11x18 TINY SWORDS ISLAND
// =========================================================================
import { BUILDING_SPRITES } from '../render/sprites.js';

export const GRID_COLS = 11;
export const GRID_ROWS = 18;

export const LAND_MASK = [
  '...........', // r00: open sea at top
  '..1111111..', // r01: natural citadel peak (c=2..8)
  '11111111111', // r02: northwest cape + east ramp entry
  '11111111111', // r03: north cliff base
  '.1111111111', // r04: green base below west cliff
  '....1111111', // r05: west cove + east cape
  '11111111111', // r06: west cape + east cape
  '11111111111', // r07: wide central body
  '111111111..', // r08: +1 tile right (c=8, r=8) + east bay
  '11111111...', // r09: east bay
  '11111111...', // r10: east bay through r10
  '11111111111', // r11: east headland
  '11111111111', // r12: east headland
  '11111111111', // r13: green base below east headland cliff
  '.11111111.1', // r14: south village + small east outcrop
  '..111111...', // r15: narrowing south coast
  '...1111....', // r16: south peninsula
  '...1111.11.'  // r17: south peninsula exiting bottom + southeast islet
];

// Clean rectangular plateaus (north citadel, high west ridge, and east headland)
export const ELEVATED_RECTS = [
  // Clean north citadel (c=2..8, r=1..2, cliff at r=3)
  { c: 2, r: 1, w: 7, h: 2, bleedLeft: false, bleedRight: false },
  // East coastal headland (cliff at r=13)
  { c: 8, r: 11, w: 3, h: 2, bleedLeft: false, bleedRight: true }
];

// Unified left-center hill (no internal vertical seams at c=1..2 or c=4..5)
export const MID_HILL_L1_MASK = [
  '...........',
  '...........',
  '...........',
  '...........',
  '...........',
  '...........',
  '...........',
  '...........',
  '111111.....', // r08: c=0..5
  '111111.....', // r09: c=0..5
  '11111......', // r10: c=0..4 (cliff at c=5, r=10)
  '11.........', // r11: c=0..1 (cliff at c=2..4, r=11 and c=0..1, r=12)
  '...........',
  '...........',
  '...........',
  '...........',
  '...........',
  '...........'
];

// Upper crest of west hill (drawn cleanly on top, continuous cliff at r=9)
export const MID_HILL_L2_RECT = { c: 0, r: 8, w: 4, h: 1, bleedLeft: true, bleedRight: false };

export const RAMPS = [
  { c: 9, r: 2, side: 'right' }, // Citadel east ramp
  { c: 6, r: 8, side: 'right' }, // Central hill ramp
  { c: 7, r: 11, side: 'left' }  // East headland ramp
];

export const BUILDINGS = [
  { id: 'castle',    sprite: BUILDING_SPRITES.blue_castle,    c: 5.0,  r: 1.32, bw: 2.52 },
  { id: 'barracks',  sprite: BUILDING_SPRITES.blue_barracks,  c: 1.75, r: 6.45, bw: 1.62 },
  { id: 'archery',   sprite: BUILDING_SPRITES.blue_archery,   c: 9.05, r: 6.35, bw: 1.52 },
  { id: 'tower',     sprite: BUILDING_SPRITES.blue_tower,     c: 9.25, r: 11.65, bw: 1.12 },
  { id: 'monastery', sprite: BUILDING_SPRITES.blue_monastery, c: 3.25, r: 12.55, bw: 1.58 },
  { id: 'house1',    sprite: BUILDING_SPRITES.blue_house1,    c: 3.65, r: 14.85, bw: 1.24 },
  { id: 'house3',    sprite: BUILDING_SPRITES.blue_house3,    c: 6.45, r: 14.55, bw: 1.24 }
];

// Rooftop guards (centered on castle, tower, barracks) + archer by archery range + monk by church and sheep
export const STATIC_TROOPS = [
  { type: 'arquero',    team: 'blue', c: 4.35, r: 1.20,  flip: false, phase: 0.4, roof: true,  sortY: 2.25 },
  { type: 'espadachin', team: 'blue', c: 5.62, r: 1.20,  flip: true,  phase: 1.9, roof: true,  sortY: 2.25 },
  { type: 'arquero',    team: 'blue', c: 9.25, r: 11.34, flip: true,  phase: 1.1, roof: true,  sortY: 12.6 },
  { type: 'espadachin', team: 'blue', c: 1.75, r: 6.32,  flip: false, phase: 2.6, roof: true,  sortY: 7.35 },
  { type: 'arquero',    team: 'blue', c: 8.02, r: 6.59,  flip: true,  phase: 0.7, roof: false },
  { type: 'curandero',  team: 'blue', c: 4.28, r: 13.55, flip: false, phase: 1.4, roof: false }
];

// Mixed groves (idx 0,1 = pines 192x256, idx 2,3 = leafy oaks 192x192)
// All trunks firmly planted on grass, never touching water
export const TREES = [
  { c: 8.25, r: 1.85, idx: 2, scale: 1.04, flip: false },
  { c: 0.78, r: 2.55, idx: 0, scale: 1.10, flip: false },
  { c: 1.45, r: 2.38, idx: 3, scale: 0.94, flip: true },
  { c: 1.52, r: 2.98, idx: 2, scale: 1.02, flip: false },
  { c: 1.08, r: 3.30, idx: 1, scale: 0.98, flip: true },
  { c: 9.35, r: 5.55, idx: 1, scale: 1.18, flip: false },
  { c: 9.95, r: 6.75, idx: 2, scale: 0.96, flip: true },
  { c: 0.68, r: 6.75, idx: 1, scale: 1.06, flip: false },
  { c: 0.75, r: 8.45, idx: 0, scale: 1.12, flip: true },
  { c: 1.65, r: 8.35, idx: 3, scale: 0.96, flip: false },
  { c: 2.55, r: 8.55, idx: 2, scale: 1.02, flip: false },
  { c: 3.45, r: 8.40, idx: 3, scale: 0.92, flip: true },
  { c: 4.55, r: 8.65, idx: 0, scale: 1.04, flip: false },
  { c: 0.85, r: 10.35, idx: 2, scale: 1.00, flip: false },
  { c: 1.65, r: 10.65, idx: 1, scale: 0.94, flip: true },
  { c: 2.75, r: 10.15, idx: 3, scale: 0.90, flip: false },
  { c: 5.25, r: 5.05, idx: 3, scale: 0.92, flip: false },
  { c: 1.68, r: 14.05, idx: 2, scale: 1.06, flip: false },
  { c: 2.18, r: 14.12, idx: 0, scale: 1.02, flip: true },
  { c: 1.87, r: 14.53, idx: 1, scale: 0.90, flip: false },
  { c: 2.65, r: 14.59, idx: 3, scale: 0.92, flip: true },
  { c: 3.78, r: 16.72, idx: 1, scale: 1.00, flip: false },
  { c: 6.12, r: 16.35, idx: 3, scale: 0.94, flip: true },
  { c: 9.05, r: 17.32, idx: 2, scale: 0.92, flip: false },
  { c: 2.93, r: 1.70, idx: 3, scale: 0.94, flip: false },
  { c: 2.58, r: 1.47, idx: 2, scale: 0.94, flip: false },
  { c: 2.72, r: 2.50, idx: 2, scale: 0.94, flip: false },
  { c: 4.84, r: 4.80, idx: 2, scale: 0.94, flip: false },
  { c: 10.34, r: 2.43, idx: 2, scale: 0.94, flip: false }
];

export const BUSHES = [
  { c: 1.65, r: 3.55, type: 'bush4', scale: 0.88 },
  { c: 0.45, r: 3.25, type: 'bush1', scale: 0.80 },
  { c: 8.45, r: 8.45, type: 'bush3', scale: 0.78 },
  { c: 2.65, r: 2.35, type: 'bush1', scale: 0.88 },
  { c: 4.33, r: 2.54, type: 'bush4', scale: 0.72 },
  { c: 6.85, r: 1.45, type: 'bush3', scale: 0.74 },
  { c: 7.55, r: 2.15, type: 'bush2', scale: 0.90 },
  { c: 8.45, r: 1.65, type: 'bush1', scale: 0.78 },
  { c: 2.55, r: 4.45, type: 'bush3', scale: 0.78 },
  { c: 4.55, r: 5.35, type: 'bush4', scale: 0.88 },
  { c: 5.85, r: 4.65, type: 'bush1', scale: 0.74 },
  { c: 6.45, r: 5.45, type: 'bush2', scale: 0.82 },
  { c: 8.65, r: 4.55, type: 'bush4', scale: 0.80 },
  { c: 3.45, r: 6.65, type: 'bush2', scale: 0.78 },
  { c: 5.45, r: 6.95, type: 'bush3', scale: 0.74 },
  { c: 8.25, r: 6.95, type: 'bush1', scale: 0.86 },
  { c: 10.15, r: 5.85, type: 'bush3', scale: 0.76 },
  { c: 1.15, r: 8.85, type: 'bush2', scale: 0.76 },
  { c: 2.85, r: 8.95, type: 'bush1', scale: 0.74 },
  { c: 4.75, r: 9.75, type: 'bush2', scale: 0.74 },
  { c: 0.42, r: 11.12, type: 'bush1', scale: 0.80 },
  { c: 2.35, r: 10.82, type: 'bush4', scale: 0.78 },
  { c: 8.45, r: 11.45, type: 'bush3', scale: 0.74 },
  { c: 10.15, r: 12.15, type: 'bush2', scale: 0.82 },
  { c: 1.55, r: 13.45, type: 'bush3', scale: 0.76 },
  { c: 5.35, r: 12.95, type: 'bush1', scale: 0.76 },
  { c: 10.45, r: 14.55, type: 'bush4', scale: 0.86 },
  { c: 4.75, r: 15.65, type: 'bush3', scale: 0.88 },
  { c: 5.45, r: 14.95, type: 'bush2', scale: 0.74 },
  { c: 7.35, r: 15.15, type: 'bush1', scale: 0.84 },
  { c: 4.15, r: 17.35, type: 'bush4', scale: 0.78 },
  { c: 5.85, r: 17.15, type: 'bush1', scale: 0.74 },
  { c: 8.65, r: 17.55, type: 'bush2', scale: 0.78 },
  { c: 8.50, r: 2.09, type: 'bush1', scale: 1.00 },
  { c: 6.55, r: 1.96, type: 'bush1', scale: 1.00 },
  { c: 10.72, r: 14.32, type: 'bush1', scale: 1.00 },
  { c: 9.37, r: 17.67, type: 'bush1', scale: 1.00 }
];

export const ROCKS = [
  { c: 0.51, r: 3.59, idx: 0, scale: 0.66 },
  { c: 2.46, r: 15.55, idx: 3, scale: 0.64 },
  { c: 6.25, r: 17.45, idx: 0, scale: 0.68 }
];

export const RESOURCES = [
  { kind: 'stump', c: 2.25, r: 14.92 },
  { kind: 'wood',  c: 2.75, r: 15.10 },
  { kind: 'gold',  c: 8.45, r: 13.78 },
  // Flock of sheep on the south and center meadow (mixing idle and grazing)
  { kind: 'sheep', grass: true,  c: 4.05, r: 15.85, flip: false, phase: 0.3 },
  { kind: 'sheep', grass: false, c: 4.75, r: 16.35, flip: true,  phase: 1.8 },
  { kind: 'sheep', grass: true,  c: 5.65, r: 15.95, flip: false, phase: 3.2 },
  { kind: 'sheep', grass: false, c: 4.95, r: 17.05, flip: false, phase: 4.5 },
  { kind: 'sheep', grass: true,  c: 5.55, r: 16.75, flip: true,  phase: 2.1 },
  { kind: 'sheep', grass: true,  c: 4.45, r: 14.05, flip: false, phase: 0.9 },
  { kind: 'sheep', grass: false, c: 5.25, r: 13.85, flip: true,  phase: 2.8 }
];

// Working pawns: lumberjack in forest, visible miner, and builders
export const WORKERS = [
  { action: 'axe',     c: 2.24, r: 14.66, flip: false, phase: 0.0 },
  { action: 'hammer',  c: 7.24, r: 14.95, flip: true,  phase: 1.3 },
  { action: 'pickaxe', c: 8.00, r: 13.88, flip: false, phase: 2.5 },
  { action: 'hammer',  c: 4.15, r: 12.75, flip: true,  phase: 0.8 }
];

// Live patrols respecting elevation levels, cliffs, and ramps
export const PATROLS = [
  // 0. Guard patrolling in front of the Castle (left to right on upper terrace)
  {
    type: 'espadachin',
    team: 'blue',
    speed: 0.82,
    pauseDur: 1.8,
    waypoints: [
      { c: 3.15, r: 2.48 },
      { c: 7.15, r: 2.48 }
    ],
    segIdx: 0,
    segT: 0.35,
    pauseTimer: 0,
    x: 4.5,
    y: 2.48,
    flipX: false,
    moving: true
  },
  // 1. Pawn carrying meat from the sheep flock to the south village house
  {
    pawnMeat: true,
    speed: 0.68,
    pauseDur: 2.2,
    waypoints: [
      { c: 5.15, r: 16.35 },
      { c: 5.95, r: 15.15 }
    ],
    segIdx: 0,
    segT: 0.2,
    pauseTimer: 0.8,
    x: 5.3,
    y: 16.1,
    flipX: false,
    moving: false
  },
  // 2. South village patrol (100% on level 0)
  {
    type: 'espadachin',
    team: 'blue',
    speed: 0.92,
    pauseDur: 1.5,
    waypoints: [
      { c: 4.35, r: 15.55 },
      { c: 5.65, r: 15.35 },
      { c: 5.15, r: 16.85 },
      { c: 4.25, r: 16.45 }
    ],
    segIdx: 0,
    segT: 0.25,
    pauseTimer: 0,
    x: 4.6,
    y: 15.5,
    flipX: false,
    moving: true
  },
  // 3. Lancer walking up and down CENTRAL RAMP (c=6, r=8..9) entering from its east base (c=7.18, r=9.22)
  {
    type: 'lancero',
    team: 'blue',
    speed: 0.78,
    pauseDur: 1.9,
    waypoints: [
      { c: 6.45, r: 11.35 },
      { c: 7.22, r: 10.15, noPause: true },
      { c: 7.18, r: 9.22,  noPause: true },
      { c: 6.45, r: 8.88,  noPause: true },
      { c: 5.55, r: 8.62,  noPause: true },
      { c: 4.85, r: 9.35 },
      { c: 5.55, r: 8.62,  noPause: true },
      { c: 6.45, r: 8.88,  noPause: true },
      { c: 7.18, r: 9.22,  noPause: true },
      { c: 7.22, r: 10.15, noPause: true }
    ],
    segIdx: 0,
    segT: 0.35,
    pauseTimer: 0,
    x: 6.72,
    y: 10.92,
    flipX: false,
    moving: true
  },
  // 4. Swordsman walking up and down EAST RAMP (c=7, r=11..12) entering from its west base (c=6.75, r=12.45)
  {
    type: 'espadachin',
    team: 'blue',
    speed: 0.80,
    pauseDur: 1.9,
    waypoints: [
      { c: 6.35, r: 13.15 },
      { c: 6.75, r: 12.45, noPause: true },
      { c: 7.45, r: 12.15, noPause: true },
      { c: 8.25, r: 11.85, noPause: true },
      { c: 8.35, r: 12.35 },
      { c: 8.25, r: 11.85, noPause: true },
      { c: 7.45, r: 12.15, noPause: true },
      { c: 6.75, r: 12.45, noPause: true }
    ],
    segIdx: 0,
    segT: 0.25,
    pauseTimer: 0,
    x: 6.45,
    y: 12.97,
    flipX: false,
    moving: true
  },
  // 5. Archer slowly patrolling the cliff left of the church (level 1, c=0..1, r=11)
  {
    type: 'arquero',
    team: 'blue',
    speed: 0.42,
    pauseDur: 3.0,
    waypoints: [
      { c: 0.52, r: 11.52 },
      { c: 1.62, r: 11.52 }
    ],
    segIdx: 0,
    segT: 0.45,
    pauseTimer: 0,
    x: 1.02,
    y: 11.52,
    flipX: false,
    moving: true
  }
];

export const WATER_PROPS = [
  { kind: 'rock', idx: 0, c: 10.35, r: 1.35 },
  { kind: 'rock', idx: 1, c: 0.95, r: 5.35 },
  { kind: 'rock', idx: 2, c: 2.85, r: 5.35 },
  { kind: 'rock', idx: 0, c: 9.85, r: 9.75 },
  { kind: 'rock', idx: 1, c: 0.75, r: 16.45 },
  { kind: 'rock', idx: 2, c: 10.25, r: 15.85 },
  { kind: 'duck', c: 1.85, r: 16.85, flip: false },
  { kind: 'duck', c: 10.05, r: 16.75, flip: true },
  { kind: 'duck', c: 1.95, r: 5.35, flip: false }
];
