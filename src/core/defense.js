// =========================================================================
// "DEFEND THE TOWER" CAMPAIGN — 4 ACTS · 24 STAGES WITH BRANCHES · 3 MODES
// =========================================================================

const CAMPAIGN_STORAGE_KEY = 'stickman_brawl_campaign_v1';

export const TOWER_BASE_HP = 300;
export const TOWER_BASE_DMG = 12;
export const TOWER_BASE_RATE = 0.85;
export const TOWER_BASE_RANGE = 185;

export const CAMPAIGN_ACTS = [
  { id: 1, biome: 'pradera', requiresStage: null },
  { id: 2, biome: 'puentes', requiresStage: 4 },
  { id: 3, biome: 'bosque',  requiresStage: 10 },
  { id: 4, biome: 'ruinas',  requiresStage: 16 }
];

// 24 stages (4 Acts x 6 stages: 4 main path + 2 optional side branches per Act)
/** @type {import('./types.js').StageDef[]} */
export const CAMPAIGN_STAGES = [
  // ===================== ACT I: DAWN MEADOW =====================
  {
    id: 1, act: 1, name: 'Sendero del Alba', map: 'pradera',
    startGold: 12, hpScale: 1.12, dmgScale: 1.06,
    isBossStage: false, isSideStage: false, requiresStage: null, edges: [2],
    x: 20, y: 86,
    waves: [
      { title: 'Saqueadores', preview: '6⚔️ Espadachines', reward: 5, spawns: [{ type: 'espadachin', count: 6, delay: 0.4 }] },
      { title: 'Escolta', preview: '2🛡️ Escuderos · 4⚔️ Espadachines', reward: 5, spawns: [{ type: 'escudero', count: 2, delay: 0.3 }, { type: 'espadachin', count: 4, delay: 1.4 }] },
      { title: 'Asalto Final', preview: '2🛡️ · 4⚔️ · 2🔱 Lanceros', reward: 6, spawns: [{ type: 'escudero', count: 2, delay: 0.2 }, { type: 'espadachin', count: 4, delay: 1.0 }, { type: 'lancero', count: 2, delay: 2.2 }] }
    ]
  },
  {
    id: 2, act: 1, name: 'Curva de los Molinos', map: 'pradera',
    startGold: 12, hpScale: 1.18, dmgScale: 1.10,
    isBossStage: false, isSideStage: false, requiresStage: 1, edges: [3, 5],
    x: 60, y: 71,
    waves: [
      { title: 'Vanguardia', preview: '4🔱 Lanceros · 4⚔️ Espadachines', reward: 5, spawns: [{ type: 'lancero', count: 4, delay: 0.3 }, { type: 'espadachin', count: 4, delay: 1.2 }] },
      { title: 'Horda Veloz', preview: '6⚔️ Espadachines · 2🗡️ Asesinos', reward: 6, spawns: [{ type: 'espadachin', count: 6, delay: 0.3 }, { type: 'asesino', count: 2, delay: 2.0 }] },
      { title: 'Formación', preview: '3🛡️ Escuderos · 4🔱 · 3⚔️', reward: 6, spawns: [{ type: 'escudero', count: 3, delay: 0.2 }, { type: 'lancero', count: 4, delay: 1.2 }, { type: 'espadachin', count: 3, delay: 2.2 }] }
    ]
  },
  {
    id: 3, act: 1, name: 'Vado del Roble', map: 'pradera',
    startGold: 13, hpScale: 1.24, dmgScale: 1.13,
    isBossStage: false, isSideStage: false, requiresStage: 2, edges: [4, 6],
    x: 23, y: 43.93,
    waves: [
      { title: 'Exploradores', preview: '5⚔️ Espadachines · 3🔱 Lanceros', reward: 5, spawns: [{ type: 'espadachin', count: 5, delay: 0.3 }, { type: 'lancero', count: 3, delay: 1.4 }] },
      { title: 'Línea Firme', preview: '3🛡️ Escuderos · 5⚔️ · 2🗡️', reward: 6, spawns: [{ type: 'escudero', count: 3, delay: 0.2 }, { type: 'espadachin', count: 5, delay: 1.2 }, { type: 'asesino', count: 2, delay: 2.3 }] },
      { title: 'Carga del Roble', preview: '4🛡️ · 4🔱 · 4⚔️', reward: 7, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'lancero', count: 4, delay: 1.2 }, { type: 'espadachin', count: 4, delay: 2.4 }] }
    ]
  },
  {
    id: 4, act: 1, name: 'JEFE: Fuerte Verde', map: 'pradera',
    startGold: 14, hpScale: 1.30, dmgScale: 1.16,
    isBossStage: true, isSideStage: false, requiresStage: 3, edges: [],
    x: 50, y: 18,
    waves: [
      { title: 'Avanzada', preview: '6⚔️ Espadachines · 3🔱 Lanceros', reward: 6, spawns: [{ type: 'espadachin', count: 6, delay: 0.3 }, { type: 'lancero', count: 3, delay: 1.4 }] },
      { title: 'Muro Verde', preview: '4🛡️ Escuderos · 5⚔️ · 2🗡️', reward: 6, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'espadachin', count: 5, delay: 1.3 }, { type: 'asesino', count: 2, delay: 2.4 }] },
      { title: 'JEFE: Señor del Alba', preview: '👑 Jefe Escudero · 5⚔️ · 3🔱', reward: 8, spawns: [{ type: 'escudero', count: 1, delay: 0.3, isBoss: true }, { type: 'espadachin', count: 5, delay: 1.3 }, { type: 'lancero', count: 3, delay: 2.4 }] }
    ]
  },
  {
    id: 5, act: 1, name: 'Cala del Contrabando', map: 'pradera',
    startGold: 13, hpScale: 1.22, dmgScale: 1.14,
    isBossStage: false, isSideStage: true, requiresStage: 2, edges: [],
    x: 88.93, y: 60.7,
    waves: [
      { title: 'Corsarios', preview: '7⚔️ Espadachines · 3🗡️ Asesinos', reward: 6, spawns: [{ type: 'espadachin', count: 7, delay: 0.2 }, { type: 'asesino', count: 3, delay: 1.6 }] },
      { title: 'Emboscada', preview: '4🗡️ Asesinos · 6⚔️ Espadachines', reward: 7, spawns: [{ type: 'asesino', count: 4, delay: 0.3 }, { type: 'espadachin', count: 6, delay: 1.2 }] },
      { title: 'Botín Final', preview: '3🛡️ · 5⚔️ · 4🗡️ Asesinos', reward: 8, spawns: [{ type: 'escudero', count: 3, delay: 0.2 }, { type: 'espadachin', count: 5, delay: 1.1 }, { type: 'asesino', count: 4, delay: 2.0 }] }
    ]
  },
  {
    id: 6, act: 1, name: 'Torre Olvidada', map: 'colina',
    startGold: 14, hpScale: 1.28, dmgScale: 1.16,
    isBossStage: false, isSideStage: true, requiresStage: 3, edges: [],
    x: 90.19, y: 29.32,
    waves: [
      { title: 'Vigías', preview: '5🔱 Lanceros · 4⚔️ Espadachines', reward: 6, spawns: [{ type: 'lancero', count: 5, delay: 0.2 }, { type: 'espadachin', count: 4, delay: 1.4 }] },
      { title: 'Asalto Alto', preview: '4🛡️ Escuderos · 5🔱 Lanceros', reward: 7, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'lancero', count: 5, delay: 1.5 }] },
      { title: 'Última Guardia', preview: '4🛡️ · 4🔱 · 5⚔️', reward: 8, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'lancero', count: 4, delay: 1.2 }, { type: 'espadachin', count: 5, delay: 2.3 }] }
    ]
  },

  // ===================== ACT II: GREYSTONE BRIDGES =====================
  {
    id: 7, act: 2, name: 'Muelle del Norte', map: 'puentes',
    startGold: 13, hpScale: 1.32, dmgScale: 1.18,
    isBossStage: false, isSideStage: false, requiresStage: 4, edges: [8],
    x: 16, y: 82,
    waves: [
      { title: 'Cruce Doble', preview: '6⚔️ Espadachines · 3🔱 Lanceros', reward: 5, spawns: [{ type: 'lancero', count: 3, delay: 0.3 }, { type: 'espadachin', count: 6, delay: 1.5 }] },
      { title: 'Salto sobre el Agua', preview: '2🛡️ · 3🗡️ Asesinos · 4⚔️', reward: 6, spawns: [{ type: 'escudero', count: 2, delay: 0.3 }, { type: 'asesino', count: 3, delay: 1.5 }, { type: 'espadachin', count: 4, delay: 2.5 }] },
      { title: 'Puente Blindado', preview: '4🛡️ Escuderos · 4🔱 · 3⚔️', reward: 7, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'lancero', count: 4, delay: 1.2 }, { type: 'espadachin', count: 3, delay: 2.4 }] }
    ]
  },
  {
    id: 8, act: 2, name: 'Puentes Gemelos', map: 'puentes',
    startGold: 14, hpScale: 1.38, dmgScale: 1.21,
    isBossStage: false, isSideStage: false, requiresStage: 7, edges: [9, 11],
    x: 66, y: 74,
    waves: [
      { title: 'Lanzas y Acero', preview: '5🔱 Lanceros · 5⚔️ Espadachines', reward: 6, spawns: [{ type: 'lancero', count: 5, delay: 0.3 }, { type: 'espadachin', count: 5, delay: 1.5 }] },
      { title: 'Carga Fluvial', preview: '4🛡️ Escuderos · 6⚔️ Espadachines', reward: 6, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.2 }] },
      { title: 'Pinza Nocturna', preview: '4🗡️ Asesinos · 5⚔️ · 3🔱', reward: 7, spawns: [{ type: 'espadachin', count: 5, delay: 0.2 }, { type: 'asesino', count: 4, delay: 1.4 }, { type: 'lancero', count: 3, delay: 2.4 }] },
      { title: 'Asedio del Puente', preview: '5🛡️ Escuderos · 5🔱 Lanceros', reward: 8, spawns: [{ type: 'escudero', count: 5, delay: 0.2 }, { type: 'lancero', count: 5, delay: 1.4 }] }
    ]
  },
  {
    id: 9, act: 2, name: 'Tormenta Fluvial', map: 'puentes',
    startGold: 14, hpScale: 1.44, dmgScale: 1.24,
    isBossStage: false, isSideStage: false, requiresStage: 8, edges: [10, 12],
    x: 55.34, y: 41.39,
    waves: [
      { title: 'Oleada de Hierro', preview: '4🛡️ · 6⚔️ · 2🔱', reward: 6, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.2 }, { type: 'lancero', count: 2, delay: 2.4 }] },
      { title: 'Sombras del Río', preview: '5🗡️ Asesinos · 5⚔️ Espadachines', reward: 7, spawns: [{ type: 'asesino', count: 5, delay: 0.3 }, { type: 'espadachin', count: 5, delay: 1.4 }] },
      { title: 'Falange Gris', preview: '5🛡️ · 5🔱 Lanceros', reward: 7, spawns: [{ type: 'escudero', count: 5, delay: 0.2 }, { type: 'lancero', count: 5, delay: 1.3 }] },
      { title: 'Tormenta Final', preview: '4🛡️ · 6⚔️ · 4🔱 · 2🗡️', reward: 8, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.2 }, { type: 'lancero', count: 4, delay: 2.3 }, { type: 'asesino', count: 2, delay: 3.1 }] }
    ]
  },
  {
    id: 10, act: 2, name: 'JEFE: Paso del Rey', map: 'puentes',
    startGold: 15, hpScale: 1.50, dmgScale: 1.28,
    isBossStage: true, isSideStage: false, requiresStage: 9, edges: [],
    x: 73, y: 15.5,
    waves: [
      { title: 'Escolta Real', preview: '4🛡️ · 6⚔️ · 3🔱', reward: 6, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.3 }, { type: 'lancero', count: 3, delay: 2.3 }] },
      { title: 'Dagas del Vado', preview: '5🗡️ Asesinos · 6⚔️', reward: 7, spawns: [{ type: 'asesino', count: 5, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.4 }] },
      { title: 'Muro del Puente', preview: '6🛡️ · 5🔱 Lanceros', reward: 8, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'lancero', count: 5, delay: 1.4 }] },
      { title: 'JEFE: Capitán Fluvial', preview: '👑 Jefe Lancero · 4🛡️ · 6⚔️ · 3🗡️', reward: 10, spawns: [{ type: 'lancero', count: 1, delay: 0.3, isBoss: true }, { type: 'escudero', count: 4, delay: 1.2 }, { type: 'espadachin', count: 6, delay: 2.2 }, { type: 'asesino', count: 3, delay: 3.2 }] }
    ]
  },
  {
    id: 11, act: 2, name: 'Isla del Peaje', map: 'puentes',
    startGold: 14, hpScale: 1.42, dmgScale: 1.24,
    isBossStage: false, isSideStage: true, requiresStage: 8, edges: [],
    x: 89, y: 53,
    waves: [
      { title: 'Mercenarios', preview: '8⚔️ Espadachines · 3🗡️', reward: 6, spawns: [{ type: 'espadachin', count: 8, delay: 0.2 }, { type: 'asesino', count: 3, delay: 1.6 }] },
      { title: 'Acorazados', preview: '5🛡️ · 5🔱 Lanceros', reward: 7, spawns: [{ type: 'escudero', count: 5, delay: 0.2 }, { type: 'lancero', count: 5, delay: 1.3 }] },
      { title: 'Cobro Final', preview: '4🛡️ · 6⚔️ · 4🗡️', reward: 9, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.2 }, { type: 'asesino', count: 4, delay: 2.3 }] }
    ]
  },
  {
    id: 12, act: 2, name: 'Presa Rota', map: 'pradera',
    startGold: 15, hpScale: 1.48, dmgScale: 1.26,
    isBossStage: false, isSideStage: true, requiresStage: 9, edges: [],
    x: 10, y: 37,
    waves: [
      { title: 'Ruptura', preview: '6🔱 Lanceros · 6⚔️', reward: 7, spawns: [{ type: 'lancero', count: 6, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.4 }] },
      { title: 'Avalancha', preview: '5🛡️ · 7⚔️ · 3🗡️', reward: 8, spawns: [{ type: 'escudero', count: 5, delay: 0.2 }, { type: 'espadachin', count: 7, delay: 1.3 }, { type: 'asesino', count: 3, delay: 2.5 }] },
      { title: 'Contención', preview: '6🛡️ · 5🔱 · 4⚔️', reward: 9, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'lancero', count: 5, delay: 1.4 }, { type: 'espadachin', count: 4, delay: 2.6 }] }
    ]
  },

  // ===================== ACT III: SHADOW PATHS =====================
  {
    id: 13, act: 3, name: 'Lindero Oscuro', map: 'bosque',
    startGold: 15, hpScale: 1.54, dmgScale: 1.30,
    isBossStage: false, isSideStage: false, requiresStage: 10, edges: [14],
    x: 80.14, y: 89.44,
    waves: [
      { title: 'Sombras', preview: '7⚔️ Espadachines · 4🗡️ Asesinos', reward: 6, spawns: [{ type: 'espadachin', count: 7, delay: 0.3 }, { type: 'asesino', count: 4, delay: 1.5 }] },
      { title: 'Cazadores', preview: '6🔱 Lanceros · 5⚔️', reward: 7, spawns: [{ type: 'lancero', count: 6, delay: 0.2 }, { type: 'espadachin', count: 5, delay: 1.5 }] },
      { title: 'Guardia Pesada', preview: '5🛡️ Escuderos · 7⚔️', reward: 8, spawns: [{ type: 'escudero', count: 5, delay: 0.2 }, { type: 'espadachin', count: 7, delay: 1.4 }] },
      { title: 'Furia Verde', preview: '4🛡️ · 6⚔️ · 4🔱 · 3🗡️', reward: 9, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.2 }, { type: 'lancero', count: 4, delay: 2.3 }, { type: 'asesino', count: 3, delay: 3.2 }] }
    ]
  },
  {
    id: 14, act: 3, name: 'Espesura Maldita', map: 'bosque',
    startGold: 15, hpScale: 1.60, dmgScale: 1.34,
    isBossStage: false, isSideStage: false, requiresStage: 13, edges: [15, 17],
    x: 26, y: 70,
    waves: [
      { title: 'Emboscada', preview: '5🗡️ Asesinos · 6⚔️', reward: 6, spawns: [{ type: 'asesino', count: 5, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.4 }] },
      { title: 'Muralla Viva', preview: '5🛡️ · 6🔱 Lanceros', reward: 7, spawns: [{ type: 'escudero', count: 5, delay: 0.2 }, { type: 'lancero', count: 6, delay: 1.5 }] },
      { title: 'Hoja Oscura', preview: '6🗡️ Asesinos · 6⚔️ · 3🔱', reward: 8, spawns: [{ type: 'asesino', count: 6, delay: 0.3 }, { type: 'espadachin', count: 6, delay: 1.5 }, { type: 'lancero', count: 3, delay: 2.7 }] },
      { title: 'Furia del Bosque', preview: '5🛡️ · 6🔱 · 6⚔️ · 3🗡️', reward: 9, spawns: [{ type: 'escudero', count: 5, delay: 0.2 }, { type: 'lancero', count: 6, delay: 1.3 }, { type: 'espadachin', count: 6, delay: 2.4 }, { type: 'asesino', count: 3, delay: 3.3 }] }
    ]
  },
  {
    id: 15, act: 3, name: 'Muralla del Desfiladero', map: 'colina',
    startGold: 16, hpScale: 1.66, dmgScale: 1.38,
    isBossStage: false, isSideStage: false, requiresStage: 14, edges: [16, 18],
    x: 60.52, y: 34.64,
    waves: [
      { title: 'Asalto a la Cima', preview: '6🛡️ · 6⚔️', reward: 7, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.4 }] },
      { title: 'Oleada del Paso', preview: '6🔱 · 5🗡️ Asesinos', reward: 7, spawns: [{ type: 'lancero', count: 6, delay: 0.2 }, { type: 'asesino', count: 5, delay: 1.6 }] },
      { title: 'Ariete Pesado', preview: '6🛡️ · 7⚔️ · 4🔱', reward: 8, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'espadachin', count: 7, delay: 1.3 }, { type: 'lancero', count: 4, delay: 2.6 }] },
      { title: 'Falange Suprema', preview: '6🛡️ · 6🔱 · 5⚔️ · 3🗡️', reward: 9, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'lancero', count: 6, delay: 1.3 }, { type: 'espadachin', count: 5, delay: 2.4 }, { type: 'asesino', count: 3, delay: 3.2 }] }
    ]
  },
  {
    id: 16, act: 3, name: 'JEFE: Capitán Escudo', map: 'bosque',
    startGold: 16, hpScale: 1.72, dmgScale: 1.42,
    isBossStage: true, isSideStage: false, requiresStage: 15, edges: [],
    x: 29.28, y: 15.14,
    waves: [
      { title: 'Vanguardia Pesada', preview: '6🛡️ · 6⚔️ · 4🔱', reward: 7, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.3 }, { type: 'lancero', count: 4, delay: 2.5 }] },
      { title: 'Dagas en la Niebla', preview: '6🗡️ Asesinos · 7⚔️', reward: 8, spawns: [{ type: 'asesino', count: 6, delay: 0.2 }, { type: 'espadachin', count: 7, delay: 1.4 }] },
      { title: 'Muro de Acero', preview: '7🛡️ · 6🔱 Lanceros', reward: 8, spawns: [{ type: 'escudero', count: 7, delay: 0.2 }, { type: 'lancero', count: 6, delay: 1.5 }] },
      { title: 'JEFE: Capitán Escudero', preview: '👑 Jefe Escudero · 👑 Jefe Asesino · 6⚔️ · 4🔱', reward: 11, spawns: [{ type: 'escudero', count: 1, delay: 0.3, isBoss: true }, { type: 'asesino', count: 1, delay: 1.4, isBoss: true }, { type: 'espadachin', count: 6, delay: 2.2 }, { type: 'lancero', count: 4, delay: 3.1 }] }
    ]
  },
  {
    id: 17, act: 3, name: 'Guarida de Lobos', map: 'bosque',
    startGold: 15, hpScale: 1.62, dmgScale: 1.36,
    isBossStage: false, isSideStage: true, requiresStage: 14, edges: [],
    x: 10.6, y: 35.29,
    waves: [
      { title: 'Manada', preview: '7🗡️ Asesinos · 6⚔️', reward: 7, spawns: [{ type: 'asesino', count: 7, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.5 }] },
      { title: 'Cacería', preview: '6🔱 · 6🗡️ Asesinos', reward: 8, spawns: [{ type: 'lancero', count: 6, delay: 0.2 }, { type: 'asesino', count: 6, delay: 1.6 }] },
      { title: 'Alfa de Sombra', preview: '👑 Jefe Asesino · 5🛡️ · 6⚔️', reward: 10, spawns: [{ type: 'asesino', count: 1, delay: 0.3, isBoss: true }, { type: 'escudero', count: 5, delay: 1.2 }, { type: 'espadachin', count: 6, delay: 2.3 }] }
    ]
  },
  {
    id: 18, act: 3, name: 'Altar de la Colina', map: 'colina',
    startGold: 16, hpScale: 1.68, dmgScale: 1.40,
    isBossStage: false, isSideStage: true, requiresStage: 15, edges: [],
    x: 91.6, y: 26.47,
    waves: [
      { title: 'Guardianes', preview: '6🛡️ · 6🔱 Lanceros', reward: 7, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'lancero', count: 6, delay: 1.4 }] },
      { title: 'Embestida', preview: '8⚔️ · 5🗡️ Asesinos', reward: 8, spawns: [{ type: 'espadachin', count: 8, delay: 0.2 }, { type: 'asesino', count: 5, delay: 1.5 }] },
      { title: 'Prueba del Altar', preview: '6🛡️ · 6🔱 · 6⚔️', reward: 10, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'lancero', count: 6, delay: 1.4 }, { type: 'espadachin', count: 6, delay: 2.6 }] }
    ]
  },

  // ===================== ACT IV: ASH CITADEL =====================
  {
    id: 19, act: 4, name: 'Muralla Rota', map: 'ruinas',
    startGold: 16, hpScale: 1.76, dmgScale: 1.45,
    isBossStage: false, isSideStage: false, requiresStage: 16, edges: [20],
    x: 50, y: 86,
    waves: [
      { title: 'Horda del Barro', preview: '8⚔️ · 4🛡️ Escuderos', reward: 7, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'espadachin', count: 8, delay: 1.2 }] },
      { title: 'Muros Rotos', preview: '6🛡️ · 6🔱 Lanceros', reward: 8, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'lancero', count: 6, delay: 1.5 }] },
      { title: 'Asesinos del Cieno', preview: '7🗡️ Asesinos · 6⚔️', reward: 8, spawns: [{ type: 'asesino', count: 7, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.4 }] },
      { title: 'Legión Antigua', preview: '6🛡️ · 6🔱 · 6⚔️ · 3🗡️', reward: 9, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'lancero', count: 6, delay: 1.3 }, { type: 'espadachin', count: 6, delay: 2.5 }, { type: 'asesino', count: 3, delay: 3.5 }] }
    ]
  },
  {
    id: 20, act: 4, name: 'Pantano Antiguo', map: 'ruinas',
    startGold: 17, hpScale: 1.82, dmgScale: 1.49,
    isBossStage: false, isSideStage: false, requiresStage: 19, edges: [21, 23],
    x: 36.19, y: 62.2,
    waves: [
      { title: 'Cieno y Acero', preview: '6🛡️ · 7⚔️ · 4🔱', reward: 7, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'espadachin', count: 7, delay: 1.3 }, { type: 'lancero', count: 4, delay: 2.5 }] },
      { title: 'Sombras del Pantano', preview: '7🗡️ Asesinos · 6🔱', reward: 8, spawns: [{ type: 'asesino', count: 7, delay: 0.2 }, { type: 'lancero', count: 6, delay: 1.5 }] },
      { title: 'Embestida Real', preview: '7🛡️ · 8⚔️', reward: 9, spawns: [{ type: 'escudero', count: 7, delay: 0.2 }, { type: 'espadachin', count: 8, delay: 1.4 }] },
      { title: 'Choque Final', preview: '👑 Jefe Espadachín · 6🛡️ · 6🔱 · 4🗡️', reward: 10, spawns: [{ type: 'espadachin', count: 1, delay: 0.3, isBoss: true }, { type: 'escudero', count: 6, delay: 1.2 }, { type: 'lancero', count: 6, delay: 2.4 }, { type: 'asesino', count: 4, delay: 3.4 }] }
    ]
  },
  {
    id: 21, act: 4, name: 'Bastión de Hierro', map: 'colina',
    startGold: 17, hpScale: 1.88, dmgScale: 1.53,
    isBossStage: false, isSideStage: false, requiresStage: 20, edges: [22, 24],
    x: 75, y: 40,
    waves: [
      { title: 'Vanguardia Imperial', preview: '7🛡️ · 8⚔️', reward: 8, spawns: [{ type: 'escudero', count: 7, delay: 0.2 }, { type: 'espadachin', count: 8, delay: 1.3 }] },
      { title: 'Sombras Reales', preview: '8🗡️ Asesinos · 6⚔️', reward: 8, spawns: [{ type: 'asesino', count: 8, delay: 0.2 }, { type: 'espadachin', count: 6, delay: 1.5 }] },
      { title: 'Muralla de Lanzas', preview: '7🛡️ · 8🔱 Lanceros', reward: 9, spawns: [{ type: 'escudero', count: 7, delay: 0.2 }, { type: 'lancero', count: 8, delay: 1.4 }] },
      { title: 'Asalto de Hierro', preview: '👑 Jefe Escudero · 6🔱 · 7⚔️ · 4🗡️', reward: 11, spawns: [{ type: 'escudero', count: 1, delay: 0.3, isBoss: true }, { type: 'lancero', count: 6, delay: 1.3 }, { type: 'espadachin', count: 7, delay: 2.4 }, { type: 'asesino', count: 4, delay: 3.4 }] }
    ]
  },
  {
    id: 22, act: 4, name: 'JEFE FINAL: Bastión de Hierro', map: 'ruinas',
    startGold: 18, hpScale: 1.96, dmgScale: 1.58,
    isBossStage: true, isSideStage: false, requiresStage: 21, edges: [],
    x: 51.41, y: 16.56,
    waves: [
      { title: 'Vanguardia Imperial', preview: '7🛡️ · 8⚔️ · 4🔱', reward: 8, spawns: [{ type: 'escudero', count: 7, delay: 0.2 }, { type: 'espadachin', count: 8, delay: 1.3 }, { type: 'lancero', count: 4, delay: 2.5 }] },
      { title: 'Sombras Reales', preview: '8🗡️ Asesinos · 7⚔️', reward: 8, spawns: [{ type: 'asesino', count: 8, delay: 0.2 }, { type: 'espadachin', count: 7, delay: 1.4 }] },
      { title: 'Muralla de Lanzas', preview: '8🛡️ · 8🔱 Lanceros', reward: 9, spawns: [{ type: 'escudero', count: 8, delay: 0.2 }, { type: 'lancero', count: 8, delay: 1.4 }] },
      { title: 'Asalto de Ceniza', preview: '6🛡️ · 8⚔️ · 6🔱 · 4🗡️', reward: 10, spawns: [{ type: 'escudero', count: 6, delay: 0.2 }, { type: 'espadachin', count: 8, delay: 1.2 }, { type: 'lancero', count: 6, delay: 2.3 }, { type: 'asesino', count: 4, delay: 3.3 }] },
      { title: 'JEFE FINAL: Señores de la Guerra', preview: '👑 3 Jefes · 8⚔️ · 6🔱 · 4🗡️', reward: 14, spawns: [{ type: 'escudero', count: 1, delay: 0.3, isBoss: true }, { type: 'lancero', count: 1, delay: 1.3, isBoss: true }, { type: 'espadachin', count: 1, delay: 2.2, isBoss: true }, { type: 'espadachin', count: 8, delay: 2.8 }, { type: 'lancero', count: 6, delay: 3.8 }, { type: 'asesino', count: 4, delay: 4.8 }] }
    ]
  },
  {
    id: 23, act: 4, name: 'Fosa de Asedio', map: 'ruinas',
    startGold: 17, hpScale: 1.86, dmgScale: 1.52,
    isBossStage: false, isSideStage: true, requiresStage: 20, edges: [],
    x: 91.2, y: 62.31,
    waves: [
      { title: 'Fosa', preview: '8🛡️ · 7⚔️', reward: 8, spawns: [{ type: 'escudero', count: 8, delay: 0.2 }, { type: 'espadachin', count: 7, delay: 1.4 }] },
      { title: 'Asalto Sin Tregua', preview: '7🔱 · 7🗡️ Asesinos', reward: 9, spawns: [{ type: 'lancero', count: 7, delay: 0.2 }, { type: 'asesino', count: 7, delay: 1.6 }] },
      { title: 'Señores de la Fosa', preview: '👑 Jefe Escudero · 👑 Jefe Lancero · 8⚔️', reward: 12, spawns: [{ type: 'escudero', count: 1, delay: 0.3, isBoss: true }, { type: 'lancero', count: 1, delay: 1.4, isBoss: true }, { type: 'espadachin', count: 8, delay: 2.3 }] }
    ]
  },
  {
    id: 24, act: 4, name: 'Torre de los Reyes', map: 'ruinas',
    startGold: 18, hpScale: 2.02, dmgScale: 1.62,
    isBossStage: true, isSideStage: true, requiresStage: 21, edges: [],
    x: 9.34, y: 34.75,
    waves: [
      { title: 'Guardia Eterna', preview: '8🛡️ · 8🔱 · 6⚔️', reward: 9, spawns: [{ type: 'escudero', count: 8, delay: 0.2 }, { type: 'lancero', count: 8, delay: 1.4 }, { type: 'espadachin', count: 6, delay: 2.6 }] },
      { title: 'Sombra Real', preview: '9🗡️ Asesinos · 8⚔️', reward: 10, spawns: [{ type: 'asesino', count: 9, delay: 0.2 }, { type: 'espadachin', count: 8, delay: 1.5 }] },
      { title: 'Juicio de los Reyes', preview: '👑 3 Jefes · 8🛡️ · 8🔱 · 5🗡️', reward: 15, spawns: [{ type: 'escudero', count: 1, delay: 0.3, isBoss: true }, { type: 'lancero', count: 1, delay: 1.2, isBoss: true }, { type: 'asesino', count: 1, delay: 2.0, isBoss: true }, { type: 'escudero', count: 8, delay: 2.6 }, { type: 'lancero', count: 8, delay: 3.6 }, { type: 'asesino', count: 5, delay: 4.5 }] }
    ]
  }
];

