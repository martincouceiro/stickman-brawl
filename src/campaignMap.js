import { CAMPAIGN_BUILDINGS, getStagesByAct, isStageUnlocked } from './defense.js';
import { getLang, tRegion, t } from './i18n.js';
import {
  BUILDING_SPRITES,
  TERRAIN_SPRITES,
  PAWN_WORK_SPRITES,
  FX_SPRITES,
  getSprite,
  getSpriteLoadVersion,
  getUnitSheetSpec,
  drawSpriteFrame
} from './sprites.js';

const GRID_COLS = 10;
const GRID_ROWS = 13;
const SRC_TILE = 64;

const campaignStaticCache = { canvas: null, key: '' };
let campWaterPattern = null;
let campWaterPatternCtx = null;
let lastBackdropTimeSec = null;

// Animaciones activas de subida de nivel en el mapa de campaña
const activeLevelUpFx = [];

// Easter eggs interactivos estilo Kingdom Rush (ovejas explosivas + patitos)
const activeExplosions = [];
const tempBubbles = [];
let tempBubbleSeq = 1;

export function triggerCampaignLevelUpFx(xPct, yPct, newLevel) {
  const particles = [];
  for (let i = 0; i < 18; i++) {
    const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
    const spd = 28 + Math.random() * 55;
    particles.push({
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 35,
      size: 2.8 + Math.random() * 2.5,
      color: i % 2 === 0 ? '#fde047' : '#38bdf8'
    });
  }
  activeLevelUpFx.push({
    xPct, yPct, newLevel,
    startTime: performance.now() / 1000,
    duration: 1.5,
    particles
  });
}

// Nubes suaves con sombra proporcionada
const CLOUDS = [
  { x: 40,  yNorm: 0.14, idx: 0, scale: 0.24, speed: 7.5, alpha: 0.34 },
  { x: 260, yNorm: 0.56, idx: 1, scale: 0.22, speed: 6.2, alpha: 0.28 },
  { x: 140, yNorm: 0.88, idx: 2, scale: 0.20, speed: 8.4, alpha: 0.26 }
];
const cloudShadowCache = new Map();
function getCloudShadowSprite(src, img) {
  if (cloudShadowCache.has(src)) return cloudShadowCache.get(src);
  const off = document.createElement('canvas');
  off.width = img.naturalWidth || 576;
  off.height = img.naturalHeight || 256;
  const octx = off.getContext('2d');
  octx.drawImage(img, 0, 0);
  octx.globalCompositeOperation = 'source-in';
  octx.fillStyle = '#0c1f24';
  octx.fillRect(0, 0, off.width, off.height);
  cloudShadowCache.set(src, off);
  return off;
}

// =========================================================================
// 4 ACTOS — ARCHIPIÉLAGOS ARTESANALES TINY SWORDS (10 cols x 13 filas)
// =========================================================================
const ACT_LAYOUTS = {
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
          { c: 3.65, r: 2.74 },
          { c: 6.35, r: 2.74 }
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

// Inicializar estado de patrullas vivas por cada Acto
for (const act of Object.values(ACT_LAYOUTS)) {
  act._patrolStates = (act.patrols || []).map((p) => ({
    ...p,
    segIdx: 0,
    segT: 0,
    pauseTimer: Math.random() * 1.2,
    moving: false,
    x: p.waypoints[0].c,
    y: p.waypoints[0].r,
    flipX: false
  }));
}

function isActLand(layout, c, r) {
  if (r < 0) return false;
  if (r >= GRID_ROWS) {
    if (!layout.bleedBottom) return false;
    return layout.mask[GRID_ROWS - 1][Math.max(0, Math.min(GRID_COLS - 1, c))] === '1';
  }
  if (c < 0) return Boolean(layout.bleedLeft) && layout.mask[r][0] === '1';
  if (c >= GRID_COLS) return Boolean(layout.bleedRight) && layout.mask[r][GRID_COLS - 1] === '1';
  return layout.mask[r][c] === '1';
}

function isElevatedSet(mask, c, r) {
  if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return false;
  return mask[r][c] === '1';
}

const ACT_COAST_TILES = {};
for (const [actKey, layout] of Object.entries(ACT_LAYOUTS)) {
  const isL = (c, r) => isActLand(layout, c, r);
  const coast = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (layout.mask[r][c] !== '1') continue;
      if (
        !isL(c - 1, r) || !isL(c + 1, r) || !isL(c, r - 1) || !isL(c, r + 1) ||
        !isL(c - 1, r - 1) || !isL(c + 1, r - 1) || !isL(c - 1, r + 1) || !isL(c + 1, r + 1)
      ) {
        coast.push({ c, r });
      }
    }
  }
  ACT_COAST_TILES[actKey] = coast;
}

function drawTile(ctx, sheet, sc, sr, dx, dy, tw, th) {
  ctx.drawImage(
    sheet, sc * SRC_TILE, sr * SRC_TILE, SRC_TILE, SRC_TILE,
    Math.floor(dx), Math.floor(dy), Math.ceil(tw) + 0.5, Math.ceil(th) + 0.5
  );
}

