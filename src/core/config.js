// =========================================================================
// VERTICAL WORLD CONSTANTS, TACTICAL MAPS, UNITS & SYNERGIES
// =========================================================================

export const WORLD_W = 450;
export const WORLD_H = 700;
export const ARENA_LEFT = 22;
export const ARENA_RIGHT = 428;
export const ARENA_TOP = 32;
export const ARENA_BOTTOM = 668;
export const MAX_UNITS_PER_TEAM = 25;
export const SKIRMISH_MAX_UNITS_PER_TEAM = 12;
export const SKIRMISH_MAX_GOLD = 18;
export const SKIRMISH_SUDDEN_DEATH_TIME = 90;
export const SKIRMISH_BANNER_RANGE = 135;
export const SKIRMISH_BANNER_DMG = 10;
export const SKIRMISH_BANNER_RATE = 0.75;
export const INITIAL_GOLD = 14;
export const BANNER_MAX_HP = 420;

/**
 * Active unit cap per team for the current mode.
 * Skirmish/1v1 uses a tighter tactical cap (12) for readability; Defense keeps 25.
 * @param {import('./types.js').GameState | null | undefined} state
 */
export function getMaxUnitsPerTeam(state) {
  return state?.gameMode === 'defense' ? MAX_UNITS_PER_TEAM : SKIRMISH_MAX_UNITS_PER_TEAM;
}

// Geometry for "Two Bridges" (widened to 84px for 3-abreast melee clashes)
export const RIVER_TOP = 322;
export const RIVER_BOTTOM = 378;
export const RIVER_CENTER = 350;
export const BRIDGES = [
  { xMin: 75, xMax: 159, xCenter: 117 },
  { xMin: 291, xMax: 375, xCenter: 333 }
];

// Geometry for "Central Hill" (exact 180° rotational symmetry, widened 56x66 ramps)
export const HILL = {
  xMin: 122, xMax: 328, yMin: 255, yMax: 445,
  ramps: [
    // Lower-left ramp
    { xMin: 82, xMax: 138, yMin: 363, yMax: 429, outX: 70, inX: 148, yCenter: 396 },
    // Upper-right ramp (180° symmetric)
    { xMin: 312, xMax: 368, yMin: 271, yMax: 337, outX: 380, inX: 302, yCenter: 304 }
  ]
};

// Definitions for the 5 Skirmish / 1v1 maps (all 180° rotationally symmetric around 225, 350; NO troop roads)
/** @type {Record<import('./types.js').MapKey, import('./types.js').MapDef>} */
export const MAPS = {
  pradera: {
    name: 'Pradera del Alba',
    icon: './assets/ui/maps/map_pradera.png',
    legend: 'Pradera: Campo abierto con arboledas · Árboles = cobertura (-30% flechas, +15% alcance Arquero).',
    framing: 'biome',
    hasPaths: false,
    rocks: [],
    bushes: [],
    lakes: [],
    muds: []
  },
  puentes: {
    name: 'Río Quebrado',
    icon: './assets/ui/maps/map_puentes.png',
    legend: 'Río Quebrado: Tropas cruzan los 2 puentes; flechas, magia y Asesinos cruzan el río.',
    framing: 'biome',
    hasPaths: false,
    rocks: [],
    bushes: [],
    lakes: [],
    muds: []
  },
  bosque: {
    name: 'Bosque Profundo',
    icon: './assets/ui/maps/map_bosque.png',
    legend: 'Bosque Profundo: Arbustos = sigilo · Árboles y rocas cubren de flechas.',
    framing: 'biome',
    hasPaths: false,
    rocks: [
      { x: 146, y: 248, r: 22 },
      { x: 304, y: 452, r: 22 },
      { x: 298, y: 316, r: 18 },
      { x: 152, y: 384, r: 18 }
    ],
    bushes: [
      { x: 96, y: 318, r: 32 },
      { x: 354, y: 382, r: 32 },
      { x: 328, y: 240, r: 32 },
      { x: 122, y: 460, r: 32 },
      { x: 96, y: 422, r: 26 },
      { x: 354, y: 278, r: 26 }
    ],
    lakes: [],
    muds: []
  },
  colina: {
    name: 'Riscos Gemelos',
    icon: './assets/ui/maps/map_colina.png',
    legend: 'Riscos Gemelos: Riscos elevados dan +20% alcance · Árboles y rocas dan cobertura.',
    framing: 'biome',
    hasPaths: false,
    rocks: [],
    bushes: [],
    lakes: [],
    muds: []
  },
  ruinas: {
    name: 'Valle de los Lagos',
    icon: './assets/ui/maps/map_ruinas.png',
    legend: 'Valle de los Lagos: Los lagos bloquean el paso; flechas, magia y Asesinos cruzan el agua.',
    framing: 'biome',
    hasPaths: false,
    rocks: [
      { x: 325, y: 274, r: 20 },
      { x: 125, y: 426, r: 20 }
    ],
    bushes: [
      { x: 158, y: 382, r: 26 },
      { x: 292, y: 318, r: 26 }
    ],
    lakes: [
      { x: 108, y: 268, rx: 56, ry: 42 },
      { x: 342, y: 432, rx: 56, ry: 42 }
    ],
    muds: []
  }
};