// Roguelike perks between waves
export const DEFENSE_PERKS = [
  {
    id: 'gold',
    icon: '🪙',
    iconSrc: './assets/ui/icons/gold_stack.png',
    name: 'Arcas Llenas',
    desc: 'Recibes +8🪙 al instante para reforzar tus líneas.',
    apply(state) {
      state.blueGold = Math.min(40, state.blueGold + 8);
    }
  },
  {
    id: 'repair',
    icon: '🏰',
    iconSrc: './assets/ui/icons/guard_shield.png',
    name: 'Muros de Piedra',
    desc: 'Repara +90 HP de tu Torre y aumenta su vida máxima en +35.',
    apply(state) {
      if (state.defense.challengeMode === 'heroic') return;
      state.banners.blue.maxHp += 35;
      state.banners.blue.hp = Math.min(state.banners.blue.maxHp, state.banners.blue.hp + 90);
    }
  },
  {
    id: 'tower_power',
    icon: '🏹',
    iconSrc: './assets/ui/icons/raining_arrows.png',
    name: 'Flechas de Fuego',
    desc: 'Tu Torre inflige +50% daño y dispara 25% más rápido.',
    apply(state) {
      state.defense.towerDmg = Math.round(state.defense.towerDmg * 1.5);
      state.defense.towerRate = Math.max(0.32, Number((state.defense.towerRate * 0.75).toFixed(2)));
    }
  },
  {
    id: 'troop_hp',
    icon: '🛡️',
    iconSrc: './assets/ui/icons/plate_armor.png',
    name: 'Armadura Real',
    desc: '+15% vida máxima a todas tus tropas (actuales y futuras).',
    apply(state) {
      state.defense.troopHpMult = Number((state.defense.troopHpMult * 1.15).toFixed(2));
      state.units.forEach((u) => {
        if (u.team === 'blue' && u.hp > 0) {
          const bonus = Math.round(u.maxHp * 0.15);
          u.maxHp += bonus;
          u.hp += bonus;
        }
      });
    }
  },
  {
    id: 'troop_dmg',
    icon: '⚔️',
    iconSrc: './assets/ui/icons/enchanted_sword.png',
    name: 'Filo Afilado',
    desc: '+15% de daño y curación a todas tus tropas.',
    apply(state) {
      state.defense.troopDmgMult = Number((state.defense.troopDmgMult * 1.15).toFixed(2));
    }
  },
  {
    id: 'heal_all',
    icon: '✨',
    iconSrc: './assets/ui/icons/healing.png',
    name: 'Bendición',
    desc: 'Cura al 100% a todas tus tropas supervivientes.',
    apply(state) {
      state.units.forEach((u) => {
        if (u.team === 'blue' && u.hp > 0) u.hp = u.maxHp;
      });
    }
  }
];