function drawElevatedMask(ctx, sheet, mask, tw, th, cliffScale = 1) {
  const cliffH = th * cliffScale;
  for (let r = 0; r < GRID_ROWS - 1; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (mask[r][c] !== '1' || mask[r + 1][c] === '1') continue;
      const leftHasCliff = isElevatedSet(mask, c - 1, r) && !isElevatedSet(mask, c - 1, r + 1);
      const rightHasCliff = isElevatedSet(mask, c + 1, r) && !isElevatedSet(mask, c + 1, r + 1);
      const leftHasGrass = isElevatedSet(mask, c - 1, r + 1);
      const rightHasGrass = isElevatedSet(mask, c + 1, r + 1);
      const leftSolid = leftHasCliff || leftHasGrass;
      const rightSolid = rightHasCliff || rightHasGrass;

      let sc = 6;
      if (!leftSolid && !rightSolid) sc = 8;
      else if (!leftSolid) sc = 5;
      else if (!rightSolid) sc = 7;

      const padL = leftHasGrass ? tw * 0.16 : 0;
      const padR = rightHasGrass ? tw * 0.16 : 0;
      drawTile(ctx, sheet, sc, 4, c * tw - padL, (r + 1) * th, tw + padL + padR, cliffH);
    }
  }

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (mask[r][c] !== '1') continue;
      const up = isElevatedSet(mask, c, r - 1);
      const down = isElevatedSet(mask, c, r + 1);
      const left = isElevatedSet(mask, c - 1, r);
      const right = isElevatedSet(mask, c + 1, r);

      let sc = 6;
      if (!left && !right) sc = 8;
      else if (!left) sc = 5;
      else if (!right) sc = 7;

      let sr = 1;
      if (!up && !down) sr = 3;
      else if (!up) sr = 0;
      else if (!down) sr = 2;

      drawTile(ctx, sheet, sc, sr, c * tw, r * th, tw, th);
    }
  }
}

// Puente colgante estilo pixel-art Tiny Swords (catenaria sutil, tablones envejecidos, cuerdas trenzadas)
function drawSuspensionBridge(ctx, br, tw, th) {
  ctx.save();
  const isH = br.orientation === 'h';
  const x1 = isH ? br.c1 * tw : (br.c * tw - ((br.thickness || 0.72) * tw) / 2);
  const y1 = isH ? (br.r * th - ((br.thickness || 0.72) * th) / 2) : br.r1 * th;
  const bw = isH ? Math.max(14, (br.c2 - br.c1) * tw) : (br.thickness || 0.72) * tw;
  const bh = isH ? (br.thickness || 0.72) * th : Math.max(14, (br.r2 - br.r1) * th);
  const x2 = x1 + bw;
  const y2 = y1 + bh;
  const plankTones = ['#c78d52', '#b3783f', '#a16834'];

  if (isH) {
    const steps = Math.max(5, Math.floor((bw - 8) / 7));
    const stepW = (bw - 8) / steps;
    const sagAt = (t) => Math.round(Math.sin(t * Math.PI) * 3.2);

    ctx.fillStyle = 'rgba(10, 40, 48, 0.38)';
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const px = Math.round(x1 + 4 + i * stepW);
      const sag = sagAt(t);
      ctx.fillRect(px, Math.round(y2 + sag + 1), Math.max(3, Math.round(stepW - 1)), 5);
    }

    ctx.fillStyle = '#5c3c20';
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const px = Math.round(x1 + 4 + i * stepW);
      const sag = sagAt(t);
      ctx.fillRect(px, Math.round(y1 + 6 + sag), Math.ceil(stepW) + 1, 2);
      ctx.fillRect(px, Math.round(y2 - 8 + sag), Math.ceil(stepW) + 1, 2);
    }

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const px = Math.round(x1 + 4 + i * stepW);
      const pw = Math.max(3, Math.round(stepW - 2));
      const sag = sagAt(t);
      const py = Math.round(y1 + 4 + sag);
      const ph = Math.round(bh - 8);

      ctx.fillStyle = '#24150c';
      ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
      ctx.fillStyle = plankTones[i % plankTones.length];
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#e3b074';
      ctx.fillRect(px, py, pw, 2);
      ctx.fillStyle = '#6e4320';
      ctx.fillRect(px, py + ph - 2, pw, 2);
      ctx.fillStyle = '#3b2414';
      ctx.fillRect(px + 1, py + 2, 1, 1);
      ctx.fillRect(px + 1, py + ph - 3, 1, 1);
    }

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = Math.round(x1 + 3 + i * stepW);
      const sag = sagAt(t);
      const topY = Math.round(y1 - 1 + sag);
      const botY = Math.round(y2 - 3 + sag);

      if (i > 0 && i < steps && i % 2 === 0) {
        ctx.fillStyle = '#24150c';
        ctx.fillRect(px, topY + 2, 2, 5);
        ctx.fillStyle = '#d9b578';
        ctx.fillRect(px, topY + 2, 1, 4);
      }
      if (i < steps) {
        const segW = Math.ceil(stepW) + 1;
        ctx.fillStyle = '#24150c';
        ctx.fillRect(px, topY - 1, segW, 4);
        ctx.fillRect(px, botY - 1, segW, 4);
        ctx.fillStyle = (i % 2 === 0) ? '#e5c687' : '#c69e5c';
        ctx.fillRect(px, topY, segW, 2);
        ctx.fillRect(px, botY, segW, 2);
      }
    }

    for (const postX of [Math.round(x1 - 1), Math.round(x2 - 6)]) {
      for (const postY of [Math.round(y1 - 4), Math.round(y2 - 4)]) {
        ctx.fillStyle = '#24150c';
        ctx.fillRect(postX - 1, postY - 1, 8, 9);
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(postX, postY, 6, 7);
        ctx.fillStyle = '#c99052';
        ctx.fillRect(postX, postY, 6, 2);
        ctx.fillStyle = '#ead098';
        ctx.fillRect(postX, postY + 3, 6, 2);
      }
    }
  } else {
    const steps = Math.max(5, Math.floor((bh - 8) / 7));
    const stepH = (bh - 8) / steps;

    ctx.fillStyle = 'rgba(10, 40, 48, 0.36)';
    ctx.fillRect(Math.round(x1 + 5), Math.round(y1 + 3), Math.round(bw - 2), Math.round(bh - 6));

    ctx.fillStyle = '#5c3c20';
    ctx.fillRect(Math.round(x1 + 6), Math.round(y1 + 2), 2, Math.round(bh - 4));
    ctx.fillRect(Math.round(x2 - 8), Math.round(y1 + 2), 2, Math.round(bh - 4));

    for (let i = 0; i < steps; i++) {
      const py = Math.round(y1 + 4 + i * stepH);
      const ph = Math.max(3, Math.round(stepH - 2));
      const pinch = Math.round(Math.sin(((i + 0.5) / steps) * Math.PI) * 1.5);
      const px = Math.round(x1 + 4 + pinch);
      const pw = Math.round(bw - 8 - pinch * 2);

      ctx.fillStyle = '#24150c';
      ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
      ctx.fillStyle = plankTones[i % plankTones.length];
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#e3b074';
      ctx.fillRect(px, py, pw, 2);
      ctx.fillStyle = '#6e4320';
      ctx.fillRect(px, py + ph - 1, pw, 1);
      ctx.fillStyle = '#3b2414';
      ctx.fillRect(px + 2, py + 1, 1, 1);
      ctx.fillRect(px + pw - 3, py + 1, 1, 1);
    }

    for (let i = 0; i < steps; i++) {
      const py = Math.round(y1 + 3 + i * stepH);
      const segH = Math.ceil(stepH) + 1;
      const pinch = Math.round(Math.sin(((i + 0.5) / steps) * Math.PI) * 1.5);
      const lx = Math.round(x1 + pinch);
      const rx = Math.round(x2 - 4 - pinch);

      ctx.fillStyle = '#24150c';
      ctx.fillRect(lx - 1, py, 4, segH);
      ctx.fillRect(rx - 1, py, 4, segH);
      ctx.fillStyle = (i % 2 === 0) ? '#e5c687' : '#c69e5c';
      ctx.fillRect(lx, py, 2, segH);
      ctx.fillRect(rx, py, 2, segH);
    }

    for (const postY of [Math.round(y1 - 1), Math.round((y1 + y2) / 2 - 3), Math.round(y2 - 6)]) {
      const isMid = postY === Math.round((y1 + y2) / 2 - 3);
      const sz = isMid ? 5 : 6;
      const lx = Math.round(x1 - (isMid ? 1 : 3));
      const rx = Math.round(x2 - (isMid ? 4 : 3));
      for (const postX of [lx, rx]) {
        ctx.fillStyle = '#24150c';
        ctx.fillRect(postX - 1, postY - 1, sz + 2, sz + 3);
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(postX, postY, sz, sz + 1);
        ctx.fillStyle = '#c99052';
        ctx.fillRect(postX, postY, sz, 2);
        ctx.fillStyle = '#ead098';
        ctx.fillRect(postX, postY + 3, sz, 2);
      }
    }
  }
  ctx.restore();
}

