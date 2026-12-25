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
export const INITIAL_GOLD = 14;
export const BANNER_MAX_HP = 420;

// Geometry for "Two Bridges"
export const RIVER_TOP = 322;
export const RIVER_BOTTOM = 378;
export const RIVER_CENTER = 350;
export const BRIDGES = [
  { xMin: 82, xMax: 152, xCenter: 117 },
  { xMin: 298, xMax: 368, xCenter: 333 }
];

// Geometry for "Central Hill" (exact 180° rotational symmetry)
export const HILL = {
  xMin: 122, xMax: 328, yMin: 255, yMax: 445,
  ramps: [
    // Lower-left ramp
    { xMin: 84, xMax: 132, yMin: 368, yMax: 424, outX: 78, inX: 140, yCenter: 396 },
    // Upper-right ramp (180° symmetric)
    { xMin: 318, xMax: 366, yMin: 276, yMax: 332, outX: 372, inX: 310, yCenter: 304 }
  ]
};

// Definitions for the 5 maps (all 180° rotationally symmetric around 225, 350)
/** @type {Record<import('./types.js').MapKey, import('./types.js').MapDef>} */
export const MAPS = {
  pradera: {
    name: 'Pradera',
    icon: './assets/ui/maps/map_pradera.png',
    legend: 'Pradera: Campo abierto sin obstáculos.',
    rocks: [],
    bushes: [],
    muds: []
  },
  puentes: {
    name: 'Dos Puentes',
    icon: './assets/ui/maps/map_puentes.png',
    legend: 'Dos Puentes: Tropas cruzan por puentes; flechas, magia y Asesinos cruzan el río.',
    rocks: [],
    bushes: [],
    muds: []
  },
  bosque: {
    name: 'Bosque Emboscada',
    icon: './assets/ui/maps/map_bosque.png',
    legend: 'Bosque: Arbustos = sigilo (invisibles a distancia) · Rocas = paran flechas.',
    rocks: [
      { x: 125, y: 245, r: 26 }, { x: 148, y: 258, r: 17 },
      { x: 225, y: 350, r: 28 }, { x: 204, y: 342, r: 16 }, { x: 246, y: 358, r: 16 },
      { x: 325, y: 455, r: 26 }, { x: 302, y: 442, r: 17 }
    ],
    bushes: [
      { x: 310, y: 245, r: 34 }, { x: 342, y: 265, r: 26 },
      { x: 140, y: 455, r: 34 }, { x: 108, y: 435, r: 26 },
      { x: 92, y: 340, r: 30 }, { x: 358, y: 360, r: 30 }
    ],
    muds: []
  },
  colina: {
    name: 'Colina Central',
    icon: './assets/ui/maps/map_colina.png',
    legend: 'Colina: Sube por las rampas laterales (-30% vel.). Arriba: +20% alcance.',
    rocks: [],
    bushes: [],
    muds: []
  },
  ruinas: {
    name: 'Ruinas Partidas',
    icon: './assets/ui/maps/map_ruinas.png',
    legend: 'Ruinas: Muros rotos frenan flechas · Charcos de barro reducen vel. al 50%.',
    rocks: [
      { x: 105, y: 250, r: 18 }, { x: 130, y: 258, r: 17 }, { x: 155, y: 266, r: 16 },
      { x: 345, y: 450, r: 18 }, { x: 320, y: 442, r: 17 }, { x: 295, y: 434, r: 16 },
      { x: 292, y: 292, r: 20 }, { x: 158, y: 408, r: 20 }
    ],
    bushes: [],
    muds: [
      { x: 225, y: 350, rx: 46, ry: 30 },
      { x: 335, y: 235, rx: 40, ry: 26 },
      { x: 115, y: 465, rx: 40, ry: 26 }
    ]
  }
};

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
