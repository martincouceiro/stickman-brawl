// =========================================================================
// ESCENA VIVA DE LA PANTALLA PRINCIPAL — ISLA MEDIEVAL ORGÁNICA TINY SWORDS
// =========================================================================
import {
  BUILDING_SPRITES,
  TERRAIN_SPRITES,
  PAWN_WORK_SPRITES,
  getSprite,
  getSpriteLoadVersion,
  getUnitSheetSpec,
  drawSpriteFrame
} from './sprites.js';

const GRID_COLS = 11;
const GRID_ROWS = 18;
const SRC_TILE = 64;

// Caché offscreen del terreno estático (costa orgánica, mesetas limpias, rampas y rocas)
const homeTerrainCache = {
  canvas: null,
  key: ''
};
let waterPattern = null;
let waterPatternCtx = null;

// Mapa orgánico de tierra (11 cols x 18 filas)
const LAND_MASK = [
  '...........', // r00: mar abierto arriba
  '..1111111..', // r01: pico natural de la ciudadela (c=2..8)
  '11111111111', // r02: cabo noroeste + entrada de la rampa este
  '11111111111', // r03: base del acantilado norte
  '.1111111111', // r04: base verde bajo el acantilado oeste
  '....1111111', // r05: cala oeste + cabo este
  '11111111111', // r06: cabo oeste + cabo este
  '11111111111', // r07: cuerpo central ancho
  '111111111..', // r08: +1 tile a la derecha (c=8, r=8) + bahía este
  '11111111...', // r09: bahía este
  '11111111...', // r10: bahía este hasta r10
  '11111111111', // r11: promontorio este
  '11111111111', // r12: promontorio este
  '11111111111', // r13: base verde bajo el acantilado del promontorio este
  '.11111111.1', // r14: aldea sur + pequeño saliente este
  '..111111...', // r15: costa sur estrechándose
  '...1111....', // r16: península sur
  '...1111.11.'  // r17: península sur saliendo abajo + islote sureste
];

// Mesetas rectangulares limpias (ciudadela norte, cresta alta oeste y promontorio este)
const ELEVATED_RECTS = [
  // Ciudadela norte limpia (c=2..8, r=1..2, acantilado en r=3)
  { c: 2, r: 1, w: 7, h: 2, bleedLeft: false, bleedRight: false },
  // Promontorio costero este (acantilado en r=13)
  { c: 8, r: 11, w: 3, h: 2, bleedLeft: false, bleedRight: true }
];

// Colina central izquierda unificada (sin líneas verticales internas en c=1..2 ni c=4..5)
const MID_HILL_L1_MASK = [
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
  '11111......', // r10: c=0..4 (acantilado en c=5, r=10)
  '11.........', // r11: c=0..1 (acantilado en c=2..4, r=11 y c=0..1, r=12)
  '...........',
  '...........',
  '...........',
  '...........',
  '...........',
  '...........'
];

// Cresta superior de la colina oeste (dibujada encima de forma limpia, acantilado continuo en r=9)
const MID_HILL_L2_RECT = { c: 0, r: 8, w: 4, h: 1, bleedLeft: true, bleedRight: false };

const RAMPS = [
  { c: 9, r: 2, side: 'right' }, // Rampa este de la ciudadela
  { c: 6, r: 8, side: 'right' }, // Rampa de la colina central
  { c: 7, r: 11, side: 'left' }  // Rampa del promontorio este
];

function isLand(c, r) {
  if (r < 0) return false;
  if (r >= GRID_ROWS) return LAND_MASK[GRID_ROWS - 1][Math.max(0, Math.min(GRID_COLS - 1, c))] === '1';
  if (c < 0) return LAND_MASK[r][0] === '1';
  if (c >= GRID_COLS) return LAND_MASK[r][GRID_COLS - 1] === '1';
  return LAND_MASK[r][c] === '1';
}

function isMaskSet(mask, c, r, bleedHorizontal = true) {
  if (r < 0 || r >= GRID_ROWS) return false;
  if (c < 0) return bleedHorizontal && mask[r][0] === '1';
  if (c >= GRID_COLS) return bleedHorizontal && mask[r][GRID_COLS - 1] === '1';
  return mask[r][c] === '1';
}

// Edificios reales de Tiny Swords con relación de aspecto nativa 1:1
const BUILDINGS = [
  { id: 'castle',    sprite: BUILDING_SPRITES.blue_castle,    c: 5.0,  r: 1.32, bw: 2.52 },
  { id: 'barracks',  sprite: BUILDING_SPRITES.blue_barracks,  c: 1.75, r: 6.45, bw: 1.62 },
  { id: 'archery',   sprite: BUILDING_SPRITES.blue_archery,   c: 9.05, r: 6.35, bw: 1.52 },
  { id: 'tower',     sprite: BUILDING_SPRITES.blue_tower,     c: 9.25, r: 11.65, bw: 1.12 },
  { id: 'monastery', sprite: BUILDING_SPRITES.blue_monastery, c: 3.25, r: 12.55, bw: 1.58 },
  { id: 'house1',    sprite: BUILDING_SPRITES.blue_house1,    c: 3.65, r: 14.85, bw: 1.24 },
  { id: 'house3',    sprite: BUILDING_SPRITES.blue_house3,    c: 6.45, r: 14.55, bw: 1.24 }
];