// Explicit alias for Skirmish / 1v1 arenas
export const SKIRMISH_MAPS = MAPS;

// Wave Defense maps (Campaign & Survival / "Oleadas" style with winding roads & tactical slots)
/** @type {Record<import('./types.js').MapKey, import('./types.js').MapDef>} */
export const WAVE_MAPS = {
  pradera: { ...MAPS.pradera, hasPaths: true },
  puentes: { ...MAPS.puentes, hasPaths: true },
  bosque: { ...MAPS.bosque, hasPaths: true },
  colina: { ...MAPS.colina, hasPaths: true },
  ruinas: { ...MAPS.ruinas, hasPaths: true }
};

/**
 * Returns the active map definition for the current game mode.
 * @param {import('./types.js').MapKey} mapKey
 * @param {import('./types.js').GameMode} [gameMode]
 */
export function getMapDef(mapKey, gameMode = 'skirmish') {
  const table = gameMode === 'defense' ? WAVE_MAPS : SKIRMISH_MAPS;
  return table[mapKey] || table.pradera;
}

/** @type {Record<import('./types.js').UnitTypeId, import('./types.js').UnitDef>} */
export const UNIT_TYPES = {
  espadachin: {
    id: 'espadachin', name: 'Espadachín', cost: 1,
    hp: 65, dmg: 12, rate: 0.95, speed: 60, range: 25,
    w: 22, h: 30, icon: '⚔️', desc: 'Rápido',
    synergiesWith: ['espadachin', 'asesino']
  },
  escudero: {
    id: 'escudero', name: 'Escudero', cost: 2,
    hp: 175, dmg: 8, rate: 0.65, speed: 40, range: 25,
    w: 28, h: 30, icon: '🛡️', desc: '-50% flechas',
    synergiesWith: ['arquero', 'mago', 'curandero']
  },
  lancero: {
    id: 'lancero', name: 'Lancero', cost: 2,
    hp: 92, dmg: 14, rate: 0.8, speed: 52, range: 55,
    w: 22, h: 30, icon: '🔱', desc: 'x2 rápidos',
    synergiesWith: ['lancero']
  },
  arquero: {
    id: 'arquero', name: 'Arquero', cost: 2,
    hp: 48, dmg: 15, rate: 0.72, speed: 46, range: 240,
    w: 19, h: 26, icon: '🏹', desc: 'Distancia',
    synergiesWith: ['escudero']
  },
  mago: {
    id: 'mago', name: 'Mago', cost: 4,
    hp: 58, dmg: 22, rate: 0.5, speed: 42, range: 190,
    w: 22, h: 30, icon: '🔮', desc: 'Área 60px',
    synergiesWith: ['escudero']
  },
  asesino: {
    id: 'asesino', name: 'Asesino', cost: 3,
    hp: 54, dmg: 24, rate: 1.05, speed: 78, range: 20,
    w: 19, h: 26, icon: '🗡️', desc: 'Salta atrás',
    synergiesWith: ['espadachin']
  },
  curandero: {
    id: 'curandero', name: 'Curandero', cost: 3,
    hp: 54, dmg: 15, rate: 0.68, speed: 42, range: 160,
    w: 22, h: 30, icon: '✨', desc: 'Cura +15',
    synergiesWith: ['escudero']
  }
};