export function getStageDef(stageId) {
  return CAMPAIGN_STAGES.find((s) => s.id === stageId) || CAMPAIGN_STAGES[0];
}

export function getStagesByAct(actId) {
  return CAMPAIGN_STAGES.filter((s) => s.act === actId);
}

export function pickRandomPerks(state, count = 3) {
  const pool = DEFENSE_PERKS.filter((p) => {
    if (p.id === 'repair' && (state.defense.challengeMode === 'heroic' || state.banners.blue.hp >= state.banners.blue.maxHp - 10)) return false;
    if (p.id === 'heal_all') {
      const injured = state.units.some((u) => u.team === 'blue' && u.hp > 0 && u.hp < u.maxHp);
      if (!injured) return false;
    }
    return true;
  });
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

export function buildStageWaveQueue(stageId, waveNum, challengeMode = 'normal') {
  const stage = getStageDef(stageId);
  const queue = [];

  if (challengeMode === 'iron') {
    // Iron Mode: a single continuous mega-wave combining all stage waves
    let offset = 0;
    stage.waves.forEach((waveDef) => {
      let maxLocal = 0;
      waveDef.spawns.forEach((group) => {
        for (let i = 0; i < group.count; i++) {
          const tAt = group.delay + i * 0.36;
          if (tAt > maxLocal) maxLocal = tAt;
          queue.push({
            type: group.type,
            isBoss: Boolean(group.isBoss),
            spawnAt: offset + tAt
          });
        }
      });
      offset += maxLocal + 3.4;
    });
    queue.sort((a, b) => a.spawnAt - b.spawnAt);
    return queue;
  }

  const waveDef = stage.waves[Math.min(waveNum - 1, stage.waves.length - 1)];
  waveDef.spawns.forEach((group) => {
    for (let i = 0; i < group.count; i++) {
      queue.push({
        type: group.type,
        isBoss: Boolean(group.isBoss),
        spawnAt: group.delay + i * 0.42
      });
    }
  });
  queue.sort((a, b) => a.spawnAt - b.spawnAt);
  return queue;
}

export function calculateStageStars(towerHp, towerMaxHp) {
  const ratio = towerHp / Math.max(1, towerMaxHp);
  if (ratio >= 0.85) return 3;
  if (ratio >= 0.5) return 2;
  return 1;
}

export const CAMPAIGN_BUILDINGS = [
  {
    id: 'aldea', act: 1, biome: 'pradera',
    name: 'Aldea de la Pradera', icon: '🏠',
    unlockAfterStage: 1, x: 23, y: 67,
    costs: [1, 2, 3],
    sprites: ['./assets/buildings/blue_house1.png', './assets/buildings/blue_house2.png', './assets/buildings/blue_house3.png'],
    bonusLabels: ['+2🪙 oro inicial', '+4🪙 oro inicial', '+6🪙 oro inicial'],
    desc: 'Aumenta el oro inicial en todos los niveles de Campaña.'
  },
  {
    id: 'cuartel', act: 2, biome: 'puentes',
    name: 'Cuartel del Río', icon: '⚔️',
    unlockAfterStage: 7, x: 88, y: 78,
    costs: [1, 2, 3],
    sprites: ['./assets/buildings/blue_barracks.png', './assets/buildings/blue_barracks.png', './assets/buildings/blue_barracks.png'],
    bonusLabels: ['+8% HP cuerpo a cuerpo', '+16% HP cuerpo a cuerpo', '+24% HP cuerpo a cuerpo'],
    desc: 'Refuerza la vida de Espadachines, Escuderos, Lanceros y Asesinos.'
  },
  {
    id: 'galeria', act: 3, biome: 'bosque',
    name: 'Galería del Bosque', icon: '🏹',
    unlockAfterStage: 13, x: 91.44, y: 71.68,
    costs: [1, 2, 3],
    sprites: ['./assets/buildings/blue_archery.png', './assets/buildings/blue_archery.png', './assets/buildings/blue_archery.png'],
    bonusLabels: ['+10% daño Arqueros y Torre', '+20% daño Arqueros y Torre', '+30% daño Arqueros y Torre'],
    desc: 'Mejora el daño de tus Arqueros y las flechas de tu Torre.'
  },
  {
    id: 'monasterio', act: 3, biome: 'colina',
    name: 'Monasterio Alto', icon: '✨',
    unlockAfterStage: 15, x: 79, y: 63.9,
    costs: [1, 2, 3],
    sprites: ['./assets/buildings/blue_monastery.png', './assets/buildings/blue_monastery.png', './assets/buildings/blue_monastery.png'],
    bonusLabels: ['+15% Curación y Magia', '+30% Curación y Magia', '+45% Curación y Magia'],
    desc: 'Potencia el poder arcano de Magos y la sanación de Curanderos.'
  },
  {
    id: 'bastion', act: 4, biome: 'ruinas',
    name: 'Bastión Real', icon: '🏰',
    unlockAfterStage: 19, x: 16.5, y: 73.2,
    costs: [1, 2, 3],
    sprites: ['./assets/buildings/blue_tower.png', './assets/buildings/blue_tower.png', './assets/buildings/blue_castle.png'],
    bonusLabels: ['+60 HP a tu Torre', '+120 HP a tu Torre', '+200 HP a tu Torre'],
    desc: 'Fortifica los muros de tu Torre defensiva en toda la Campaña.'
  }
];

export const CAMPAIGN_UNIT_UNLOCK_STAGE = {
  espadachin: 1,
  arquero: 1,
  escudero: 1,
  lancero: 2,
  curandero: 3,
  mago: 4,
  asesino: 5
};

export const CAMPAIGN_UNIT_UPGRADE_COSTS = [35, 75, 140];

export const CAMPAIGN_TALENTS = [
  { id: 'treasury', icon: './assets/ui/icons/gold_stack.png',     costs: [40, 85, 150] },
  { id: 'bastion',  icon: './assets/ui/icons/royal_shield.png',   costs: [45, 95, 165] },
  { id: 'spoils',   icon: './assets/ui/icons/treasure_chest.png', costs: [50, 110, 190] }
];

function safeInt(val, min, max, fallback = min) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function loadCampaignProgress() {
  try {
    const raw = localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return {
          unlockedStage: safeInt(parsed.unlockedStage, 1, CAMPAIGN_STAGES.length, 1),
          stars: parsed.stars && typeof parsed.stars === 'object' && !Array.isArray(parsed.stars) ? parsed.stars : {},
          heroic: parsed.heroic && typeof parsed.heroic === 'object' && !Array.isArray(parsed.heroic) ? parsed.heroic : {},
          iron: parsed.iron && typeof parsed.iron === 'object' && !Array.isArray(parsed.iron) ? parsed.iron : {},
          buildings: parsed.buildings && typeof parsed.buildings === 'object' && !Array.isArray(parsed.buildings) ? parsed.buildings : {},
          warGold: safeInt(parsed.warGold, 0, 999999, 0),
          unitUpgrades: parsed.unitUpgrades && typeof parsed.unitUpgrades === 'object' && !Array.isArray(parsed.unitUpgrades) ? parsed.unitUpgrades : {},
          talents: parsed.talents && typeof parsed.talents === 'object' && !Array.isArray(parsed.talents) ? parsed.talents : {}
        };
      }
    }
  } catch (_) {}
  return { unlockedStage: 1, stars: {}, heroic: {}, iron: {}, buildings: {}, warGold: 0, unitUpgrades: {}, talents: {} };
}