// Guardias en los tejados (centrados sobre castillo, torre y cuartel) + arquero junto al campo de tiro + monje junto a la iglesia y ovejas
const STATIC_TROOPS = [
  { type: 'arquero',    team: 'blue', c: 4.35, r: 1.20,  flip: false, phase: 0.4, roof: true,  sortY: 2.25 },
  { type: 'espadachin', team: 'blue', c: 5.62, r: 1.20,  flip: true,  phase: 1.9, roof: true,  sortY: 2.25 },
  { type: 'arquero',    team: 'blue', c: 9.25, r: 11.34, flip: true,  phase: 1.1, roof: true,  sortY: 12.6 },
  { type: 'espadachin', team: 'blue', c: 1.75, r: 6.32,  flip: false, phase: 2.6, roof: true,  sortY: 7.35 },
  { type: 'arquero',    team: 'blue', c: 8.15, r: 6.65,  flip: true,  phase: 0.7, roof: false },
  { type: 'curandero',  team: 'blue', c: 4.28, r: 13.55, flip: false, phase: 1.4, roof: false }
];

// Arboledas variadas (idx 0,1 = pinos 192x256, idx 2,3 = frondosos/robles 192x192)
// Todos los troncos bien metidos sobre hierba firme, nunca rozando el agua
const TREES = [
  // Terraza noreste (punto 1: árbol frondoso limpio sobre la ciudadela)
  { c: 8.25, r: 1.85, idx: 2, scale: 1.04, flip: false },
  // Bosque noroeste (bien apoyado en r=2..3)
  { c: 0.78, r: 2.55, idx: 0, scale: 1.10, flip: false },
  { c: 1.45, r: 2.38, idx: 3, scale: 0.94, flip: true },
  { c: 1.52, r: 2.98, idx: 2, scale: 1.02, flip: false },
  { c: 1.08, r: 3.30, idx: 1, scale: 0.98, flip: true },
  // Lado este
  { c: 9.35, r: 5.55, idx: 1, scale: 1.18, flip: false },
  { c: 9.95, r: 6.75, idx: 2, scale: 0.96, flip: true },
  // Borde oeste
  { c: 0.68, r: 6.75, idx: 1, scale: 1.06, flip: false },
  // Meseta central izquierda (árboles variados en los distintos escalones)
  { c: 0.75, r: 8.45, idx: 0, scale: 1.12, flip: true },
  { c: 1.65, r: 8.35, idx: 3, scale: 0.96, flip: false },
  { c: 2.55, r: 8.55, idx: 2, scale: 1.02, flip: false },
  { c: 3.45, r: 8.40, idx: 3, scale: 0.92, flip: true },
  { c: 4.55, r: 8.65, idx: 0, scale: 1.04, flip: false },
  { c: 0.85, r: 10.35, idx: 2, scale: 1.00, flip: false },
  { c: 1.65, r: 10.65, idx: 1, scale: 0.94, flip: true },
  { c: 2.75, r: 10.15, idx: 3, scale: 0.90, flip: false },
  // Pradera central (c=5.2, r=5.0)
  { c: 5.25, r: 5.05, idx: 3, scale: 0.92, flip: false },
  // Arboleda junto al leñador (metida hacia el interior de la costa oeste)
  { c: 1.68, r: 14.05, idx: 2, scale: 1.06, flip: false },
  { c: 2.18, r: 14.12, idx: 0, scale: 1.02, flip: true },
  { c: 1.92, r: 14.65, idx: 1, scale: 0.90, flip: false },
  { c: 2.62, r: 14.42, idx: 3, scale: 0.92, flip: true },
  // Sur y península (bien adentro de la costa)
  { c: 3.78, r: 16.72, idx: 1, scale: 1.00, flip: false },
  { c: 6.12, r: 16.35, idx: 3, scale: 0.94, flip: true },
  { c: 9.05, r: 17.32, idx: 2, scale: 0.92, flip: false }
];

