// =========================================================================
// CONSTANTES DEL MUNDO VERTICAL, MAPAS TÁCTICOS, UNIDADES Y SINERGIAS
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

// Geometría de "Dos Puentes"
export const RIVER_TOP = 322;
export const RIVER_BOTTOM = 378;
export const RIVER_CENTER = 350;
export const BRIDGES = [
  { xMin: 82, xMax: 152, xCenter: 117 },
  { xMin: 298, xMax: 368, xCenter: 333 }
];

// Geometría de "Colina Central" (con simetría rotacional exacta)
export const HILL = {
  xMin: 122, xMax: 328, yMin: 255, yMax: 445,
  ramps: [
    // Rampa izquierda-inferior
    { xMin: 84, xMax: 132, yMin: 368, yMax: 424, outX: 78, inX: 140, yCenter: 396 },
    // Rampa derecha-superior (simétrica 180°)
    { xMin: 318, xMax: 366, yMin: 276, yMax: 332, outX: 372, inX: 310, yCenter: 304 }
  ]
};

// Definición de los 5 mapas (todos con simetría rotacional 180° alrededor de 225, 350)
export const MAPS = {
  pradera: {
    name: 'Pradera',
    icon: './assets/ui/map_pradera.png',
    legend: 'Pradera: Campo abierto sin obstáculos.',
    rocks: [],
    bushes: [],
    muds: []
  },
  puentes: {
    name: 'Dos Puentes',
    icon: './assets/ui/map_puentes.png',
    legend: 'Dos Puentes: Tropas cruzan por puentes; flechas, magia y Asesinos cruzan el río.',
    rocks: [],
    bushes: [],
    muds: []
  },
  bosque: {
    name: 'Bosque Emboscada',
    icon: './assets/ui/map_bosque.png',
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
    icon: './assets/ui/map_colina.png',
    legend: 'Colina: Sube por las rampas laterales (-30% vel.). Arriba: +20% alcance.',
    rocks: [],
    bushes: [],
    muds: []
  },
  ruinas: {
    name: 'Ruinas Partidas',
    icon: './assets/ui/map_ruinas.png',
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
  },
  // Monstruos exclusivos de la Campaña "Defiende la Torre"
  goblin: {
    id: 'goblin', name: 'Goblin', cost: 1,
    hp: 46, dmg: 11, rate: 1.05, speed: 74, range: 20,
    w: 19, h: 24, icon: '👺', desc: 'Enjambre veloz',
    synergiesWith: []
  },
  esqueleto: {
    id: 'esqueleto', name: 'Esqueleto', cost: 2,
    hp: 84, dmg: 13, rate: 0.88, speed: 50, range: 22,
    w: 22, h: 28, icon: '💀', desc: 'Guerrero no-muerto',
    synergiesWith: []
  },
  ogro: {
    id: 'ogro', name: 'Ogro', cost: 4,
    hp: 210, dmg: 26, rate: 0.56, speed: 34, range: 28,
    w: 32, h: 36, icon: '👹', desc: 'Bruto colosal',
    synergiesWith: []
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

// Rutas serpenteantes estilo Kingdom Rush exclusivas para "Defiende la Torre"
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

// Casillas tácticas estilo Kingdom Rush exclusivas para "Defiende la Torre" (Campaña)
export const DEFENSE_SLOTS = {
  pradera: [
    // Curva este del camino en S (bloqueo + tiro cruzado)
    { id: 'p1', x: 342, y: 418 }, { id: 'p2', x: 280, y: 432 },
    // Interior de la curva (posiciones de oro para arqueros/magos)
    { id: 'p3', x: 175, y: 404 }, { id: 'p4', x: 232, y: 398 },
    { id: 'p5', x: 95, y: 416 }, { id: 'p6', x: 386, y: 454 },
    // Tramo medio hacia la curva oeste
    { id: 'p7', x: 198, y: 462 }, { id: 'p8', x: 274, y: 488 }, { id: 'p9', x: 346, y: 504 },
    // Curva oeste (cuello de botella principal)
    { id: 'p10', x: 116, y: 492 }, { id: 'p11', x: 64, y: 472 },
    // Retaguardia protegiendo la entrada a la Torre
    { id: 'p12', x: 84, y: 554 }, { id: 'p13', x: 156, y: 544 },
    { id: 'p14', x: 225, y: 534 }, { id: 'p15', x: 294, y: 546 }, { id: 'p16', x: 364, y: 556 }
  ],
  puentes: [
    // Cabeza de puente izquierda
    { id: 'b1', x: 84, y: 416 }, { id: 'b2', x: 150, y: 416 }, { id: 'b3', x: 117, y: 466 },
    // Cabeza de puente derecha
    { id: 'b4', x: 300, y: 416 }, { id: 'b5', x: 366, y: 416 }, { id: 'b6', x: 333, y: 466 },
    // Centro vigilando el río
    { id: 'b7', x: 198, y: 446 }, { id: 'b8', x: 252, y: 446 },
    // Segunda línea
    { id: 'b9', x: 86, y: 518 }, { id: 'b10', x: 162, y: 518 },
    { id: 'b11', x: 288, y: 518 }, { id: 'b12', x: 364, y: 518 },
    // Retaguardia
    { id: 'b13', x: 112, y: 572 }, { id: 'b14', x: 174, y: 564 },
    { id: 'b15', x: 276, y: 564 }, { id: 'b16', x: 338, y: 572 }
  ],
  bosque: [
    // Emboscada dentro del arbusto izquierdo
    { id: 'f1', x: 108, y: 438 }, { id: 'f2', x: 148, y: 462 },
    // Primera línea central y flanco derecho (rodeando la roca en 325,455)
    { id: 'f3', x: 210, y: 408 }, { id: 'f4', x: 266, y: 408 },
    { id: 'f5', x: 378, y: 422 }, { id: 'f6', x: 376, y: 492 },
    // Línea media con pasillos de tiro
    { id: 'f7', x: 82, y: 504 }, { id: 'f8', x: 154, y: 514 },
    { id: 'f9', x: 225, y: 478 }, { id: 'f10', x: 288, y: 514 }, { id: 'f11', x: 354, y: 524 },
    // Retaguardia
    { id: 'f12', x: 108, y: 568 }, { id: 'f13', x: 170, y: 564 },
    { id: 'f14', x: 225, y: 552 }, { id: 'f15', x: 280, y: 564 }, { id: 'f16', x: 346, y: 572 }
  ],
  colina: [
    // Tiradores en el borde sur de la Colina (+20% alcance)
    { id: 'c1', x: 175, y: 412 }, { id: 'c2', x: 275, y: 412 },
    // Guardia de rampas y pasillos exteriores
    { id: 'c3', x: 64, y: 440 }, { id: 'c4', x: 386, y: 440 },
    { id: 'c5', x: 108, y: 484 }, { id: 'c6', x: 342, y: 484 },
    // Base inferior de la colina
    { id: 'c7', x: 168, y: 484 }, { id: 'c8', x: 225, y: 484 }, { id: 'c9', x: 282, y: 484 },
    { id: 'c10', x: 66, y: 522 }, { id: 'c11', x: 384, y: 522 },
    // Retaguardia
    { id: 'c12', x: 120, y: 554 }, { id: 'c13', x: 176, y: 556 },
    { id: 'c14', x: 225, y: 556 }, { id: 'c15', x: 274, y: 556 }, { id: 'c16', x: 330, y: 554 }
  ],
  ruinas: [
    // Primera línea entre muros rotos
    { id: 'r1', x: 88, y: 404 }, { id: 'r2', x: 218, y: 410 }, { id: 'r3', x: 266, y: 410 },
    { id: 'r4', x: 198, y: 462 }, { id: 'r5', x: 260, y: 474 },
    // Resguardados tras los muros rotos derechos y flanco
    { id: 'r6', x: 326, y: 496 }, { id: 'r7', x: 378, y: 492 },
    { id: 'r8', x: 172, y: 514 }, { id: 'r9', x: 232, y: 518 }, { id: 'r10', x: 292, y: 528 },
    // Retaguardia rodeando el charco de barro y la Torre
    { id: 'r11', x: 74, y: 528 }, { id: 'r12', x: 120, y: 566 },
    { id: 'r13', x: 178, y: 566 }, { id: 'r14', x: 272, y: 566 },
    { id: 'r15', x: 332, y: 566 }, { id: 'r16', x: 378, y: 550 }
  ]
};