function writeCampaignProgress(prog) {
  try {
    localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(prog));
  } catch (_) {}
}

export function isStageUnlocked(stageOrId, prog = loadCampaignProgress()) {
  const st = typeof stageOrId === 'number' ? getStageDef(stageOrId) : stageOrId;
  if (!st) return false;
  if (!st.requiresStage) return true;
  if (Number(prog.stars?.[st.requiresStage] || 0) > 0) return true;
  // Backward compatibility with older linear saves
  if (!st.isSideStage && st.id <= prog.unlockedStage) return true;
  return false;
}

export function isActUnlocked(actId, prog = loadCampaignProgress()) {
  const act = CAMPAIGN_ACTS.find((a) => a.id === actId);
  if (!act || !act.requiresStage) return true;
  return Number(prog.stars?.[act.requiresStage] || 0) > 0 || prog.unlockedStage > act.requiresStage;
}

export function isChallengeUnlocked(stageId, prog = loadCampaignProgress()) {
  return Number(prog.stars?.[stageId] || 0) > 0;
}

export function isCampaignUnitUnlocked(unitType, prog = loadCampaignProgress()) {
  const reqStage = CAMPAIGN_UNIT_UNLOCK_STAGE[unitType] || 1;
  if (reqStage <= 1) return true;
  // Sequential unlock for early main stages (1→2, 2→3, 3→4, 4→Act II)
  const prevReq = reqStage - 1;
  return Number(prog.stars?.[prevReq] || 0) > 0 || prog.unlockedStage >= reqStage;
}