const BUSHES = [
  // Zona noroeste
  { c: 1.65, r: 3.55, type: 'bush4', scale: 0.88 },
  { c: 0.45, r: 3.25, type: 'bush1', scale: 0.80 },
  { c: 8.45, r: 8.45, type: 'bush3', scale: 0.78 },
  // Ciudadela norte
  { c: 2.65, r: 2.35, type: 'bush1', scale: 0.88 },
  { c: 3.15, r: 1.45, type: 'bush4', scale: 0.72 },
  { c: 6.85, r: 1.45, type: 'bush3', scale: 0.74 },
  { c: 7.55, r: 2.15, type: 'bush2', scale: 0.90 },
  { c: 8.45, r: 1.65, type: 'bush1', scale: 0.78 },
  // Pradera central (r=4..7)
  { c: 2.55, r: 4.45, type: 'bush3', scale: 0.78 },
  { c: 4.55, r: 5.35, type: 'bush4', scale: 0.88 },
  { c: 5.85, r: 4.65, type: 'bush1', scale: 0.74 },
  { c: 6.45, r: 5.45, type: 'bush2', scale: 0.82 },
  { c: 8.65, r: 4.55, type: 'bush4', scale: 0.80 },
  { c: 3.45, r: 6.65, type: 'bush2', scale: 0.78 },
  { c: 5.45, r: 6.95, type: 'bush3', scale: 0.74 },
  { c: 8.25, r: 6.95, type: 'bush1', scale: 0.86 },
  { c: 10.15, r: 5.85, type: 'bush3', scale: 0.76 },
  // Meseta oeste y escalones
  { c: 1.15, r: 8.85, type: 'bush2', scale: 0.76 },
  { c: 2.85, r: 8.95, type: 'bush1', scale: 0.74 },
  { c: 4.75, r: 9.75, type: 'bush2', scale: 0.74 },
  { c: 0.42, r: 11.12, type: 'bush1', scale: 0.80 },
  { c: 2.35, r: 10.82, type: 'bush4', scale: 0.78 },
  // Promontorio este
  { c: 8.45, r: 11.45, type: 'bush3', scale: 0.74 },
  { c: 10.15, r: 12.15, type: 'bush2', scale: 0.82 },
  // Aldea sur, pradera y salientes
  { c: 1.55, r: 13.45, type: 'bush3', scale: 0.76 },
  { c: 5.35, r: 12.95, type: 'bush1', scale: 0.76 },
  { c: 10.45, r: 14.55, type: 'bush4', scale: 0.86 },
  { c: 4.75, r: 15.65, type: 'bush3', scale: 0.88 },
  { c: 5.45, r: 14.95, type: 'bush2', scale: 0.74 },
  { c: 7.35, r: 15.15, type: 'bush1', scale: 0.84 },
  { c: 4.15, r: 17.35, type: 'bush4', scale: 0.78 },
  { c: 5.85, r: 17.15, type: 'bush1', scale: 0.74 },
  { c: 8.65, r: 17.55, type: 'bush2', scale: 0.78 }
];

// Matas de hierba y florecillas pixel-art distribuidas por las praderas y mesetas
const GRASS_TUFTS = [
  // Ciudadela norte
  { c: 2.35, r: 1.55, flower: '#fef08a' }, { c: 3.75, r: 2.35 }, { c: 6.15, r: 2.45, flower: '#ffffff' },
  { c: 7.65, r: 1.65 }, { c: 8.85, r: 1.85, flower: '#fef08a' },
  // Pradera central (r=4..7)
  { c: 1.85, r: 4.45 }, { c: 3.45, r: 4.35, flower: '#ffffff' }, { c: 4.85, r: 4.45 },
  { c: 6.75, r: 4.35, flower: '#fef08a' }, { c: 7.85, r: 4.75 }, { c: 9.25, r: 4.45 },
  { c: 4.15, r: 5.85 }, { c: 5.65, r: 5.75, flower: '#ffffff' }, { c: 7.45, r: 5.85 },
  { c: 8.65, r: 5.65, flower: '#fef08a' }, { c: 2.75, r: 6.85 }, { c: 4.45, r: 6.45 },
  { c: 6.15, r: 6.55, flower: '#ffffff' }, { c: 7.25, r: 7.45 }, { c: 9.65, r: 7.35 },
  { c: 3.65, r: 7.45, flower: '#fef08a' }, { c: 5.15, r: 7.55 },
  // Meseta central oeste
  { c: 1.85, r: 8.65 }, { c: 3.85, r: 8.65, flower: '#ffffff' }, { c: 5.35, r: 8.65 },
  { c: 4.15, r: 9.45 }, { c: 0.95, r: 10.95 },
  // Pasillo central y zona este
  { c: 6.25, r: 10.85 }, { c: 5.65, r: 11.45, flower: '#ffffff' }, { c: 6.95, r: 11.15 },
  { c: 8.65, r: 12.45, flower: '#fef08a' }, { c: 9.85, r: 11.45 },
  // Aldea sur y península
  { c: 2.15, r: 12.85 }, { c: 4.85, r: 12.45, flower: '#ffffff' }, { c: 5.95, r: 13.45 },
  { c: 6.85, r: 13.35, flower: '#fef08a' }, { c: 4.55, r: 14.35 }, { c: 5.65, r: 14.15 },
  { c: 7.65, r: 14.75, flower: '#ffffff' }, { c: 3.65, r: 15.85 }, { c: 5.35, r: 16.45, flower: '#fef08a' },
  { c: 4.45, r: 17.05 }, { c: 5.65, r: 17.55, flower: '#ffffff' }, { c: 9.55, r: 17.55 }
];

const ROCKS = [
  { c: 0.55, r: 3.75, idx: 0, scale: 0.66 },
  { c: 2.55, r: 15.65, idx: 3, scale: 0.64 },
  { c: 6.25, r: 17.45, idx: 0, scale: 0.68 }
];