function drawSmoothPath(ctx, pts) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 2) {
    ctx.lineTo(pts[1][0], pts[1][1]);
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = (pts[i][0] + pts[i + 1][0]) / 2;
      const yc = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
  }
}

function drawRegionBanner(ctx, actId, biome, w) {
  const actShort = t(`act_short_${actId}`);
  const regionName = tRegion(biome);
  const label = `${actShort} · ${regionName}`.toUpperCase();

  ctx.save();
  ctx.font = '800 10px Cinzel, Georgia, serif';
  const textW = ctx.measureText(label).width;
  const ribbonImg = getSprite(TERRAIN_SPRITES.ribbonYellow);
  const by = 24;

  if (ribbonImg) {
    const bh = 32;
    const capW = Math.round(97 * (bh / 98));
    const midW = Math.max(40, Math.ceil(textW + 18));
    const totalW = capW * 2 + midW;
    const cx = Math.round(w / 2);
    const x0 = Math.round(cx - totalW / 2);
    const y0 = Math.round(by - bh / 2);

    ctx.imageSmoothingEnabled = false;
    ctx.shadowColor = 'rgba(18, 12, 6, 0.42)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.drawImage(ribbonImg, 0, 0, 97, 98, x0, y0, capW, bh);
    ctx.drawImage(ribbonImg, 97, 0, 64, 98, x0 + capW, y0, midW, bh);
    ctx.drawImage(ribbonImg, 161, 0, 97, 98, x0 + capW + midW, y0, capW, bh);

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#2b170b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, by - 1.5);
  }
  ctx.restore();
}