export function getUnitUnlockStage(unitType) {
  return CAMPAIGN_UNIT_UNLOCK_STAGE[unitType] || 1;
}

export function getNewlyUnlockedUnit(clearedStageId, prevClearedBefore) {
  if (prevClearedBefore) return null;
  const targetStage = clearedStageId + 1;
  for (const [unitType, reqStage] of Object.entries(CAMPAIGN_UNIT_UNLOCK_STAGE)) {
    if (reqStage === targetStage) return unitType;
  }
  return null;
}

export function saveCampaignStageResult(stageId, earnedStars, challengeMode = 'normal') {
  const prog = loadCampaignProgress();
  const prevStars = safeInt(prog.stars[stageId], 0, 3, 0);
  const wasClearedBefore = prevStars > 0;

  if (challengeMode === 'heroic') {
    prog.heroic[stageId] = true;
  } else if (challengeMode === 'iron') {
    prog.iron[stageId] = true;
  } else {
    const cleanStars = safeInt(earnedStars, 1, 3, 1);
    if (cleanStars > prevStars) prog.stars[stageId] = cleanStars;
    if (stageId >= prog.unlockedStage && stageId < CAMPAIGN_STAGES.length) {
      prog.unlockedStage = stageId + 1;
    }
  }

  writeCampaignProgress(prog);
  const unlockedUnit = challengeMode === 'normal' ? getNewlyUnlockedUnit(stageId, wasClearedBefore) : null;
  return { prog, unlockedUnit };
}