export const UNIT_ORDER = [
  'espadachin',
  'escudero',
  'lancero',
  'arquero',
  'mago',
  'asesino',
  'curandero'
];

export const SYNERGY_INFO = {
  falange: { name: 'Falange', desc: 'Arqueros +25% vel. ataque', color: 'bg-blue-600 text-white' },
  horda: { name: 'Horda', desc: 'Espadachines +25% vel.', color: 'bg-amber-600 text-white' },
  barrera: { name: 'Barrera de acero', desc: 'Lanceros empujan 15px', color: 'bg-slate-700 text-white' },
  arcano: { name: 'Círculo arcano', desc: 'Mago +40 Escudo', color: 'bg-cyan-600 text-white' },
  emboscada: { name: 'Emboscada', desc: 'Asesino 1er golpe x1.5', color: 'bg-rose-700 text-white' },
  muro: { name: 'Muro inmortal', desc: 'Curandero +30% a Escuderos', color: 'bg-emerald-600 text-white' }
};

// Winding Kingdom Rush-style enemy paths exclusive to "Defend the Tower"
export const DEFENSE_PATHS = {
  pradera: [
    [
      { x: 225, y: 112 },
      { x: 112, y: 185 },
      { x: 106, y: 266 },
      { x: 342, y: 340 },
      { x: 342, y: 422 },
      { x: 116, y: 492 },
      { x: 225, y: 585 }
    ]
  ],
  puentes: [
    [
      { x: 225, y: 112 },
      { x: 117, y: 205 },
      { x: 117, y: 350 },
      { x: 117, y: 462 },
      { x: 225, y: 585 }
    ],
    [
      { x: 225, y: 112 },
      { x: 333, y: 205 },
      { x: 333, y: 350 },
      { x: 333, y: 462 },
      { x: 225, y: 585 }
    ]
  ],
  bosque: [
    [
      { x: 225, y: 112 },
      { x: 262, y: 196 },
      { x: 132, y: 340 },
      { x: 146, y: 472 },
      { x: 225, y: 585 }
    ],
    [
      { x: 225, y: 112 },
      { x: 332, y: 230 },
      { x: 332, y: 365 },
      { x: 236, y: 482 },
      { x: 225, y: 585 }
    ]
  ],
  colina: [
    [
      { x: 225, y: 112 },
      { x: 82, y: 215 },
      { x: 72, y: 355 },
      { x: 88, y: 495 },
      { x: 225, y: 585 }
    ],
    [
      { x: 225, y: 112 },
      { x: 368, y: 215 },
      { x: 378, y: 355 },
      { x: 362, y: 495 },
      { x: 225, y: 585 }
    ]
  ],
  ruinas: [
    [
      { x: 225, y: 112 },
      { x: 215, y: 210 },
      { x: 345, y: 225 },
      { x: 225, y: 350 },
      { x: 105, y: 465 },
      { x: 225, y: 526 },
      { x: 225, y: 585 }
    ]
  ]
};