const RESOURCES = [
  { kind: 'stump', c: 2.25, r: 14.92 },
  { kind: 'wood',  c: 2.75, r: 15.10 },
  { kind: 'gold',  c: 8.45, r: 13.78 },
  // Rebaño de ovejas en la pradera sur y centro (mezclando idle y pastando hierba)
  { kind: 'sheep', grass: true,  c: 4.05, r: 15.85, flip: false, phase: 0.3 },
  { kind: 'sheep', grass: false, c: 4.75, r: 16.35, flip: true,  phase: 1.8 },
  { kind: 'sheep', grass: true,  c: 5.65, r: 15.95, flip: false, phase: 3.2 },
  { kind: 'sheep', grass: false, c: 4.95, r: 17.05, flip: false, phase: 4.5 },
  { kind: 'sheep', grass: true,  c: 5.55, r: 16.75, flip: true,  phase: 2.1 },
  { kind: 'sheep', grass: true,  c: 4.45, r: 14.05, flip: false, phase: 0.9 },
  { kind: 'sheep', grass: false, c: 5.25, r: 13.85, flip: true,  phase: 2.8 }
];

// Peones trabajando: leñador en el bosque, minero visible y constructores
const WORKERS = [
  { action: 'axe',     c: 2.38, r: 15.05, flip: false, phase: 0.0 },
  { action: 'hammer',  c: 7.12, r: 14.70, flip: true,  phase: 1.3 },
  { action: 'pickaxe', c: 7.88, r: 13.78, flip: false, phase: 2.5 },
  { action: 'hammer',  c: 4.15, r: 12.75, flip: true,  phase: 0.8 }
];

// Patrullas vivas respetando niveles, acantilados y rampas
const PATROLS = [
  // 0. Guardia patrullando frente al Castillo (de izquierda a derecha en la terraza superior)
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
  // 1. Peón llevando carne desde el rebaño de ovejas hacia la casa de la aldea sur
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
  // 2. Patrulla de la aldea sur (100% en nivel 0)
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
  // 3. Lancero que sube y baja por la RAMPA CENTRAL (c=6, r=8..9) entrando por su base este (c=7.18, r=9.22)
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
  // 4. Espadachín que sube y baja por la RAMPA ESTE (c=7, r=11..12) entrando por su base oeste (c=6.75, r=12.45)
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
  // 5. Arquero patrullando despacio en el acantilado a la izquierda de la iglesia (nivel 1, c=0..1, r=11)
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

const WATER_PROPS = [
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

// Sistema semi-aleatorio de nubes flotando sobre la isla (evitando la banda del Clash y título: yNorm 0.11..0.41)
function pickCloudBandY(slot) {
  if (slot === 0) return 0.03 + Math.random() * 0.07;
  if (slot === 1) return 0.42 + Math.random() * 0.13;
  if (slot === 2) return 0.57 + Math.random() * 0.14;
  if (slot === 3) return 0.74 + Math.random() * 0.11;
  return 0.87 + Math.random() * 0.09;
}

const cloudSystem = {
  initialized: false,
  items: []
};

function ensureCloudSystem(w) {
  if (cloudSystem.initialized) return;
  cloudSystem.initialized = true;
  cloudSystem.items = [];
  for (let i = 0; i < 5; i++) {
    cloudSystem.items.push({
      slot: i,
      idx: i % 3,
      x: (i / 5) * (w + 180) - 90 + (Math.random() - 0.5) * 60,
      yNorm: pickCloudBandY(i),
      scale: 0.26 + Math.random() * 0.13,
      speed: 6.5 + Math.random() * 6.5,
      alpha: i === 2 ? 0.26 + Math.random() * 0.10 : 0.38 + Math.random() * 0.14
    });
  }
}

const cloudShadowCache = new Map();

function getCloudShadowSprite(src, img) {
  if (cloudShadowCache.has(src)) return cloudShadowCache.get(src);
  const off = document.createElement('canvas');
  off.width = img.naturalWidth || 576;
  off.height = img.naturalHeight || 256;
  const octx = off.getContext('2d');
  octx.drawImage(img, 0, 0);
  octx.globalCompositeOperation = 'source-in';
  octx.fillStyle = '#0a2228';
  octx.fillRect(0, 0, off.width, off.height);
  cloudShadowCache.set(src, off);
  return off;
}

function updateAndDrawClouds(ctx, w, h, dt) {
  ensureCloudSystem(w);

  for (const cl of cloudSystem.items) {
    const src = TERRAIN_SPRITES.clouds[cl.idx % TERRAIN_SPRITES.clouds.length];
    const img = getSprite(src);
    const cw = 576 * cl.scale;
    const ch = 256 * cl.scale;

    cl.x += cl.speed * dt;
    if (cl.x - cw * 0.55 > w) {
      cl.idx = Math.floor(Math.random() * TERRAIN_SPRITES.clouds.length);
      cl.scale = 0.26 + Math.random() * 0.13;
      cl.speed = 6.5 + Math.random() * 6.5;
      cl.yNorm = pickCloudBandY(cl.slot);
      cl.alpha = cl.slot === 2 ? 0.24 + Math.random() * 0.10 : 0.36 + Math.random() * 0.16;
      cl.x = -576 * cl.scale * 0.65 - Math.random() * 60;
    }

    if (!img) continue;
    const cy = cl.yNorm * h;
    const shadowImg = getCloudShadowSprite(src, img);

    ctx.save();
    ctx.globalAlpha = cl.alpha * 0.34;
    const sw = cw * 0.94;
    const sh = ch * 0.94;
    ctx.drawImage(shadowImg, cl.x - sw / 2 + 16, cy - sh / 2 + 24, sw, sh);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = cl.alpha;
    ctx.drawImage(img, cl.x - cw / 2, cy - ch / 2, cw, ch);
    ctx.restore();
  }
}

function drawTile(ctx, sheet, srcCol, srcRow, dx, dy, tw, th) {
  ctx.drawImage(
    sheet,
    srcCol * SRC_TILE,
    srcRow * SRC_TILE,
    SRC_TILE,
    SRC_TILE,
    Math.floor(dx),
    Math.floor(dy),
    Math.ceil(tw) + 0.5,
    Math.ceil(th) + 0.5
  );
}

function drawOrganicLandMask(ctx, sheet, tw, th) {
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (LAND_MASK[r][c] !== '1') continue;
      const up = isLand(c, r - 1);
      const down = isLand(c, r + 1);
      const left = isLand(c - 1, r);
      const right = isLand(c + 1, r);

      let sc = 1;
      if (!left && !right) sc = 3;
      else if (!left) sc = 0;
      else if (!right) sc = 2;

      let sr = 1;
      if (!up && !down) sr = 3;
      else if (!up) sr = 0;
      else if (!down) sr = 2;

      drawTile(ctx, sheet, sc, sr, c * tw, r * th, tw, th);
    }
  }
}