export function awardCampaignWarGold({ stageId = 1, victory = false, stars = 0, waveReached = 1, challengeMode = 'normal' }) {
  const prog = loadCampaignProgress();
  const spoilsLvl = safeInt(prog.talents?.spoils, 0, 3, 0);
  const spoilsMult = [1, 1.2, 1.4, 1.6][spoilsLvl];
  const modeMult = challengeMode === 'iron' ? 1.5 : (challengeMode === 'heroic' ? 1.45 : 1);

  const base = victory
    ? (25 + stageId * 7 + safeInt(stars, 1, 3, 1) * 12) * modeMult
    : 12 + Math.max(0, waveReached - 1) * 9 + stageId * 2;
  const gained = Math.max(10, Math.round(base * spoilsMult));

  prog.warGold = safeInt((prog.warGold || 0) + gained, 0, 999999, 0);
  writeCampaignProgress(prog);
  return { gained, total: prog.warGold };
}

export function upgradeCampaignUnit(unitType) {
  if (!CAMPAIGN_UNIT_UNLOCK_STAGE[unitType]) return { ok: false };
  const prog = loadCampaignProgress();
  if (!isCampaignUnitUnlocked(unitType, prog)) return { ok: false };
  const curLvl = safeInt(prog.unitUpgrades?.[unitType], 0, 3, 0);
  if (curLvl >= 3) return { ok: false };
  const cost = CAMPAIGN_UNIT_UPGRADE_COSTS[curLvl];
  if (prog.warGold < cost) return { ok: false };
  prog.warGold -= cost;
  prog.unitUpgrades[unitType] = curLvl + 1;
  writeCampaignProgress(prog);
  return { ok: true, newLevel: curLvl + 1, warGold: prog.warGold };
}