function drawBranchingRoutes(ctx, w, h, actId, prog, layout) {
  const stages = getStagesByAct(actId);
  const wpMap = layout.edgeWaypoints || {};
  for (const st of stages) {
    if (!st.edges || st.edges.length === 0) continue;
    for (const targetId of st.edges) {
      const target = stages.find((s) => s.id === targetId);
      if (!target) continue;
      const pts = [[(st.x / 100) * w, (st.y / 100) * h]];
      const customWps = wpMap[`${st.id}-${target.id}`];
      if (customWps && customWps.length) {
        for (const wp of customWps) {
          pts.push([(wp[0] / 100) * w, (wp[1] / 100) * h]);
        }
      } else {
        const x1 = (st.x / 100) * w, y1 = (st.y / 100) * h;
        const x2 = (target.x / 100) * w, y2 = (target.y / 100) * h;
        pts.push([(x1 + x2) / 2 + (target.isSideStage ? 16 : -14), (y1 + y2) / 2]);
      }
      pts.push([(target.x / 100) * w, (target.y / 100) * h]);

      const unlocked = isStageUnlocked(target, prog);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.setLineDash(target.isSideStage ? [5, 7] : [7, 6]);

      ctx.strokeStyle = 'rgba(28, 16, 8, 0.58)';
      ctx.lineWidth = target.isSideStage ? 4.5 : 6;
      drawSmoothPath(ctx, pts);
      ctx.stroke();

      ctx.strokeStyle = target.isSideStage
        ? (unlocked ? '#bae6fd' : 'rgba(186, 230, 253, 0.45)')
        : (unlocked ? '#fde047' : 'rgba(229, 210, 164, 0.55)');
      ctx.lineWidth = target.isSideStage ? 2.5 : 3.5;
      drawSmoothPath(ctx, pts);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawSpecialBuildingCourtyards(ctx, w, h, actId, layout, tw, th) {
  const actBuildings = CAMPAIGN_BUILDINGS.filter((b) => b.act === actId);
  const isStone = layout.biome === 'ruinas';
  const padInner = isStone ? 'rgba(136, 130, 118, 0.56)' : 'rgba(209, 174, 114, 0.52)';
  const padMid = isStone ? 'rgba(104, 98, 90, 0.32)' : 'rgba(180, 144, 88, 0.28)';
  const stoneColor = isStone ? 'rgba(175, 170, 160, 0.65)' : 'rgba(226, 200, 148, 0.62)';
  const stoneEdge = 'rgba(42, 28, 16, 0.28)';
  const pebbles = [
    [-0.58, 0.15, 5, 3], [0.52, 0.18, 5, 3], [-0.28, 0.58, 6, 3],
    [0.24, 0.54, 5, 3], [0.0, 0.72, 4, 2]
  ];

  for (const bld of actBuildings) {
    const bx = (bld.x / 100) * w;
    const by = (bld.y / 100) * h + th * 0.24;
    const bwFactor = bld.id === 'bastion' ? 1.44 : 1.22;
    const rx = tw * (bwFactor * 0.56);
    const ry = th * 0.34;
    const grad = ctx.createRadialGradient(bx, by, rx * 0.15, bx, by, rx);
    grad.addColorStop(0, padInner);
    grad.addColorStop(0.68, padMid);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [ox, oy, pw, ph] of pebbles) {
      const px = Math.round(bx + ox * rx);
      const py = Math.round(by + oy * ry);
      ctx.fillStyle = stoneEdge;
      ctx.fillRect(px - 1, py, pw + 1, ph + 1);
      ctx.fillStyle = stoneColor;
      ctx.fillRect(px, py, pw, ph);
    }
    ctx.restore();
  }
}

function getOrBakeActStatic(w, h, actId, prog, dpr) {
  const spriteVer = getSpriteLoadVersion();
  const scaleDpr = Math.min(2, Math.max(1, dpr));
  const starsSig = Object.keys(prog?.stars || {}).sort().join(',');
  const key = `${Math.round(w)}x${Math.round(h)}|${actId}|${starsSig}|${spriteVer}|${scaleDpr}|${getLang()}`;
  if (campaignStaticCache.canvas && campaignStaticCache.key === key) {
    return campaignStaticCache.canvas;
  }

  if (!campaignStaticCache.canvas) {
    campaignStaticCache.canvas = document.createElement('canvas');
  }
  const c = campaignStaticCache.canvas;
  c.width = Math.max(1, Math.round(w * scaleDpr));
  c.height = Math.max(1, Math.round(h * scaleDpr));
  const cctx = c.getContext('2d');
  cctx.setTransform(scaleDpr, 0, 0, scaleDpr, 0, 0);
  cctx.clearRect(0, 0, w, h);
  cctx.imageSmoothingEnabled = false;

  const layout = ACT_LAYOUTS[actId] || ACT_LAYOUTS[1];
  const tw = w / GRID_COLS;
  const th = h / GRID_ROWS;
  const sheet = getSprite(TERRAIN_SPRITES.tilemaps[layout.biome]);
  const isL = (col, row) => isActLand(layout, col, row);

  if (sheet) {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let col = 0; col < GRID_COLS; col++) {
        if (layout.mask[r][col] !== '1') continue;
        const u = isL(col, r - 1);
        const d = isL(col, r + 1);
        const l = isL(col - 1, r);
        const rg = isL(col + 1, r);
        const sc = (!l && !rg) ? 3 : (!l ? 0 : (!rg ? 2 : 1));
        const sr = (!u && !d) ? 3 : (!u ? 0 : (!d ? 2 : 1));
        drawTile(cctx, sheet, sc, sr, col * tw, r * th, tw, th);
      }
    }

    const cliffScale = layout.cliffHeightScale || 1;
    const drawRamp = (rm) => {
      const sc = rm.side === 'left' ? 0 : 3;
      const tuckX = rm.side === 'left' ? tw * 0.14 : -tw * 0.14;
      drawTile(cctx, sheet, sc, 4, rm.c * tw + tuckX, rm.r * th, tw, th);
      drawTile(cctx, sheet, sc, 5, rm.c * tw + tuckX, (rm.r + 1) * th, tw, th * cliffScale);
    };
    for (const rm of (layout.ramps || [])) {
      if (rm.behind) drawRamp(rm);
    }
    for (const em of (layout.elevatedMasks || [])) {
      drawElevatedMask(cctx, sheet, em, tw, th, cliffScale);
    }
    for (const rm of (layout.ramps || [])) {
      if (!rm.behind) drawRamp(rm);
    }
  }

  for (const br of (layout.bridges || [])) {
    drawSuspensionBridge(cctx, br, tw, th);
  }

  if (layout.shadowCorridors && layout.shadowCorridors.length) {
    cctx.save();
    for (const sc of layout.shadowCorridors) {
      const cx = sc.c * tw;
      const cy = sc.r * th;
      const rx = sc.rx * tw;
      const ry = sc.ry * th;
      const grad = cctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.15, cx, cy, Math.max(rx, ry));
      grad.addColorStop(0, 'rgba(11, 26, 28, 0.44)');
      grad.addColorStop(0.65, 'rgba(14, 34, 34, 0.26)');
      grad.addColorStop(1, 'rgba(14, 34, 34, 0)');
      cctx.fillStyle = grad;
      cctx.beginPath();
      cctx.ellipse(cx, cy, rx, ry, -0.45, 0, Math.PI * 2);
      cctx.fill();
    }
    cctx.restore();
  }

  drawBranchingRoutes(cctx, w, h, actId, prog, layout);
  drawSpecialBuildingCourtyards(cctx, w, h, actId, layout, tw, th);

  for (const r of (layout.rocks || [])) {
    const img = getSprite(TERRAIN_SPRITES.rocks[r.idx % TERRAIN_SPRITES.rocks.length]);
    if (!img) continue;
    const sz = tw * 0.6;
    cctx.drawImage(img, r.c * tw - sz / 2, r.r * th - sz / 2, sz, sz);
  }
  for (const res of (layout.resources || [])) {
    if (res.kind === 'gold') {
      const list = TERRAIN_SPRITES.goldStones;
      const img = getSprite(list[(res.idx || 0) % list.length]);
      if (img) cctx.drawImage(img, res.c * tw - tw * 0.48, res.r * th - th * 0.48, tw * 0.96, tw * 0.96);
    } else if (res.kind === 'wood') {
      const img = getSprite(TERRAIN_SPRITES.woodPile);
      if (img) cctx.drawImage(img, res.c * tw - tw * 0.34, res.r * th - th * 0.34, tw * 0.68, tw * 0.68);
    } else if (res.kind === 'meat') {
      const img = getSprite(TERRAIN_SPRITES.meatResource);
      if (img) cctx.drawImage(img, res.c * tw - tw * 0.34, res.r * th - th * 0.34, tw * 0.68, tw * 0.68);
    } else if (res.kind === 'stump') {
      const list = TERRAIN_SPRITES.stumps;
      const img = getSprite(list[(res.idx || 0) % list.length]);
      if (img) {
        const sw = tw * 0.80;
        const sh = sw * (256 / 192);
        cctx.drawImage(img, res.c * tw - sw / 2, res.r * th - sh * 0.72, sw, sh);
      }
    }
  }

  campaignStaticCache.key = key;
  return c;
}