function drawElevatedMask(ctx, sheet, mask, tw, th) {
  // 1. Dibujar primero las caras de acantilado, extendiéndolas ligeramente bajo la hierba
  //    elevada adyacente para que no quede ningún hueco vacío en las uniones escalonadas.
  for (let r = 0; r < GRID_ROWS - 1; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (mask[r][c] !== '1' || mask[r + 1][c] === '1') continue;
      const leftHasCliff = isMaskSet(mask, c - 1, r) && !isMaskSet(mask, c - 1, r + 1);
      const rightHasCliff = isMaskSet(mask, c + 1, r) && !isMaskSet(mask, c + 1, r + 1);
      const leftHasGrass = isMaskSet(mask, c - 1, r + 1);
      const rightHasGrass = isMaskSet(mask, c + 1, r + 1);
      const leftSolid = leftHasCliff || leftHasGrass;
      const rightSolid = rightHasCliff || rightHasGrass;

      let sc = 6;
      if (!leftSolid && !rightSolid) sc = 8;
      else if (!leftSolid) sc = 5;
      else if (!rightSolid) sc = 7;

      const padL = leftHasGrass ? tw * 0.16 : 0;
      const padR = rightHasGrass ? tw * 0.16 : 0;
      drawTile(ctx, sheet, sc, 4, c * tw - padL, (r + 1) * th, tw + padL + padR, th);
    }
  }

  // 2. Dibujar encima la superficie verde de la meseta (sin relleno cuadrado detrás de esquinas)
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (mask[r][c] !== '1') continue;
      const up = isMaskSet(mask, c, r - 1);
      const down = isMaskSet(mask, c, r + 1);
      const left = isMaskSet(mask, c - 1, r);
      const right = isMaskSet(mask, c + 1, r);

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

function drawElevatedRect(ctx, sheet, rect, tw, th) {
  const { c, r, w, h, bleedLeft, bleedRight } = rect;

  // 1. Parte superior de la meseta (rectángulo limpio para bordes perfectos de tilemap_1)
  for (let dr = 0; dr < h; dr++) {
    for (let dc = 0; dc < w; dc++) {
      let sc = 6;
      if (w === 1 && !bleedLeft && !bleedRight) sc = 8;
      else if (dc === 0 && !bleedLeft) sc = 5;
      else if (dc === w - 1 && !bleedRight) sc = 7;

      let sr = 1;
      if (h === 1) sr = 3;
      else if (dr === 0) sr = 0;
      else if (dr === h - 1) sr = 2;

      drawTile(ctx, sheet, sc, sr, (c + dc) * tw, (r + dr) * th, tw, th);
    }
  }

  // 2. Cara frontal de acantilado de piedra justo debajo
  for (let dc = 0; dc < w; dc++) {
    let sc = 6;
    if (w === 1 && !bleedLeft && !bleedRight) sc = 8;
    else if (dc === 0 && !bleedLeft) sc = 5;
    else if (dc === w - 1 && !bleedRight) sc = 7;
    drawTile(ctx, sheet, sc, 4, (c + dc) * tw, (r + h) * th, tw, th);
  }
}