export function upgradeCampaignTalent(talentId) {
  const def = CAMPAIGN_TALENTS.find((t) => t.id === talentId);
  if (!def) return { ok: false };
  const prog = loadCampaignProgress();
  const curLvl = safeInt(prog.talents?.[talentId], 0, 3, 0);
  if (curLvl >= 3) return { ok: false };
  const cost = def.costs[curLvl];
  if (prog.warGold < cost) return { ok: false };
  prog.warGold -= cost;
  prog.talents[talentId] = curLvl + 1;
  writeCampaignProgress(prog);
  return { ok: true, newLevel: curLvl + 1, warGold: prog.warGold };
}

export function hasAffordableCampaignUpgrade(prog = loadCampaignProgress()) {
  const gold = prog.warGold || 0;
  for (const unitType of Object.keys(CAMPAIGN_UNIT_UNLOCK_STAGE)) {
    if (!isCampaignUnitUnlocked(unitType, prog)) continue;
    const lvl = safeInt(prog.unitUpgrades?.[unitType], 0, 3, 0);
    if (lvl < 3 && gold >= CAMPAIGN_UNIT_UPGRADE_COSTS[lvl]) return true;
  }
  for (const tal of CAMPAIGN_TALENTS) {
    const lvl = safeInt(prog.talents?.[tal.id], 0, 3, 0);
    if (lvl < 3 && gold >= tal.costs[lvl]) return true;
  }
  return false;
}