function updatePatrols(layout, dt) {
  for (const p of (layout._patrolStates || [])) {
    if (p.pauseTimer > 0) {
      p.pauseTimer = Math.max(0, p.pauseTimer - dt);
      p.moving = false;
      continue;
    }
    const from = p.waypoints[p.segIdx];
    const to = p.waypoints[(p.segIdx + 1) % p.waypoints.length];
    const dist = Math.max(0.01, Math.hypot(to.c - from.c, to.r - from.r));
    p.segT += (p.speed * dt) / dist;
    p.moving = true;
    if (p.segT >= 1) {
      p.segT = 0;
      p.segIdx = (p.segIdx + 1) % p.waypoints.length;
      p.x = to.c;
      p.y = to.r;
      p.pauseTimer = p.pauseDur;
      p.moving = false;
    } else {
      p.x = from.c + (to.c - from.c) * p.segT;
      p.y = from.r + (to.r - from.r) * p.segT;
      if (Math.abs(to.c - from.c) > 0.04) p.flipX = to.c < from.c;
    }
  }
}

function spawnTempBubble(x, y, text, durSec = 1.6) {
  tempBubbles.push({
    id: `egg_${tempBubbleSeq++}`,
    x, y, text,
    endSec: performance.now() / 1000 + durSec
  });
}

// Easter eggs interactivos al hacer clic en ovejas o patitos del mapa de campaña
export function handleCampaignMapClick(boardEl, actId, clientX, clientY) {
  if (!boardEl) return false;
  const rect = boardEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const mx = clientX - rect.left;
  const my = clientY - rect.top;
  const tw = rect.width / GRID_COLS;
  const th = rect.height / GRID_ROWS;
  const nowSec = performance.now() / 1000;
  const layout = ACT_LAYOUTS[actId] || ACT_LAYOUTS[1];

  for (const res of (layout.resources || [])) {
    if (res.kind !== 'sheep') continue;
    if (res._respawnAt && nowSec < res._respawnAt) continue;
    const sx = res.c * tw;
    const sy = res.r * th;
    if (Math.hypot(mx - sx, my - sy) <= tw * 0.62) {
      res._clicks = (res._clicks || 0) + 1;
      res._hopUntil = nowSec + 0.25;
      if (res._clicks >= 5) {
        res._clicks = 0;
        res._respawnAt = nowSec + 8.0;
        const particles = [];
        for (let i = 0; i < 14; i++) {
          const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.3;
          const spd = 24 + Math.random() * 48;
          particles.push({ vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 22, r: 2.5 + Math.random() * 2.5 });
        }
        activeExplosions.push({ x: sx, y: sy, startSec: nowSec, dur: 0.65, particles });
        spawnTempBubble(sx, sy - tw * 0.45, t('map_egg_sheep_boom'), 1.8);
      } else {
        spawnTempBubble(sx, sy - tw * 0.35, t(`map_egg_sheep_${res._clicks}`), 1.2);
      }
      return true;
    }
  }

  for (const wp of (layout.waterProps || [])) {
    if (wp.kind !== 'duck') continue;
    const dx = wp.c * tw;
    const dy = wp.r * th;
    if (Math.hypot(mx - dx, my - dy) <= tw * 0.62) {
      wp._clicks = (wp._clicks || 0) + 1;
      wp._hopUntil = nowSec + 0.3;
      const msg = wp._clicks % 5 === 0 ? t('map_egg_duck_boss') : t('map_egg_duck_quack');
      spawnTempBubble(dx, dy - tw * 0.35, msg, 1.5);
      return true;
    }
  }
  return false;
}