function drawGrassTufts(ctx, tw, th) {
  ctx.save();
  for (const g of GRASS_TUFTS) {
    const x = Math.round(g.c * tw);
    const y = Math.round(g.r * th);
    // Sombra base sutil
    ctx.fillStyle = '#3b6e3c';
    ctx.fillRect(x - 4, y + 1, 9, 2);
    // 3 briznas pixel-art estilo Tiny Swords
    ctx.fillStyle = '#4f8f44';
    ctx.fillRect(x - 4, y - 3, 2, 4);
    ctx.fillRect(x - 1, y - 5, 2, 6);
    ctx.fillRect(x + 2, y - 3, 2, 4);
    // Puntas iluminadas
    ctx.fillStyle = '#8ad15e';
    ctx.fillRect(x - 4, y - 4, 2, 2);
    ctx.fillRect(x - 1, y - 6, 2, 2);
    ctx.fillRect(x + 2, y - 4, 2, 2);
    // Florecilla opcional
    if (g.flower) {
      ctx.fillStyle = g.flower;
      ctx.fillRect(x + 4, y - 4, 2, 2);
    }
  }
  ctx.restore();
}

function getOrBakeHomeTerrain(w, h, dpr, showStaticProps = true) {
  const spriteVer = getSpriteLoadVersion();
  const scaleDpr = Math.min(2, Math.max(1, dpr));
  const key = `${Math.round(w)}x${Math.round(h)}|${spriteVer}|${scaleDpr}|${showStaticProps ? 1 : 0}`;
  if (homeTerrainCache.canvas && homeTerrainCache.key === key) {
    return homeTerrainCache.canvas;
  }

  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(w * scaleDpr));
  off.height = Math.max(1, Math.round(h * scaleDpr));
  const octx = off.getContext('2d');
  octx.scale(scaleDpr, scaleDpr);
  octx.imageSmoothingEnabled = false;

  const tw = w / GRID_COLS;
  const th = h / GRID_ROWS;
  const sheet = getSprite(TERRAIN_SPRITES.tilemaps.pradera);

  if (sheet) {
    drawOrganicLandMask(octx, sheet, tw, th);

    for (const rect of ELEVATED_RECTS) {
      drawElevatedRect(octx, sheet, rect, tw, th);
    }
    drawElevatedMask(octx, sheet, MID_HILL_L1_MASK, tw, th);
    drawElevatedRect(octx, sheet, MID_HILL_L2_RECT, tw, th);

    for (const rm of RAMPS) {
      const sc = rm.side === 'left' ? 0 : 3;
      // Encajar la rampa ligeramente contra la meseta para cerrar el margen transparente del borde
      const tuckX = rm.side === 'left' ? tw * 0.14 : -tw * 0.14;
      drawTile(octx, sheet, sc, 4, rm.c * tw + tuckX, rm.r * th, tw, th);
      drawTile(octx, sheet, sc, 5, rm.c * tw + tuckX, (rm.r + 1) * th, tw, th);
    }
  } else {
    octx.fillStyle = '#74b857';
    octx.fillRect(tw, th * 2, tw * 9, th * 13);
  }

  if (showStaticProps) {
    drawGrassTufts(octx, tw, th);

    for (const r of ROCKS) {
      const img = getSprite(TERRAIN_SPRITES.rocks[r.idx % TERRAIN_SPRITES.rocks.length]);
      if (!img) continue;
      const size = tw * (r.scale || 0.68);
      octx.drawImage(img, r.c * tw - size / 2, r.r * th - size / 2, size, size);
    }

    for (const res of RESOURCES) {
      if (res.kind === 'stump') {
        const img = getSprite(TERRAIN_SPRITES.stump1);
        if (img) {
          const sw = tw * 0.95;
          const sh = sw * (256 / 192);
          octx.drawImage(img, res.c * tw - sw / 2, res.r * th - sh * 0.72, sw, sh);
        }
      } else if (res.kind === 'wood') {
        const img = getSprite(TERRAIN_SPRITES.woodPile);
        if (img) {
          const s = tw * 0.84;
          octx.drawImage(img, res.c * tw - s / 2, res.r * th - s / 2, s, s);
        }
      } else if (res.kind === 'gold') {
        const img = getSprite(TERRAIN_SPRITES.goldStone);
        if (img) {
          const s = tw * 1.12;
          octx.drawImage(img, res.c * tw - s / 2, res.r * th - s / 2, s, s);
        }
      }
    }
  }

  homeTerrainCache.canvas = off;
  homeTerrainCache.key = key;
  return off;
}

function updatePatrols(dt) {
  for (const p of PATROLS) {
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
      if (to.noPause) {
        p.pauseTimer = 0;
        p.moving = true;
      } else {
        p.pauseTimer = p.pauseDur;
        p.moving = false;
      }
    } else {
      p.x = from.c + (to.c - from.c) * p.segT;
      p.y = from.r + (to.r - from.r) * p.segT;
      if (Math.abs(to.c - from.c) > 0.05) {
        p.flipX = to.c < from.c;
      }
    }
  }
}

// Precalcular los tiles de costa una sola vez para drawWaterFoam()
const COAST_TILES = [];
for (let r = 0; r < GRID_ROWS; r++) {
  for (let c = 0; c < GRID_COLS; c++) {
    if (LAND_MASK[r][c] !== '1') continue;
    if (
      !isLand(c, r - 1) ||
      !isLand(c, r + 1) ||
      !isLand(c - 1, r) ||
      !isLand(c + 1, r) ||
      !isLand(c - 1, r - 1) ||
      !isLand(c + 1, r - 1) ||
      !isLand(c - 1, r + 1) ||
      !isLand(c + 1, r + 1)
    ) {
      COAST_TILES.push({ c, r });
    }
  }
}