// Kingdom Rush-style tactical pads exclusive to "Defend the Tower" (Campaign)
export const DEFENSE_SLOTS = {
  pradera: [
    // East bend of the S-road (blocking + crossfire)
    { id: 'p1', x: 342, y: 418 }, { id: 'p2', x: 280, y: 432 },
    // Inside of the bend (prime spots for archers/mages)
    { id: 'p3', x: 175, y: 404 }, { id: 'p4', x: 232, y: 398 },
    { id: 'p5', x: 95, y: 416 }, { id: 'p6', x: 386, y: 454 },
    // Mid-section toward the west bend
    { id: 'p7', x: 198, y: 462 }, { id: 'p8', x: 274, y: 488 }, { id: 'p9', x: 346, y: 504 },
    // West bend (main chokepoint)
    { id: 'p10', x: 116, y: 492 }, { id: 'p11', x: 64, y: 472 },
    // Rearguard protecting the Tower entrance
    { id: 'p12', x: 84, y: 554 }, { id: 'p13', x: 156, y: 544 },
    { id: 'p14', x: 225, y: 534 }, { id: 'p15', x: 294, y: 546 }, { id: 'p16', x: 364, y: 556 }
  ],
  puentes: [
    // Left bridgehead
    { id: 'b1', x: 84, y: 416 }, { id: 'b2', x: 150, y: 416 }, { id: 'b3', x: 117, y: 466 },
    // Right bridgehead
    { id: 'b4', x: 300, y: 416 }, { id: 'b5', x: 366, y: 416 }, { id: 'b6', x: 333, y: 466 },
    // Center watching the river
    { id: 'b7', x: 198, y: 446 }, { id: 'b8', x: 252, y: 446 },
    // Second line
    { id: 'b9', x: 86, y: 518 }, { id: 'b10', x: 162, y: 518 },
    { id: 'b11', x: 288, y: 518 }, { id: 'b12', x: 364, y: 518 },
    // Rearguard
    { id: 'b13', x: 112, y: 572 }, { id: 'b14', x: 174, y: 564 },
    { id: 'b15', x: 276, y: 564 }, { id: 'b16', x: 338, y: 572 }
  ],
  bosque: [
    // Ambush inside the left bush
    { id: 'f1', x: 108, y: 438 }, { id: 'f2', x: 148, y: 462 },
    // Central frontline and right flank (around rock at 325,455)
    { id: 'f3', x: 210, y: 408 }, { id: 'f4', x: 266, y: 408 },
    { id: 'f5', x: 378, y: 422 }, { id: 'f6', x: 376, y: 492 },
    // Midline with clear firing lanes
    { id: 'f7', x: 82, y: 504 }, { id: 'f8', x: 154, y: 514 },
    { id: 'f9', x: 225, y: 478 }, { id: 'f10', x: 288, y: 514 }, { id: 'f11', x: 354, y: 524 },
    // Rearguard
    { id: 'f12', x: 108, y: 568 }, { id: 'f13', x: 170, y: 564 },
    { id: 'f14', x: 225, y: 552 }, { id: 'f15', x: 280, y: 564 }, { id: 'f16', x: 346, y: 572 }
  ],
  colina: [
    // Marksmen on the south edge of the Hill (+20% range)
    { id: 'c1', x: 175, y: 412 }, { id: 'c2', x: 275, y: 412 },
    // Guarding ramps and outer lanes
    { id: 'c3', x: 64, y: 440 }, { id: 'c4', x: 386, y: 440 },
    { id: 'c5', x: 108, y: 484 }, { id: 'c6', x: 342, y: 484 },
    // Lower base of the hill
    { id: 'c7', x: 168, y: 484 }, { id: 'c8', x: 225, y: 484 }, { id: 'c9', x: 282, y: 484 },
    { id: 'c10', x: 66, y: 522 }, { id: 'c11', x: 384, y: 522 },
    // Rearguard
    { id: 'c12', x: 120, y: 554 }, { id: 'c13', x: 176, y: 556 },
    { id: 'c14', x: 225, y: 556 }, { id: 'c15', x: 274, y: 556 }, { id: 'c16', x: 330, y: 554 }
  ],
  ruinas: [
    // Frontline between broken walls
    { id: 'r1', x: 88, y: 404 }, { id: 'r2', x: 218, y: 410 }, { id: 'r3', x: 266, y: 410 },
    { id: 'r4', x: 198, y: 462 }, { id: 'r5', x: 260, y: 474 },
    // Sheltered behind the right broken walls and flank
    { id: 'r6', x: 326, y: 496 }, { id: 'r7', x: 378, y: 492 },
    { id: 'r8', x: 172, y: 514 }, { id: 'r9', x: 232, y: 518 }, { id: 'r10', x: 292, y: 528 },
    // Rearguard around the mud pit and Tower
    { id: 'r11', x: 74, y: 528 }, { id: 'r12', x: 120, y: 566 },
    { id: 'r13', x: 178, y: 566 }, { id: 'r14', x: 272, y: 566 },
    { id: 'r15', x: 332, y: 566 }, { id: 'r16', x: 378, y: 550 }
  ]
};