export function renderCampaignBackdrop(canvas, prog, timeSec = 0, actId = 1, fgCanvas = null, speechLayer = null) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dt = lastBackdropTimeSec === null ? 0.016 : Math.min(0.05, Math.max(0, timeSec - lastBackdropTimeSec));
  lastBackdropTimeSec = timeSec;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 400;
  const h = canvas.clientHeight || 520;
  if (w <= 0 || h <= 0) return;

  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  let fgCtx = null;
  if (fgCanvas) {
    if (fgCanvas.width !== targetW || fgCanvas.height !== targetH) {
      fgCanvas.width = targetW;
      fgCanvas.height = targetH;
    }
    fgCtx = fgCanvas.getContext('2d');
    if (fgCtx) {
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fgCtx.clearRect(0, 0, w, h);
      fgCtx.imageSmoothingEnabled = false;
    }
  }
  const topCtx = fgCtx || ctx;

  const layout = ACT_LAYOUTS[actId] || ACT_LAYOUTS[1];
  updatePatrols(layout, dt);

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const tw = w / GRID_COLS;
  const th = h / GRID_ROWS;

  // 1. Océano Tiny Swords
  const waterImg = getSprite(TERRAIN_SPRITES.waterBg);
  if (waterImg) {
    if (!campWaterPattern || campWaterPatternCtx !== ctx) {
      campWaterPattern = ctx.createPattern(waterImg, 'repeat');
      campWaterPatternCtx = ctx;
    }
    ctx.fillStyle = campWaterPattern || '#47aba9';
  } else {
    ctx.fillStyle = '#47aba9';
  }
  ctx.fillRect(0, 0, w, h);

  // 2. Espuma animada 3:1 en las costas precalculadas del Acto
  const foamImg = getSprite(TERRAIN_SPRITES.waterFoam);
  if (foamImg) {
    const frame = Math.floor(timeSec * 9) % 16;
    const sx = frame * 192;
    const fw = tw * 3.05;
    const fh = th * 3.05;
    const coast = ACT_COAST_TILES[actId] || [];
    for (const tile of coast) {
      ctx.drawImage(foamImg, sx, 0, 192, 192, (tile.c + 0.5) * tw - fw / 2, (tile.r + 0.5) * th - fh / 2, fw, fh);
    }
  }

  // 3. Terreno estático horneado (islas, mesetas, rampas, puentes, sombras, rutas, plazuelas, rocas)
  const staticCanvas = getOrBakeActStatic(w, h, actId, prog, dpr);
  ctx.drawImage(staticCanvas, 0, 0, w, h);

  // 4. Rocas acuáticas y patitos
  for (const wp of (layout.waterProps || [])) {
    const x = wp.c * tw;
    const y = wp.r * th;
    if (wp.kind === 'rock') {
      const img = getSprite(TERRAIN_SPRITES.waterRocks[wp.idx % TERRAIN_SPRITES.waterRocks.length]);
      if (!img) continue;
      const frame = Math.floor(timeSec * 8 + wp.r + wp.c) % 16;
      const sz = tw * 0.85 * (wp.scale || 1);
      ctx.drawImage(img, frame * 64, 0, 64, 64, x - sz / 2, y - sz / 2, sz, sz);
    } else if (wp.kind === 'duck') {
      const img = getSprite(TERRAIN_SPRITES.rubberDuck);
      if (!img) continue;
      const frame = Math.floor(timeSec * 4.5 + wp.c) % 3;
      const hop = (wp._hopUntil && timeSec < wp._hopUntil) ? -Math.sin(((wp._hopUntil - timeSec) / 0.3) * Math.PI) * 8 : 0;
      const bob = Math.sin(timeSec * 2.5 + wp.c) * 2 + hop;
      const sz = tw * 0.55;
      ctx.save();
      ctx.translate(x, y + bob);
      if (wp.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, frame * 32, 0, 32, 32, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
  }

  // 5. Entidades Y-sorted (edificios construidos, edificios decorativos, árboles, arbustos, ovejas, peones, guardias, patrullas)
  const drawables = [];

  // 5a. Edificios especiales construidos del Acto (integrados con sombra real y destello dorado!)
  for (const bld of CAMPAIGN_BUILDINGS) {
    if (bld.act !== actId) continue;
    const lvl = Math.min(3, Math.max(0, Number(prog?.buildings?.[bld.id] || 0)));
    if (lvl <= 0) continue;
    const spriteSrc = bld.sprites[Math.min(lvl - 1, bld.sprites.length - 1)];
    const img = getSprite(spriteSrc);
    if (!img || !img.naturalWidth) continue;
    const defaultBw = (bld.id === 'bastion' && lvl >= 3) ? 1.46 : (bld.id === 'monasterio' ? 1.28 : 1.22);
    const bw = defaultBw * tw;
    const bh = bw * (img.naturalHeight / img.naturalWidth);
    const bx = (bld.x / 100) * w;
    const by = (bld.y / 100) * h;
    drawables.push({
      y: by + bh * 0.32,
      draw: () => {
        ctx.fillStyle = 'rgba(18, 30, 22, 0.28)';
        ctx.beginPath();
        ctx.ellipse(bx, by + bh * 0.34, bw * 0.44, bh * 0.13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(img, bx - bw / 2, by - bh / 2, bw, bh);
        const pulse = 0.45 + 0.55 * Math.sin(timeSec * 3.2 + bx);
        const sx = bx + bw * 0.28;
        const sy = by - bh * 0.30;
        ctx.save();
        ctx.globalAlpha = 0.45 + pulse * 0.55;
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(sx - 1), Math.round(sy - 4), 2, 8);
        ctx.fillRect(Math.round(sx - 4), Math.round(sy - 1), 8, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(sx - 1), Math.round(sy - 1), 2, 2);
        ctx.restore();
      }
    });
  }

  for (const b of (layout.buildings || [])) {
    const img = getSprite(b.sprite);
    if (!img || !img.naturalWidth) continue;
    const bw = (b.bw || 1.15) * tw;
    const bh = bw * (img.naturalHeight / img.naturalWidth);
    const bx = b.c * tw;
    const by = b.r * th;
    drawables.push({
      y: by + bh * 0.32,
      draw: () => {
        ctx.fillStyle = 'rgba(18, 30, 22, 0.24)';
        ctx.beginPath();
        ctx.ellipse(bx, by + bh * 0.34, bw * 0.42, bh * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(bx, by);
        if (b.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, -bw / 2, -bh / 2, bw, bh);
        ctx.restore();
      }
    });
  }

  for (const tr of (layout.trees || [])) {
    const img = getSprite(TERRAIN_SPRITES.trees[tr.idx % TERRAIN_SPRITES.trees.length]);
    if (!img || !img.naturalHeight) continue;
    const sw = tw * 1.25 * (tr.scale || 1);
    const sh = sw * (img.naturalHeight / 192);
    if (tr.fg && fgCtx) {
      const frame = Math.floor(timeSec * 6.5 + tr.c + tr.r) % 8;
      fgCtx.drawImage(img, frame * 192, 0, 192, img.naturalHeight, tr.c * tw - sw / 2, tr.r * th - sh * 0.78, sw, sh);
      continue;
    }
    drawables.push({
      y: tr.r * th,
      draw: () => {
        const frame = Math.floor(timeSec * 6.5 + tr.c + tr.r) % 8;
        ctx.drawImage(img, frame * 192, 0, 192, img.naturalHeight, tr.c * tw - sw / 2, tr.r * th - sh * 0.78, sw, sh);
      }
    });
  }

  for (const bu of (layout.bushes || [])) {
    const img = getSprite(TERRAIN_SPRITES[bu.type]);
    if (!img) continue;
    const sz = tw * 0.78 * (bu.scale || 1);
    drawables.push({
      y: bu.r * th,
      draw: () => {
        const frame = Math.floor(timeSec * 6 + bu.c) % 8;
        ctx.drawImage(img, frame * 128, 0, 128, 128, bu.c * tw - sz / 2, bu.r * th - sz * 0.6, sz, sz);
      }
    });
  }

  for (const res of (layout.resources || [])) {
    if (res.kind !== 'sheep') continue;
    if (res._respawnAt && timeSec < res._respawnAt) continue;
    const img = getSprite(res.grass ? TERRAIN_SPRITES.sheepGrass : TERRAIN_SPRITES.sheepIdle);
    if (!img) continue;
    const frames = res.grass ? 12 : 6;
    const sz = tw * 0.85;
    const hop = (res._hopUntil && timeSec < res._hopUntil) ? -Math.sin(((res._hopUntil - timeSec) / 0.25) * Math.PI) * 7 : 0;
    drawables.push({
      y: res.r * th,
      draw: () => {
        const frame = Math.floor(timeSec * 6 + res.c * 2) % frames;
        ctx.save();
        ctx.translate(res.c * tw, res.r * th + hop);
        if (res.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, frame * 128, 0, 128, 128, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
    });
  }

  for (const wk of (layout.workers || [])) {
    const img = getSprite(PAWN_WORK_SPRITES[wk.action]);
    if (!img) continue;
    const frames = wk.action === 'hammer' ? 3 : (wk.action === 'meatIdle' ? 8 : 6);
    const sz = tw * 1.18;
    drawables.push({
      y: wk.r * th,
      draw: () => {
        const frame = Math.floor(timeSec * 8 + wk.c) % frames;
        ctx.save();
        ctx.translate(wk.c * tw, wk.r * th);
        if (wk.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, frame * 192, 0, 192, 192, -sz / 2, -sz * 0.65, sz, sz);
        ctx.restore();
      }
    });
  }

  for (const gd of (layout.guards || [])) {
    const spec = getUnitSheetSpec(gd.type, gd.team);
    if (!spec) continue;
    const img = getSprite(spec.idle.src);
    if (!img) continue;
    const sz = tw * (spec.frameSize === 320 ? 1.85 : 1.22);
    drawables.push({
      y: gd.r * th,
      draw: () => {
        const frame = Math.floor(timeSec * 8 + gd.c) % spec.idle.frames;
        ctx.save();
        ctx.translate(gd.c * tw, gd.r * th);
        if (gd.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, frame * spec.frameSize, 0, spec.frameSize, spec.frameSize, -sz / 2, -sz * 0.65, sz, sz);
        ctx.restore();
      }
    });
  }

  for (const p of (layout._patrolStates || [])) {
    const x = p.x * tw, y = p.y * th;
    const drawPatrol = (targetCtx) => {
      targetCtx.fillStyle = 'rgba(15, 25, 20, 0.26)';
      targetCtx.beginPath();
      targetCtx.ellipse(x, y + 1, tw * 0.22, th * 0.07, 0, 0, Math.PI * 2);
      targetCtx.fill();
      if (p.kind === 'pawnMeat') {
        const src = p.moving ? PAWN_WORK_SPRITES.meatRun : PAWN_WORK_SPRITES.meatIdle;
        const img = getSprite(src);
        if (!img) return;
        const frames = p.moving ? 6 : 8;
        const f = Math.floor(timeSec * 8) % frames;
        drawSpriteFrame(targetCtx, img, f, 192, x, y - tw * 0.22, tw * 1.18, tw * 1.18, p.flipX);
      } else {
        const spec = getUnitSheetSpec(p.type, p.team);
        if (!spec) return;
        const anim = p.moving ? spec.run : spec.idle;
        const img = getSprite(anim.src);
        if (!img) return;
        const f = Math.floor(timeSec * 8) % anim.frames;
        const sz = tw * (spec.frameSize === 320 ? 1.95 : 1.22);
        drawSpriteFrame(targetCtx, img, f, spec.frameSize, x, y - sz * 0.16, sz, sz, p.flipX);
      }
    };
    if (p.fg && fgCtx) {
      drawPatrol(fgCtx);
    } else {
      drawables.push({ y, draw: () => drawPatrol(ctx) });
    }
  }

  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // 6. Explosiones de ovejas (easter egg estilo Kingdom Rush)
  const expImg = getSprite(FX_SPRITES.explosion);
  for (let i = activeExplosions.length - 1; i >= 0; i--) {
    const ex = activeExplosions[i];
    const age = timeSec - ex.startSec;
    if (age >= ex.dur) {
      activeExplosions.splice(i, 1);
      continue;
    }
    const p = age / ex.dur;
    if (expImg) {
      const ef = Math.min(7, Math.floor(p * 8));
      const esz = tw * 1.9;
      topCtx.drawImage(expImg, ef * 192, 0, 192, 192, ex.x - esz / 2, ex.y - esz * 0.55, esz, esz);
    }
    topCtx.save();
    topCtx.globalAlpha = Math.max(0, 1 - p);
    topCtx.fillStyle = '#fffbeb';
    for (const pt of ex.particles) {
      topCtx.beginPath();
      topCtx.arc(ex.x + pt.vx * age, ex.y + pt.vy * age + 42 * age * age, pt.r, 0, Math.PI * 2);
      topCtx.fill();
    }
    topCtx.restore();
  }

  // 7. Globos de diálogo ambientales + easter eggs en capa DOM superior
  if (speechLayer) {
    const activeSpeakers = [];
    for (const gd of (layout.guards || [])) {
      if (gd.speech) activeSpeakers.push({ id: `gd_${actId}_${gd.c}_${gd.r}`, x: gd.c * tw, y: gd.r * th - tw * 0.45, speech: gd.speech });
    }
    for (const wk of (layout.workers || [])) {
      if (wk.speech) activeSpeakers.push({ id: `wk_${actId}_${wk.c}_${wk.r}`, x: wk.c * tw, y: wk.r * th - tw * 0.45, speech: wk.speech });
    }
    for (let i = 0; i < (layout._patrolStates || []).length; i++) {
      const p = layout._patrolStates[i];
      if (p.speech) activeSpeakers.push({ id: `pt_${actId}_${i}`, x: p.x * tw, y: p.y * th - tw * 0.55, speech: p.speech });
    }
    const positionBubble = (el, targetX, targetY) => {
      const bw = el.offsetWidth || 56;
      const halfW = bw / 2 + 6;
      const cx = Math.max(halfW, Math.min(w - halfW, targetX));
      const tailX = Math.max(10, Math.min(bw - 10, bw / 2 + (targetX - cx)));
      el.style.left = `${cx}px`;
      el.style.top = `${Math.max(28, targetY)}px`;
      el.style.setProperty('--tail-x', `${tailX}px`);
    };
    const seenIds = new Set();
    for (const sp of activeSpeakers) {
      const period = sp.speech.period || 10;
      const showDur = sp.speech.showDur || 3.5;
      const tLocal = (timeSec + (sp.speech.phase || 0)) % period;
      let el = speechLayer.querySelector(`[data-sp="${sp.id}"]`);
      if (tLocal > showDur) {
        if (el) el.remove();
        continue;
      }
      seenIds.add(sp.id);
      const fadeIn = Math.min(1, tLocal / 0.22);
      const fadeOut = Math.min(1, (showDur - tLocal) / 0.30);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
      const cycleIdx = Math.floor((timeSec + (sp.speech.phase || 0)) / period);
      const text = t(sp.speech.keys[cycleIdx % sp.speech.keys.length]);
      if (!el) {
        el = document.createElement('div');
        el.className = 'campaign-speech-bubble';
        el.dataset.sp = sp.id;
        speechLayer.appendChild(el);
      }
      if (el.textContent !== text) el.textContent = text;
      positionBubble(el, sp.x, sp.y);
      el.style.opacity = alpha.toFixed(2);
    }
    for (let i = tempBubbles.length - 1; i >= 0; i--) {
      const tb = tempBubbles[i];
      if (timeSec >= tb.endSec) {
        tempBubbles.splice(i, 1);
        continue;
      }
      seenIds.add(tb.id);
      let el = speechLayer.querySelector(`[data-sp="${tb.id}"]`);
      if (!el) {
        el = document.createElement('div');
        el.className = 'campaign-speech-bubble';
        el.dataset.sp = tb.id;
        el.textContent = tb.text;
        speechLayer.appendChild(el);
      }
      positionBubble(el, tb.x, tb.y);
      el.style.opacity = Math.min(1, (tb.endSec - timeSec) / 0.25).toFixed(2);
    }
    speechLayer.querySelectorAll('.campaign-speech-bubble').forEach((node) => {
      if (!seenIds.has(node.dataset.sp)) node.remove();
    });
  }

  // 8. Nubes suaves con sombra proporcionada
  for (const cl of CLOUDS) {
    const src = TERRAIN_SPRITES.clouds[cl.idx % TERRAIN_SPRITES.clouds.length];
    const img = getSprite(src);
    const cw = 576 * cl.scale;
    const ch = 256 * cl.scale;
    cl.x += cl.speed * dt;
    if (cl.x - cw * 0.55 > w) cl.x = -cw * 0.6;
    if (!img) continue;
    const cy = cl.yNorm * h;
    const shadowImg = getCloudShadowSprite(src, img);
    ctx.save();
    ctx.globalAlpha = cl.alpha * 0.30;
    ctx.drawImage(shadowImg, cl.x - cw * 0.47 + 12, cy - ch * 0.47 + 18, cw * 0.94, ch * 0.94);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = cl.alpha;
    ctx.drawImage(img, cl.x - cw / 2, cy - ch / 2, cw, ch);
    ctx.restore();
  }

  // 9. Efecto de subida de nivel al mejorar edificio
  const nowSec = performance.now() / 1000;
  for (let i = activeLevelUpFx.length - 1; i >= 0; i--) {
    const fx = activeLevelUpFx[i];
    const age = nowSec - fx.startTime;
    if (age >= fx.duration) {
      activeLevelUpFx.splice(i, 1);
      continue;
    }
    const p = age / fx.duration;
    const fxX = (fx.xPct / 100) * w;
    const fxY = (fx.yPct / 100) * h;
    topCtx.save();
    topCtx.globalAlpha = Math.max(0, 1 - p);
    for (const pt of fx.particles) {
      topCtx.fillStyle = pt.color;
      topCtx.fillRect(fxX + pt.vx * age, fxY + pt.vy * age + 40 * age * age, pt.size, pt.size);
    }
    topCtx.font = '800 13px Cinzel, serif';
    topCtx.textAlign = 'center';
    topCtx.fillStyle = '#fef08a';
    topCtx.strokeStyle = '#231d19';
    topCtx.lineWidth = 3;
    const txt = t('canvas_level_up', { n: fx.newLevel });
    topCtx.strokeText(txt, fxX, fxY - 18 - p * 26);
    topCtx.fillText(txt, fxX, fxY - 18 - p * 26);
    topCtx.restore();
  }

  // 10. Cinta oficial Tiny Swords SIEMPRE encima de árboles y nubes
  drawRegionBanner(topCtx, actId, layout.biome, w);

  ctx.restore();
}