function drawWaterFoam(ctx, foamImg, tw, th, t) {
  if (!foamImg) return;
  const frame = Math.floor(t * 9) % 16;
  const sx = frame * 192;
  // water_foam.png usa frames de 192x192 sobre tiles de 64x64 (escala nativa 3:1)
  const foamW = tw * 3.05;
  const foamH = th * 3.05;

  for (const tile of COAST_TILES) {
    const cx = (tile.c + 0.5) * tw;
    const cy = (tile.r + 0.5) * th;
    ctx.drawImage(foamImg, sx, 0, 192, 192, cx - foamW / 2, cy - foamH / 2, foamW, foamH);
  }
}

export function renderHomeScene(ctx, canvas, timeSec, dt, options = {}) {
  if (!ctx || !canvas) return;
  const showEntities = options.showEntities !== false;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || canvas.width / dpr;
  const h = canvas.clientHeight || canvas.height / dpr;
  if (w <= 0 || h <= 0) return;

  if (showEntities) updatePatrols(dt);

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const tw = w / GRID_COLS;
  const th = h / GRID_ROWS;

  // 1. Océano base Tiny Swords
  const waterImg = getSprite(TERRAIN_SPRITES.waterBg);
  if (waterImg) {
    if (!waterPattern || waterPatternCtx !== ctx) {
      waterPattern = ctx.createPattern(waterImg, 'repeat');
      waterPatternCtx = ctx;
    }
    ctx.fillStyle = waterPattern || '#47aba9';
  } else {
    ctx.fillStyle = '#47aba9';
  }
  ctx.fillRect(0, 0, w, h);

  // 2. Espuma animada abrazando cada cala y cabo de la costa
  drawWaterFoam(ctx, getSprite(TERRAIN_SPRITES.waterFoam), tw, th, timeSec);

  // 3. Terreno horneado (costa orgánica, mesetas limpias, rampas y rocas)
  const terrain = getOrBakeHomeTerrain(w, h, dpr, showEntities);
  ctx.drawImage(terrain, 0, 0, w, h);

  if (showEntities) {
    // 4. Rocas acuáticas animadas y patitos de goma flotando
    for (const wp of WATER_PROPS) {
      const x = wp.c * tw;
      const y = wp.r * th;
      if (wp.kind === 'rock') {
        const img = getSprite(TERRAIN_SPRITES.waterRocks[wp.idx % TERRAIN_SPRITES.waterRocks.length]);
        if (!img) continue;
        const frame = Math.floor(timeSec * 8 + wp.r) % 16;
        const size = tw * 0.88;
        ctx.drawImage(img, frame * 64, 0, 64, 64, x - size / 2, y - size / 2, size, size);
      } else if (wp.kind === 'duck') {
        const img = getSprite(TERRAIN_SPRITES.rubberDuck);
        if (!img) continue;
        const frame = Math.floor(timeSec * 4.5 + wp.c) % 3;
        const bob = Math.sin(timeSec * 2.6 + wp.c) * 2;
        const size = tw * 0.56;
        ctx.save();
        ctx.translate(x, y + bob);
        if (wp.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, frame * 32, 0, 32, 32, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }

    // 5. Cola Y-sorted para profundidad 2.5D real
    const drawables = [];

    // Edificios con relación de aspecto 1:1 nativa
    for (const b of BUILDINGS) {
      const img = getSprite(b.sprite);
      if (!img || !img.naturalWidth) continue;
      const bw = b.bw * tw;
      const bh = bw * (img.naturalHeight / img.naturalWidth);
      const bx = b.c * tw;
      const by = b.r * th;

      drawables.push({
        y: by + bh * 0.32,
        draw: () => {
          ctx.fillStyle = 'rgba(18, 30, 22, 0.24)';
          ctx.beginPath();
          ctx.ellipse(bx, by + bh * 0.36, bw * 0.44, bh * 0.13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(img, bx - bw / 2, by - bh / 2, bw, bh);
        }
      });
    }

    // Guardias en tejados (castillo, torre, cuartel) y junto a arquería
    for (const st of STATIC_TROOPS) {
      drawables.push({
        y: (st.sortY || st.r) * th,
        draw: () => {
          const spec = getUnitSheetSpec(st.type, st.team);
          if (!spec) return;
          const img = getSprite(spec.idle.src);
          if (!img) return;
          const frame = Math.floor(timeSec * 8 + st.phase) % spec.idle.frames;
          const size = tw * (st.roof ? 1.18 : 1.48);
          const x = st.c * tw;
          const y = st.r * th;
          if (!st.roof) {
            ctx.fillStyle = 'rgba(15, 25, 20, 0.28)';
            ctx.beginPath();
            ctx.ellipse(x, y + 2, tw * 0.24, th * 0.08, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          drawSpriteFrame(ctx, img, frame, spec.frameSize, x, y - size * 0.16, size, size, st.flip);
        }
      });
    }

    // Árboles mecidos por el viento (soporta 192x256 para tree1/2 y 192x192 para tree3/4)
    for (const tr of TREES) {
      drawables.push({
        y: tr.r * th,
        draw: () => {
          const img = getSprite(TERRAIN_SPRITES.trees[tr.idx % TERRAIN_SPRITES.trees.length]);
          if (!img || !img.naturalHeight) return;
          const frameH = img.naturalHeight;
          const frame = Math.floor(timeSec * 6.5 + tr.c * 1.7 + tr.r) % 8;
          const sizeW = tw * 1.38 * (tr.scale || 1);
          const sizeH = sizeW * (frameH / 192);
          ctx.save();
          ctx.translate(tr.c * tw, tr.r * th);
          if (tr.flip) ctx.scale(-1, 1);
          ctx.drawImage(img, frame * 192, 0, 192, frameH, -sizeW / 2, -sizeH * 0.78, sizeW, sizeH);
          ctx.restore();
        }
      });
    }

    // Arbustos animados (bush1..bush4)
    for (const bu of BUSHES) {
      drawables.push({
        y: bu.r * th,
        draw: () => {
          const img = getSprite(TERRAIN_SPRITES[bu.type]);
          if (!img) return;
          const frame = Math.floor(timeSec * 6 + bu.c) % 8;
          const size = tw * 0.94 * (bu.scale || 1);
          ctx.drawImage(img, frame * 128, 0, 128, 128, bu.c * tw - size / 2, bu.r * th - size * 0.62, size, size);
        }
      });
    }

    // Ovejas pastando (idle y comiendo hierba)
    for (const res of RESOURCES) {
      if (res.kind !== 'sheep') continue;
      drawables.push({
        y: res.r * th,
        draw: () => {
          const src = res.grass ? TERRAIN_SPRITES.sheepGrass : TERRAIN_SPRITES.sheepIdle;
          const img = getSprite(src);
          if (!img) return;
          const totalFrames = res.grass ? 12 : 6;
          const frame = Math.floor(timeSec * 6 + res.phase) % totalFrames;
          const size = tw * 0.9;
          drawSpriteFrame(ctx, img, frame, 128, res.c * tw, res.r * th - size * 0.16, size, size, res.flip);
        }
      });
    }

    // Peones trabajando (hacha, martillo y pico)
    for (const wk of WORKERS) {
      drawables.push({
        y: wk.r * th,
        draw: () => {
          const src = PAWN_WORK_SPRITES[wk.action];
          const img = getSprite(src);
          if (!img) return;
          const frames = wk.action === 'hammer' ? 3 : 6;
          const frame = Math.floor(timeSec * 8 + wk.phase) % frames;
          const size = tw * 1.46;
          const x = wk.c * tw;
          const y = wk.r * th;
          ctx.fillStyle = 'rgba(15, 25, 20, 0.25)';
          ctx.beginPath();
          ctx.ellipse(x, y + 2, tw * 0.24, th * 0.08, 0, 0, Math.PI * 2);
          ctx.fill();
          drawSpriteFrame(ctx, img, frame, 192, x, y - size * 0.15, size, size, wk.flip);
        }
      });
    }

    // Patrullas respetando niveles y usando las rampas (incluye peón con carne)
    for (const p of PATROLS) {
      drawables.push({
        y: p.y * th,
        draw: () => {
          const x = p.x * tw;
          const y = p.y * th;

          if (p.pawnMeat) {
            const src = p.moving ? PAWN_WORK_SPRITES.meatRun : PAWN_WORK_SPRITES.meatIdle;
            const img = getSprite(src);
            if (!img) return;
            const frames = p.moving ? 6 : 8;
            const frame = Math.floor(timeSec * (p.moving ? 9 : 7)) % frames;
            const size = tw * 1.46;
            ctx.fillStyle = 'rgba(15, 25, 20, 0.25)';
            ctx.beginPath();
            ctx.ellipse(x, y + 2, tw * 0.24, th * 0.08, 0, 0, Math.PI * 2);
            ctx.fill();
            drawSpriteFrame(ctx, img, frame, 192, x, y - size * 0.15, size, size, p.flipX);
            return;
          }

          const spec = getUnitSheetSpec(p.type, p.team);
          if (!spec) return;
          const clip = p.moving ? spec.run : spec.idle;
          const img = getSprite(clip.src);
          if (!img) return;
          const fps = p.moving ? 10 : 8;
          const frame = Math.floor(timeSec * fps) % clip.frames;
          const scale = spec.frameSize === 320 ? 2.25 : 1.5;
          const size = tw * scale;
          ctx.fillStyle = 'rgba(15, 25, 20, 0.28)';
          ctx.beginPath();
          ctx.ellipse(x, y + 2, tw * 0.26, th * 0.08, 0, 0, Math.PI * 2);
          ctx.fill();
          drawSpriteFrame(ctx, img, frame, spec.frameSize, x, y - tw * 0.24, size, size, p.flipX);
        }
      });
    }

    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();
  }

  // 6. Nubes semi-aleatorias con sombras exactas
  updateAndDrawClouds(ctx, w, h, dt);

  ctx.restore();
}
