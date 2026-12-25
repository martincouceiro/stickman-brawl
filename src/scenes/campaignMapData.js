// =========================================================================
// CAMPAIGN MAP STATIC DATA — 4 ACTS (10 cols x 13 rows)
// =========================================================================
import { BUILDING_SPRITES } from '../render/sprites.js';

export const GRID_COLS = 10;
export const GRID_ROWS = 13;

export const CLOUDS = [
  { x: 40,  yNorm: 0.14, idx: 0, scale: 0.24, speed: 7.5, alpha: 0.34 },
  { x: 260, yNorm: 0.56, idx: 1, scale: 0.22, speed: 6.2, alpha: 0.28 },
  { x: 140, yNorm: 0.88, idx: 2, scale: 0.20, speed: 8.4, alpha: 0.26 }
];

export const ACT_LAYOUTS = {
  1: {
    biome: 'pradera',
    bleedLeft: true,
    bleedBottom: true,
    mask: [
      '..........',
      '..111111..',
      '.1111111..',
      '.111111.11',
      '111111..11',
      '1111111...',
      '1111111...',
      '.111111111',
      '.111111111',
      '.1111111..',
      '1111111...',
      '111111....',
      '11........'
    ],
    elevatedMasks: [
      [
        '..........',
        '....11....',
        '...1111...',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........'
      ],
      [
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '.....11...',
        '....111...',
        '..........',
        '..........',
        '..........'
      ]
    ],
    ramps: [
      { c: 2, r: 2, side: 'left' },
      { c: 3, r: 9, side: 'left' }
    ],
    edgeWaypoints: {
      '1-2': [[32.57, 80.15], [42.31, 72.43]],
      '2-3': [[60, 62], [44.35, 60.5], [24.25, 61.01], [23, 55]],
      '2-5': [[60, 62], [66.01, 60.39], [79.2, 60.6]],
      '3-4': [[16.41, 39.51], [15.86, 32.72], [16.25, 29.42], [23.78, 25.41], [31.95, 19.34]],
      '3-6': [[36, 46], [44.66, 40.74], [63.5, 41.87], [76, 38]]
    },
    shadowCorridors: [
      { c: 0.6, r: 11.22, rx: 0.72, ry: 0.38 },
      { c: 0.75, r: 12.26, rx: 0.72, ry: 0.38 },
      { c: 1.14, r: 12.73, rx: 0.72, ry: 0.38 },
      { c: 0.27, r: 12.57, rx: 0.72, ry: 0.38 },
      { c: 0.23, r: 11.5, rx: 0.72, ry: 0.38 },
      { c: 0.79, r: 11.62, rx: 0.72, ry: 0.38 },
      { c: 0.27, r: 10.97, rx: 0.72, ry: 0.38 },
      { c: 1.03, r: 11.82, rx: 0.72, ry: 0.38 },
      { c: 0.73, r: 10.67, rx: 0.72, ry: 0.38 },
      { c: 7.12, r: 1.74, rx: 0.72, ry: 0.38 }
    ],
    buildings: [
      { sprite: BUILDING_SPRITES.blue_house1,    c: 2.55, r: 4.15, bw: 1.08 },
      { sprite: BUILDING_SPRITES.blue_house3,    c: 5.45, r: 4.45, bw: 1.05 },
      { sprite: BUILDING_SPRITES.blue_monastery, c: 4.55, r: 6.18, bw: 1.38 },
      { sprite: BUILDING_SPRITES.blue_house1,    c: 6.08, r: 6.55, bw: 1.02 },
      { sprite: BUILDING_SPRITES.blue_house2,    c: 3.51, r: 6.89, bw: 0.96 }
    ],
    trees: [
      { c: 1.52, r: 2.85, idx: 0, scale: 0.98 },
      { c: 2.15, r: 2.25, idx: 2, scale: 0.9 },
      { c: 2.72, r: 1.62, idx: 1, scale: 0.94 },
      { c: 7.35, r: 1.87, idx: 0, scale: 0.96 },
      { c: 6.48, r: 1.92, idx: 3, scale: 0.86 },
      { c: 0.72, r: 4.65, idx: 0, scale: 1.04 },
      { c: 1.15, r: 5.55, idx: 2, scale: 0.9 },
      { c: 0.65, r: 6.35, idx: 1, scale: 0.96 },
      { c: 9.52, r: 3.42, idx: 3, scale: 0.9 },
      { c: 6.58, r: 8.85, idx: 1, scale: 0.92 },
      { c: 8.8, r: 4.61, idx: 3, scale: 0.86 },
      { c: 8.15, r: 7.35, idx: 2, scale: 0.84 },
      { c: 0.85, r: 10.65, idx: 2, scale: 0.96 },
      { c: 3.85, r: 11.45, idx: 3, scale: 0.88 },
      { c: 4.43, r: 1.63, idx: 2, scale: 0.94 },
      { c: 5.33, r: 1.6, idx: 2, scale: 0.94 },
      { c: 6.65, r: 1.75, idx: 2, scale: 0.94 },
      { c: 6.27, r: 2.38, idx: 2, scale: 0.94 },
      { c: 1.2, r: 11.2, idx: 2, scale: 0.94 },
      { c: 0.49, r: 11.03, idx: 2, scale: 0.94 },
      { c: 0.32, r: 12.41, idx: 2, scale: 0.94 },
      { c: 1.09, r: 12.72, idx: 2, scale: 0.94 },
      { c: 1, r: 11.69, idx: 3, scale: 0.94 },
      { c: 0.53, r: 11.57, idx: 3, scale: 0.94 },
      { c: 0.78, r: 12.31, idx: 3, scale: 0.94 },
      { c: 0.26, r: 10.67, idx: 3, scale: 0.94 },
      { c: 0.18, r: 11.34, idx: 3, scale: 0.94 },
      { c: 1.37, r: 10.52, idx: 2, scale: 0.94 },
      { c: 0.2, r: 11.93, idx: 2, scale: 0.94 },
      { c: 1.09, r: 12.09, idx: 2, scale: 0.94 },
      { c: 0.49, r: 13.08, idx: 2, scale: 0.94 },
      { c: 1.56, r: 13.06, idx: 2, scale: 0.94 },
      { c: 0.21, r: 5.05, idx: 2, scale: 0.94 },
      { c: 0.24, r: 5.92, idx: 0, scale: 0.94 },
      { c: 7.07, r: 2.23, idx: 2, scale: 0.94 },
      { c: 7.01, r: 1.64, idx: 1, scale: 0.94 }
    ],
    bushes: [
      { c: 7.5, r: 2.37, type: 'bush3' },
      { c: 6.48, r: 2.54, type: 'bush1' },
      { c: 1.55, r: 4.45, type: 'bush1' },
      { c: 3.45, r: 4.35, type: 'bush4' },
      { c: 3.1, r: 6.45, type: 'bush3' },
      { c: 5.42, r: 7.28, type: 'bush1' },
      { c: 6.38, r: 7.42, type: 'bush4' },
      { c: 8.45, r: 8.55, type: 'bush4' },
      { c: 4.65, r: 9.25, type: 'bush2' },
      { c: 1.55, r: 11.65, type: 'bush3' },
      { c: 6.55, r: 2.35, type: 'bush2' },
      { c: 3.35, r: 1.45, type: 'bush1' },
      { c: 9.52, r: 4.04, type: 'bush1' },
      { c: 8.45, r: 3.87, type: 'bush1' },
      { c: 9.51, r: 4.4, type: 'bush1' },
      { c: 4.91, r: 1.63, type: 'bush1' },
      { c: 6.07, r: 2.61, type: 'bush1' },
      { c: 6.21, r: 2.27, type: 'bush1' },
      { c: 0.71, r: 11.05, type: 'bush1' },
      { c: 0.81, r: 11.32, type: 'bush1' },
      { c: 0.65, r: 11.94, type: 'bush1' },
      { c: 0.86, r: 12.63, type: 'bush1' },
      { c: 0.2, r: 12.69, type: 'bush1' },
      { c: 1.7, r: 12.4, type: 'bush1' },
      { c: 8.33, r: 7.68, type: 'bush1' },
      { c: 7.9, r: 8.31, type: 'bush1' }
    ],
    rocks: [
      { c: 6.45, r: 5.85, idx: 0 },
      { c: 1.45, r: 12.15, idx: 1 },
      { c: 5.6, r: 10.99, idx: 2 },
      { c: 2.03, r: 2.59, idx: 0 },
      { c: 7.7, r: 6.47, idx: 0 },
      { c: 1.86, r: 6.74, idx: 0 },
      { c: 8.42, r: 3.34, idx: 0 },
      { c: 8.33, r: 8.2, idx: 0 },
      { c: 9.65, r: 7.57, idx: 0 },
      { c: 9.65, r: 8.25, idx: 0 },
      { c: 7.83, r: 8.61, idx: 0 },
      { c: 7.56, r: 9.08, idx: 0 },
      { c: 7.34, r: 7.45, idx: 0 },
      { c: 7.35, r: 8.04, idx: 0 }
    ],
    resources: [
      { kind: 'stump', idx: 0, c: 4.25, r: 11.2 },
      { kind: 'wood',  c: 4.78, r: 11.3 },
      { kind: 'wood',  c: 5.55, r: 7.05 },
      { kind: 'sheep', grass: true,  c: 3.55, r: 7.95, flip: false },
      { kind: 'sheep', grass: false, c: 4.25, r: 8.25, flip: true },
      { kind: 'sheep', grass: true,  c: 4.95, r: 7.72, flip: false },
      { kind: 'gold',  idx: 0, c: 4.37, r: 4.07 },
      { kind: 'stump', idx: 0, c: 0.75, r: 5.07 },
      { kind: 'stump', idx: 0, c: 0.48, r: 5.55 },
      { kind: 'stump', idx: 0, c: 1.01, r: 5.86 },
      { kind: 'stump', idx: 0, c: 0.43, r: 5.26 },
      { kind: 'stump', idx: 0, c: 0.18, r: 5.51 },
      { kind: 'stump', idx: 0, c: 0.23, r: 6.21 },
      { kind: 'wood',  c: 4.97, r: 11.44 }
    ],
    workers: [
      { action: 'axe',      c: 4.48, r: 11.22, flip: false },
      { action: 'hammer',   c: 5.52, r: 6.72,  flip: false },
      { action: 'meatIdle', c: 4.35, r: 7.55,  flip: true },
      {
        action: 'pickaxe', c: 3.96, r: 4.15, flip: false,
        speech: { keys: ['map_say_miner_1', 'map_say_miner_2'], period: 11.2, showDur: 3.4, phase: 3.2 }
      }
    ],
    guards: [
      { type: 'espadachin', team: 'blue', c: 4.15, r: 4.95, flip: false },
      {
        type: 'curandero', team: 'blue', c: 4.82, r: 6.78, flip: false,
        speech: { keys: ['map_say_monk_1', 'map_say_monk_2'], period: 10.5, showDur: 3.5, phase: 0.6 }
      }
    ],
    patrols: [
      {
        kind: 'pawnMeat',
        speed: 0.42,
        pauseDur: 1.6,
        waypoints: [
          { c: 3.95, r: 7.35 },
          { c: 5.15, r: 7.30 },
          { c: 5.15, r: 6.95 },
          { c: 3.95, r: 7.05 }
        ]
      },
      {
        kind: 'unit',
        type: 'espadachin',
        team: 'blue',
        speed: 0.48,
        pauseDur: 1.9,
        speech: { keys: ['map_say_guard1_1', 'map_say_guard1_2'], period: 11.5, showDur: 3.4, phase: 5.5 },
        waypoints: [
          { c: 3.55, r: 5.25 },
          { c: 5.05, r: 5.35 }
        ]
      },
      {
        kind: 'unit',
        type: 'arquero',
        team: 'blue',
        speed: 0.36,
        pauseDur: 2.3,
        waypoints: [
          { c: 2.85, r: 9.75 },
          { c: 3.75, r: 9.25 }
        ]
      }
    ],
    waterProps: [
      { kind: 'duck', c: 0.65, r: 1.55, flip: false },
      { kind: 'rock', idx: 0, c: 8.45, r: 1.65 },
      { kind: 'rock', idx: 0, c: 7.34, r: 5.27 },
      { kind: 'rock', idx: 1, c: 9.14, r: 6.26 },
      { kind: 'rock', idx: 2, c: 7.64, r: 4.63 },
      { kind: 'rock', idx: 0, c: 7.35, r: 11.35 },
      { kind: 'rock', idx: 1, c: 8.95, r: 10.55 },
      { kind: 'rock', idx: 2, c: 8.65, r: 12.05 },
      { kind: 'rock', idx: 0, c: 6.63, r: 12.67, scale: 0.85 },
      { kind: 'rock', idx: 0, c: 8.47, r: 5.67, scale: 0.85 },
      { kind: 'rock', idx: 0, c: 7.15, r: 4.9, scale: 0.85 },
      { kind: 'rock', idx: 0, c: 7.92, r: 5.03, scale: 0.85 },
      { kind: 'rock', idx: 0, c: 7.59, r: 5.04, scale: 0.85 }
    ]
  },

  2: {
    biome: 'puentes',
    bleedLeft: true,
    bleedRight: true,
    bleedBottom: true,
    mask: [
      '..........',
      '.111.11111',
      '.111.11111',
      '..........',
      '11..1111..',
      '11.11111..',
      '...1111.11',
      '........11',
      '....111111',
      '111.111111',
      '111.111111',
      '111....111',
      '11......11'
    ],
    elevatedMasks: [
      [
        '..........',
        '.111......',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........'
      ]
    ],
    ramps: [],
    bridges: [
      { orientation: 'h', c1: 2.75, c2: 4.25, r: 9.85, thickness: 0.72 },
      { orientation: 'v', c: 5.55, r1: 6.75, r2: 8.25, thickness: 0.74 },
      { orientation: 'h', c1: 1.75, c2: 3.25, r: 5.25, thickness: 0.68 },
      { orientation: 'v', c: 5.55, r1: 2.65, r2: 4.25, thickness: 0.76 }
    ],
    edgeWaypoints: {
      '7-8':  [[25, 76], [34.77, 75.6], [52.35, 75.93]],
      '8-9':  [[55.49, 68.63], [55, 58], [55.49, 49.02]],
      '8-11': [[81.4, 75.49], [88.46, 68.85], [89, 61]],
      '9-10': [[55, 32], [54.24, 17.65], [64, 17]],
      '9-12': [[41.84, 40.74], [25.04, 41.39]]
    },
    shadowCorridors: [
      { c: 0.97, r: 4.9, rx: 0.72, ry: 0.38 }
    ],
    buildings: [
      { sprite: BUILDING_SPRITES.blue_house1,  c: 7.75, r: 8.65, bw: 1.02 },
      { sprite: BUILDING_SPRITES.blue_archery, c: 9.18, r: 11.65, bw: 1.18 },
      { sprite: BUILDING_SPRITES.blue_house2,  c: 6.57, r: 4.67, bw: 0.98 },
      { sprite: BUILDING_SPRITES.blue_house3,  c: 3.92, r: 6.22, bw: 0.94 },
      { sprite: BUILDING_SPRITES.blue_house1,  c: 0.95, r: 9.45, bw: 0.98 }
    ],
    trees: [
      { c: 1.55, r: 1.48, idx: 0, scale: 0.9 },
      { c: 3.45, r: 1.52, idx: 1, scale: 0.86 },
      { c: 6, r: 1.41, idx: 2, scale: 0.88 },
      { c: 9.25, r: 1.65, idx: 0, scale: 0.96 },
      { c: 9.58, r: 2.37, idx: 1, scale: 0.88 },
      { c: 7.35, r: 4.45, idx: 1, scale: 0.92 },
      { c: 6.58, r: 6.18, idx: 0, scale: 0.9 },
      { c: 0.32, r: 4.28, idx: 0, scale: 0.98 },
      { c: 0.88, r: 4.18, idx: 1, scale: 0.92 },
      { c: 1.48, r: 4.26, idx: 0, scale: 0.96 },
      { c: 0.28, r: 4.92, idx: 1, scale: 0.94 },
      { c: 1.62, r: 4.78, idx: 0, scale: 0.86 },
      { c: 0.34, r: 5.42, idx: 0, scale: 0.96 },
      { c: 0.88, r: 5.54, idx: 1, scale: 0.94 },
      { c: 1.44, r: 5.52, idx: 0, scale: 0.9 },
      { c: 8.45, r: 6.15, idx: 2, scale: 0.84 },
      { c: 4.65, r: 8.52, idx: 1, scale: 0.88 },
      { c: 9.62, r: 8.08, idx: 1, scale: 0.96 },
      { c: 4.72, r: 10.72, idx: 3, scale: 0.88 },
      { c: 7.82, r: 11.35, idx: 0, scale: 0.9 },
      { c: 1.88, r: 9.28, idx: 1, scale: 0.88 },
      { c: 0.42, r: 10.28, idx: 3, scale: 0.9 },
      { c: 0.72, r: 11.38, idx: 0, scale: 0.98 },
      { c: 2.35, r: 11.25, idx: 2, scale: 0.88 },
      { c: 1.55, r: 11.82, idx: 1, scale: 0.92 },
      { c: 0.58, r: 12.28, idx: 2, scale: 0.94 },
      { c: 9.19, r: 2.15, idx: 3, scale: 0.94 },
      { c: 7.5, r: 5.35, idx: 3, scale: 0.94 },
      { c: 9.51, r: 8.97, idx: 3, scale: 0.94 },
      { c: 8.39, r: 8.28, idx: 3, scale: 0.94 },
      { c: 9.62, r: 10.06, idx: 3, scale: 0.94 },
      { c: 1.26, r: 12.71, idx: 3, scale: 0.94 },
      { c: 0.26, r: 10.96, idx: 2, scale: 0.94 },
      { c: 0.31, r: 12.98, idx: 2, scale: 0.94 },
      { c: 9.32, r: 8.69, idx: 2, scale: 0.94 },
      { c: 9.69, r: 7.01, idx: 2, scale: 0.94 }
    ],
    bushes: [
      { c: 1.91, r: 1.74, type: 'bush3' },
      { c: 3.24, r: 1.78, type: 'bush1' },
      { c: 6.25, r: 2.45, type: 'bush4' },
      { c: 8.86, r: 2.31, type: 'bush2' },
      { c: 6.85, r: 5.55, type: 'bush1' },
      { c: 4.55, r: 6.45, type: 'bush3' },
      { c: 7.25, r: 9.25, type: 'bush2' },
      { c: 5.75, r: 10.55, type: 'bush4' },
      { c: 8.35, r: 11.65, type: 'bush1' },
      { c: 2.08, r: 9.62, type: 'bush1' },
      { c: 1.45, r: 11.75, type: 'bush3' },
      { c: 8.91, r: 1.98, type: 'bush1' },
      { c: 5.75, r: 1.57, type: 'bush1' },
      { c: 9.11, r: 2.66, type: 'bush1' },
      { c: 6.16, r: 1.66, type: 'bush1' },
      { c: 5.83, r: 1.74, type: 'bush1' },
      { c: 8.59, r: 1.57, type: 'bush1' }
    ],
    rocks: [
      { c: 2.15, r: 1.55, idx: 3 },
      { c: 2.85, r: 1.65, idx: 1 },
      { c: 8.65, r: 2.55, idx: 0 },
      { c: 3.85, r: 4.55, idx: 2 },
      { c: 7.45, r: 10.45, idx: 1 },
      { c: 2.45, r: 10.75, idx: 3 }
    ],
    resources: [
      { kind: 'wood',  c: 5.55, r: 10.15 },
      { kind: 'stump', idx: 1, c: 5.05, r: 10.25 },
      { kind: 'sheep', grass: true,  c: 5.45, r: 9.25, flip: false },
      { kind: 'sheep', grass: false, c: 6.15, r: 9.55, flip: true }
    ],
    workers: [
      { action: 'hammer', c: 7.45, r: 9.25, flip: true },
      { action: 'axe',    c: 5.25, r: 10.28, flip: false }
    ],
    guards: [
      { type: 'lancero', team: 'blue', c: 4.45, r: 5.05, flip: false },
      { type: 'arquero', team: 'blue', c: 8.38, r: 11.85, flip: true },
      {
        type: 'espadachin', team: 'red', c: 1.78, r: 5.28, flip: false,
        speech: { keys: ['map_say_ambush_1', 'map_say_ambush_2'], period: 9.5, showDur: 3.6, phase: 0.4 }
      }
    ],
    patrols: [
      {
        kind: 'unit',
        type: 'lancero',
        team: 'blue',
        speed: 0.42,
        pauseDur: 1.5,
        speech: { keys: ['map_say_bridge_1', 'map_say_bridge_2'], period: 11.0, showDur: 3.4, phase: 5.2 },
        waypoints: [
          { c: 5.55, r: 8.65 },
          { c: 5.55, r: 6.35 }
        ]
      },
      {
        kind: 'pawnMeat',
        speed: 0.38,
        pauseDur: 1.6,
        waypoints: [
          { c: 4.85, r: 9.15 },
          { c: 6.45, r: 8.95 }
        ]
      }
    ],
    waterProps: [
      { kind: 'duck', c: 7.25, r: 7.35, flip: true },
      { kind: 'rock', idx: 0, c: 0.65, r: 2.75, scale: 0.85 },
      { kind: 'rock', idx: 1, c: 4.48, r: 1.35, scale: 1.12 },
      { kind: 'rock', idx: 2, c: 4.32, r: 2.08, scale: 0.64 },
      { kind: 'rock', idx: 0, c: 4.72, r: 2.58, scale: 0.92 },
      { kind: 'rock', idx: 3, c: 4.22, r: 2.95, scale: 0.54 },
      { kind: 'rock', idx: 1, c: 2.25, r: 7.25, scale: 0.90 },
      { kind: 'rock', idx: 2, c: 1.15, r: 7.85, scale: 0.72 },
      { kind: 'rock', idx: 0, c: 4.65, r: 11.75, scale: 0.88 },
      { kind: 'rock', idx: 1, c: 6.35, r: 12.15, scale: 0.74 }
    ]
  },

  3: {
    biome: 'bosque',
    cliffHeightScale: 0.72,
    bleedLeft: true,
    bleedRight: true,
    bleedBottom: true,
    mask: [
      '..........',
      '111111....',
      '111111..11',
      '1111111.11',
      '11...11.11',
      '11..1111..',
      '11111111..',
      '.11111111.',
      '.111111111',
      '.111111111',
      '.111111111',
      '...1111111',
      '.......111'
    ],
    elevatedMasks: [
      [
        '..........',
        '.11111....',
        '.1111.....',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........'
      ],
      [
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '.1111.....',
        '.111......',
        '..........',
        '..........',
        '..........'
      ]
    ],
    ramps: [
      { c: 5, r: 2, side: 'right' },
      { c: 4, r: 9, side: 'right' }
    ],
    bridges: [
      { orientation: 'h', c1: 6.75, c2: 8.25, r: 3.45, thickness: 0.66 }
    ],
    shadowCorridors: [
      { c: 3.48, r: 7.21, rx: 0.65, ry: 0.34 },
      { c: 4.83, r: 6.05, rx: 0.68, ry: 0.36 },
      { c: 3.98, r: 6.74, rx: 0.68, ry: 0.36 },
      { c: 5.61, r: 5.52, rx: 0.62, ry: 0.32 },
      { c: 1.05, r: 4.75, rx: 0.85, ry: 0.62 }
    ],
    edgeWaypoints: {
      '13-14': [[74.8, 80.39], [48.59, 79.74], [35, 71]],
      '14-15': [[23.94, 61.33], [40.42, 51.74], [57.85, 41.61]],
      '14-17': [[26.45, 57.3], [11.07, 47.39]],
      '15-16': [[61.62, 28.76], [61.15, 26.25], [55.65, 23.64], [44, 17]],
      '15-18': [[61.3, 26.8], [77, 27]]
    },
    buildings: [
      { sprite: BUILDING_SPRITES.blue_house3, c: 6.44, r: 9.67, bw: 0.98 },
      { sprite: BUILDING_SPRITES.blue_house2, c: 6.54, r: 11.09, bw: 0.96 }
    ],
    trees: [
      { c: 0.42, r: 1.55, idx: 0, scale: 1.02 },
      { c: 0.45, r: 2.85, idx: 1, scale: 0.96 },
      { c: 5.45, r: 1.48, idx: 0, scale: 0.9 },
      { c: 0.45, r: 3.95, idx: 0, scale: 0.98 },
      { c: 1.72, r: 4.25, idx: 1, scale: 0.88 },
      { c: 0.42, r: 5.35, idx: 0, scale: 0.96 },
      { c: 1.53, r: 5.5, idx: 1, scale: 0.92 },
      { c: 4.15, r: 6.21, idx: 0, scale: 0.9 },
      { c: 4.53, r: 5.9, idx: 1, scale: 0.92 },
      { c: 4.89, r: 5.63, idx: 0, scale: 0.94 },
      { c: 5.31, r: 5.33, idx: 1, scale: 0.9 },
      { c: 3.88, r: 8.52, idx: 0, scale: 0.92 },
      { c: 7.54, r: 6.57, idx: 1, scale: 0.94 },
      { c: 4.22, r: 7.17, idx: 0, scale: 0.94 },
      { c: 6.02, r: 5.82, idx: 1, scale: 0.9 },
      { c: 2.16, r: 6.35, idx: 0, scale: 0.96 },
      { c: 3.18, r: 6.88, idx: 1, scale: 0.9 },
      { c: 9.41, r: 2.4, idx: 0, scale: 0.94 },
      { c: 8.52, r: 4.48, idx: 1, scale: 0.86 },
      { c: 1.35, r: 8.45, idx: 0, scale: 0.94 },
      { c: 1.38, r: 9.35, idx: 1, scale: 0.9 },
      { c: 9.38, r: 11.14, idx: 1, scale: 0.94 },
      { c: 9, r: 12.26, idx: 0, scale: 0.92 },
      { c: 3.45, r: 6.68, idx: 0, scale: 0.94 },
      { c: 5.71, r: 6.14, idx: 0, scale: 0.94 },
      { c: 3.76, r: 6.42, idx: 1, scale: 0.94 },
      { c: 5, r: 6.67, idx: 0, scale: 0.94 },
      { c: 4.64, r: 6.86, idx: 1, scale: 0.94 },
      { c: 3.85, r: 7.36, idx: 1, scale: 0.94 },
      { c: 8.5, r: 7.37, idx: 0, scale: 0.94 },
      { c: 5.33, r: 6.34, idx: 1, scale: 0.94 },
      { c: 6.37, r: 7.33, idx: 0, scale: 0.94 },
      { c: 7.01, r: 7.71, idx: 0, scale: 0.94 },
      { c: 0.31, r: 4.68, idx: 0, scale: 0.94 },
      { c: 1.72, r: 5.01, idx: 0, scale: 0.94 },
      { c: 1.14, r: 3.95, idx: 0, scale: 0.94 },
      { c: 7.37, r: 9.67, idx: 1, scale: 0.94 }
    ],
    bushes: [
      { c: 4.75, r: 3.75, type: 'bush1' },
      { c: 2.54, r: 6.7, type: 'bush3' },
      { c: 5.85, r: 5.25, type: 'bush2' },
      { c: 7.85, r: 7.25, type: 'bush4' },
      { c: 6.25, r: 8.75, type: 'bush1' },
      { c: 4.55, r: 11.35, type: 'bush3' },
      { c: 9.15, r: 11.75, type: 'bush2' },
      { c: 9.49, r: 3.81, type: 'bush1' },
      { c: 8.94, r: 3.78, type: 'bush1' },
      { c: 2.05, r: 8.57, type: 'bush1' }
    ],
    rocks: [
      { c: 5.25, r: 3.65, idx: 2 },
      { c: 6.93, r: 6.13, idx: 1 },
      { c: 4.55, r: 10.45, idx: 0 },
      { c: 9.68, r: 4.38, idx: 3 },
      { c: 6.41, r: 6.09, idx: 0 },
      { c: 3.51, r: 11.58, idx: 0 },
      { c: 6.76, r: 6.39, idx: 0 },
      { c: 7.54, r: 5.75, idx: 0 },
      { c: 7.14, r: 5.89, idx: 0 },
      { c: 6.68, r: 5.89, idx: 0 }
    ],
    resources: [
      { kind: 'stump', idx: 0, c: 6.87, r: 8.34 },
      { kind: 'wood',  c: 7.95, r: 9.95 },
      { kind: 'stump', idx: 1, c: 6.48, r: 7.01 },
      { kind: 'stump', idx: 2, c: 6,    r: 7.34 },
      { kind: 'stump', idx: 0, c: 6.46, r: 7.53 },
      { kind: 'stump', idx: 3, c: 7.09, r: 7.26 },
      { kind: 'stump', idx: 1, c: 5.97, r: 7.93 },
      { kind: 'stump', idx: 2, c: 7.04, r: 7.99 },
      { kind: 'stump', idx: 0, c: 6.46, r: 8.17 },
      { kind: 'stump', idx: 3, c: 5.68, r: 7.76 },
      { kind: 'stump', idx: 1, c: 7.54, r: 7.72 },
      { kind: 'stump', idx: 2, c: 5.64, r: 8.37 },
      { kind: 'stump', idx: 0, c: 5.55, r: 7.55 },
      { kind: 'stump', idx: 3, c: 5.75, r: 7.22 },
      { kind: 'stump', idx: 1, c: 5.97, r: 6.88 }
    ],
    workers: [
      {
        action: 'axe', c: 7.67, r: 9.91, flip: true,
        speech: { keys: ['map_say_lumber_1', 'map_say_lumber_2'], period: 11.0, showDur: 3.4, phase: 5.2 }
      },
      { action: 'axe', c: 6.32, r: 7.93, flip: false }
    ],
    guards: [
      {
        type: 'arquero', team: 'red', c: 8.52, r: 3.57, flip: true,
        speech: { keys: ['map_say_sniper_1', 'map_say_sniper_2'], period: 10.0, showDur: 3.5, phase: 0.5 }
      },
      { type: 'espadachin', team: 'blue', c: 2.83, r: 7.39, flip: false },
      { type: 'curandero',  team: 'blue', c: 7.94, r: 9.3,  flip: false },
      { type: 'lancero',    team: 'blue', c: 7.04, r: 5.66, flip: false }
    ],
    patrols: [
      {
        kind: 'unit',
        type: 'arquero',
        team: 'blue',
        speed: 0.40,
        pauseDur: 1.8,
        waypoints: [
          { c: 4.65, r: 7.55 },
          { c: 5.85, r: 7.55 }
        ]
      }
    ],
    waterProps: [
      { kind: 'rock', idx: 0, c: 6.95, r: 1.55, scale: 0.95 },
      { kind: 'rock', idx: 1, c: 7.55, r: 2.25, scale: 0.65 },
      { kind: 'rock', idx: 2, c: 3.15, r: 4.75, scale: 0.72 },
      { kind: 'rock', idx: 2, c: 9.44, r: 6.57, scale: 0.88 },
      { kind: 'rock', idx: 0, c: 0.75, r: 11.45, scale: 0.92 },
      { kind: 'rock', idx: 1, c: 2.15, r: 12.05, scale: 0.68 },
      { kind: 'duck', c: 1.35, r: 11.85, flip: false }
    ]
  },

  4: {
    biome: 'ruinas',
    cliffHeightScale: 0.78,
    bleedLeft: true,
    bleedRight: true,
    bleedBottom: true,
    mask: [
      '..........',
      '..111111..',
      '..111111..',
      '11.111111.',
      '11..11111.',
      '11..11111.',
      '....11111.',
      '.111111111',
      '.111111111',
      '111111111.',
      '11111111..',
      '1111111...',
      '..1111....'
    ],
    elevatedMasks: [
      [
        '..........',
        '...1111...',
        '...1111...',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........'
      ],
      [
        '..........',
        '..........',
        '..........',
        '..........',
        '......111.',
        '......111.',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........'
      ],
      [
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........',
        '.11.......',
        '..........',
        '..........',
        '..........',
        '..........',
        '..........'
      ]
    ],
    ramps: [
      { c: 7, r: 2, side: 'right' },
      { c: 5, r: 5, side: 'left' }
    ],
    bridges: [
      { orientation: 'h', c1: 1.75, c2: 4.25, r: 4.55, thickness: 0.70 }
    ],
    shadowCorridors: [],
    edgeWaypoints: {
      '19-20': [[46, 76], [40, 70]],
      '20-21': [[44.51, 54.14], [51.88, 49.13], [62, 42]],
      '20-23': [[55.18, 64.05], [73.23, 64.38]],
      '21-22': [[87.21, 30.72], [72.45, 21.68], [62, 18]],
      '21-24': [[59.89, 41.83], [48.27, 52.94], [46.55, 43.46], [46.55, 34.64], [31.61, 34.76], [16.67, 34.88]]
    },
    buildings: [
      { sprite: BUILDING_SPRITES.black_barracks, c: 3.71, r: 1.49, bw: 1.04 },
      { sprite: BUILDING_SPRITES.black_archery,  c: 6.35, r: 1.49, bw: 1, flip: true },
      { sprite: BUILDING_SPRITES.black_house1,   c: 6.65, r: 4.55, bw: 0.9 },
      { sprite: BUILDING_SPRITES.black_house2,   c: 6.95, r: 7.45, bw: 0.94 },
      { sprite: BUILDING_SPRITES.black_house3,   c: 5.55, r: 9.05, bw: 0.9, flip: true },
      { sprite: BUILDING_SPRITES.blue_barracks,  c: 2.55, r: 11.05, bw: 1.12 },
      { sprite: BUILDING_SPRITES.blue_house1,    c: 0.88, r: 11.12, bw: 0.94 }
    ],
    trees: [
      { c: 2.35, r: 1.65, idx: 0, scale: 0.94 },
      { c: 2.45, r: 2.55, idx: 1, scale: 0.86 },
      { c: 7.48, r: 1.44, idx: 0, scale: 0.9 },
      { c: 0.45, r: 3.45, idx: 0, scale: 0.9 },
      { c: 1.35, r: 7.35, idx: 0, scale: 0.9 },
      { c: 8.65, r: 4.55, idx: 0, scale: 0.92 },
      { c: 9.35, r: 7.35, idx: 1, scale: 0.9 },
      { c: 8.55, r: 8.99, idx: 0, scale: 0.86 },
      { c: 6.25, r: 11.45, idx: 0, scale: 0.9 },
      { c: 3.45, r: 11.95, idx: 1, scale: 0.86 },
      { c: 7.5,  r: 2.19, idx: 0, scale: 0.94 }
    ],
    bushes: [
      { c: 2.77, r: 2.17, type: 'bush3' },
      { c: 7.15, r: 2.75, type: 'bush2' },
      { c: 4.47, r: 4.16, type: 'bush1' },
      { c: 5.88, r: 6.92, type: 'bush4' },
      { c: 2.45, r: 7.45, type: 'bush2' },
      { c: 7.55, r: 9.25, type: 'bush3' },
      { c: 3.85, r: 10.65, type: 'bush1' }
    ],
    rocks: [
      { c: 3.65, r: 3.45, idx: 3 },
      { c: 4.25, r: 3.65, idx: 0 },
      { c: 6.85, r: 3.55, idx: 1 },
      { c: 1.55, r: 5.55, idx: 2 },
      { c: 2.15, r: 7.65, idx: 3 },
      { c: 6.22, r: 5.54, idx: 0 },
      { c: 7.85, r: 7.45, idx: 3 },
      { c: 3.45, r: 9.25, idx: 1 },
      { c: 6.45, r: 9.55, idx: 2 },
      { c: 5.95, r: 10.25, idx: 0 }
    ],
    resources: [
      { kind: 'stump', idx: 0, c: 4.55, r: 8.55 },
      { kind: 'stump', idx: 1, c: 3.75, r: 9.05 },
      { kind: 'stump', idx: 0, c: 6.15, r: 7.55 },
      { kind: 'wood',  c: 2.8,  r: 9.98 },
      { kind: 'wood',  c: 4.95, r: 8.75 },
      { kind: 'gold',  idx: 0, c: 8.33, r: 6.81 },
      { kind: 'stump', idx: 0, c: 8.56, r: 5.14 },
      { kind: 'stump', idx: 1, c: 8.3,  r: 5.54 },
      { kind: 'stump', idx: 1, c: 0.97, r: 5.48 },
      { kind: 'stump', idx: 0, c: 0.35, r: 4.66 },
      { kind: 'stump', idx: 0, c: 1.41, r: 3.44 },
      { kind: 'stump', idx: 1, c: 0.34, r: 4.19 },
      { kind: 'wood',  c: 0.46, r: 5.37 },
      { kind: 'wood',  c: 7.67, r: 7.87 },
      { kind: 'wood',  c: 6.32, r: 7.26 },
      { kind: 'wood',  c: 6.22, r: 10.76 },
      { kind: 'stump', idx: 1, c: 3.84, r: 12.33 },
      { kind: 'stump', idx: 0, c: 3.02, r: 12.08 },
      { kind: 'stump', idx: 0, c: 3.02, r: 11.64 },
      { kind: 'stump', idx: 1, c: 5.86, r: 11.61 },
      { kind: 'stump', idx: 1, c: 7.34, r: 10.32 },
      { kind: 'stump', idx: 0, c: 0.56, r: 3.94 }
    ],
    workers: [
      { action: 'hammer', c: 3.16, r: 9.81,  flip: true },
      { action: 'axe',    c: 3.16, r: 12.16, flip: false }
    ],
    guards: [
      { type: 'lancero', team: 'blue', c: 1.69, r: 11.51, flip: false },
      { type: 'lancero', team: 'red',  c: 8.32, r: 8.48,  flip: false }
    ],
    patrols: [
      {
        kind: 'unit',
        type: 'escudero',
        team: 'black',
        fg: true,
        speed: 0.36,
        pauseDur: 1.9,
        speech: { keys: ['map_say_citadel_1', 'map_say_citadel_2'], period: 11.5, showDur: 3.6, phase: 5.2 },
        waypoints: [
          { c: 3.30, r: 2.42 },
          { c: 4.18, r: 2.42 }
        ]
      },
      {
        kind: 'unit',
        type: 'espadachin',
        team: 'red',
        speed: 0.40,
        pauseDur: 1.7,
        waypoints: [
          { c: 4.45, r: 4.55 },
          { c: 1.65, r: 4.55 }
        ]
      }
    ],
    waterProps: [
      { kind: 'rock', idx: 1, c: 0.75, r: 1.65, scale: 0.96 },
      { kind: 'rock', idx: 2, c: 1.45, r: 2.35, scale: 0.68 },
      { kind: 'rock', idx: 0, c: 8.85, r: 1.85, scale: 0.94 },
      { kind: 'rock', idx: 1, c: 9.25, r: 3.35, scale: 0.72 },
      { kind: 'rock', idx: 2, c: 2.85, r: 5.85, scale: 0.84 },
      { kind: 'rock', idx: 0, c: 0.55, r: 6.75, scale: 0.86 },
      { kind: 'rock', idx: 1, c: 8.45, r: 11.15, scale: 0.92 },
      { kind: 'rock', idx: 2, c: 7.35, r: 12.05, scale: 0.7 },
      { kind: 'duck', c: 3.57, r: 6.66, flip: true }
    ]
  }
};