export function getMaxCampaignStars() {
  return CAMPAIGN_STAGES.length * 5; // 3 Normal + 1 Heroic + 1 Iron per stage = 120
}

export function getTotalCampaignStars() {
  const prog = loadCampaignProgress();
  return CAMPAIGN_STAGES.reduce((acc, st) => {
    const normal = safeInt(prog.stars?.[st.id], 0, 3, 0);
    const heroic = prog.heroic?.[st.id] ? 1 : 0;
    const iron = prog.iron?.[st.id] ? 1 : 0;
    return acc + normal + heroic + iron;
  }, 0);
}

export function getSpentStars() {
  const prog = loadCampaignProgress();
  let spent = 0;
  for (const b of CAMPAIGN_BUILDINGS) {
    const lvl = safeInt(prog.buildings[b.id], 0, 3, 0);
    for (let i = 0; i < lvl; i++) spent += b.costs[i];
  }
  return spent;
}

export function getAvailableStars() {
  return Math.max(0, getTotalCampaignStars() - getSpentStars());
}

export function isBuildingPlotUnlocked(buildingDef, prog = loadCampaignProgress()) {
  return Number(prog.stars?.[buildingDef.unlockAfterStage] || 0) > 0;
}

export function upgradeCampaignBuilding(buildingId) {
  const def = CAMPAIGN_BUILDINGS.find((b) => b.id === buildingId);
  if (!def) return { ok: false, reason: 'Edificio no encontrado' };
  const prog = loadCampaignProgress();
  if (!isBuildingPlotUnlocked(def, prog)) {
    return { ok: false, reason: `Completa el Nivel ${def.unlockAfterStage} para desbloquear esta parcela.` };
  }
  const curLvl = safeInt(prog.buildings[buildingId], 0, 3, 0);
  if (curLvl >= 3) return { ok: false, reason: 'Nivel máximo alcanzado' };
  const cost = def.costs[curLvl];
  const avail = getAvailableStars();
  if (avail < cost) {
    return { ok: false, reason: `Necesitas ${cost}⭐ disponibles (tienes ${avail}⭐).` };
  }
  prog.buildings[buildingId] = curLvl + 1;
  writeCampaignProgress(prog);
  return { ok: true, newLevel: curLvl + 1, def };
}

export function getKingdomBonuses() {
  const prog = loadCampaignProgress();
  const b = prog.buildings || {};
  const t = prog.talents || {};
  const u = prog.unitUpgrades || {};
  const aldea = safeInt(b.aldea, 0, 3, 0);
  const cuartel = safeInt(b.cuartel, 0, 3, 0);
  const galeria = safeInt(b.galeria, 0, 3, 0);
  const monasterio = safeInt(b.monasterio, 0, 3, 0);
  const bastion = safeInt(b.bastion, 0, 3, 0);

  const treasuryLvl = safeInt(t.treasury, 0, 3, 0);
  const bastionTalentLvl = safeInt(t.bastion, 0, 3, 0);
  const spoilsLvl = safeInt(t.spoils, 0, 3, 0);

  const unitMults = {};
  for (const unitType of Object.keys(CAMPAIGN_UNIT_UNLOCK_STAGE)) {
    const lvl = safeInt(u[unitType], 0, 3, 0);
    unitMults[unitType] = {
      level: lvl,
      hpMult: 1 + lvl * 0.1,
      dmgMult: 1 + lvl * 0.1
    };
  }

  return {
    startGoldBonus: [0, 2, 4, 6][aldea] + treasuryLvl * 2,
    meleeHpMult: [1, 1.08, 1.16, 1.24][cuartel],
    archerDmgMult: [1, 1.10, 1.20, 1.30][galeria],
    towerDmgMult: [1, 1.10, 1.20, 1.30][galeria],
    magicHealMult: [1, 1.15, 1.30, 1.45][monasterio],
    towerHpBonus: [0, 60, 120, 200][bastion] + bastionTalentLvl * 60,
    spoilsMult: [1, 1.2, 1.4, 1.6][spoilsLvl],
    unitMults
  };
}

export function resetCampaignProgress() {
  try {
    localStorage.removeItem(CAMPAIGN_STORAGE_KEY);
  } catch (_) {}
}

export function unlockAllCampaignProgress() {
  const stars = {};
  const heroic = {};
  const iron = {};
  for (const st of CAMPAIGN_STAGES) {
    stars[st.id] = 3;
    heroic[st.id] = true;
    iron[st.id] = true;
  }
  const buildings = {};
  for (const b of CAMPAIGN_BUILDINGS) {
    buildings[b.id] = 3;
  }
  const unitUpgrades = {};
  for (const u of Object.keys(CAMPAIGN_UNIT_UNLOCK_STAGE)) {
    unitUpgrades[u] = 3;
  }
  const talents = {};
  for (const tl of CAMPAIGN_TALENTS) {
    talents[tl.id] = 3;
  }
  const prog = {
    unlockedStage: CAMPAIGN_STAGES.length,
    stars,
    heroic,
    iron,
    buildings,
    warGold: 9999,
    unitUpgrades,
    talents
  };
  writeCampaignProgress(prog);
  return prog;
}
