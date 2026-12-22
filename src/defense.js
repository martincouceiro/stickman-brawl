// =========================================================================
// CAMPAÑA "DEFIENDE LA TORRE" — 10 NIVELES EN MAPA DE RUTA + 3 ESTRELLAS
// =========================================================================

const CAMPAIGN_STORAGE_KEY = 'stickman_brawl_campaign_v1';

export const TOWER_BASE_HP = 300;
export const TOWER_BASE_DMG = 12;
export const TOWER_BASE_RATE = 0.85;
export const TOWER_BASE_RANGE = 185;

// 10 niveles progresivos (2 por cada isla, 3 a 6 oleadas cada uno, 30 estrellas en total)
export const CAMPAIGN_STAGES = [
  {
    id: 1,
    name: 'Puesto de Vigía',
    map: 'pradera',
    startGold: 12,
    hpScale: 1.0,
    dmgScale: 1.0,
    isBossStage: false,
    x: 50, y: 92,
    waves: [
      { title: 'Saqueadores', preview: '6👺 Goblins', reward: 5, spawns: [{ type: 'goblin', count: 6, delay: 0.4 }] },
      { title: 'Escolta', preview: '2🛡️ Escuderos · 4👺 Goblins', reward: 5, spawns: [{ type: 'escudero', count: 2, delay: 0.3 }, { type: 'goblin', count: 4, delay: 1.4 }] },
      { title: 'Asalto Final', preview: '2🛡️ · 4👺 · 2🏹 Arqueros', reward: 6, spawns: [{ type: 'escudero', count: 2, delay: 0.2 }, { type: 'goblin', count: 4, delay: 1.0 }, { type: 'arquero', count: 2, delay: 2.4 }] }
    ]
  },
  {
    id: 2,
    name: 'Llanura de Flechas',
    map: 'pradera',
    startGold: 12,
    hpScale: 1.06,
    dmgScale: 1.04,
    isBossStage: false,
    x: 28, y: 83,
    waves: [
      { title: 'Tiradores', preview: '3💀 Esqueletos · 4🏹 Arqueros', reward: 5, spawns: [{ type: 'esqueleto', count: 3, delay: 0.3 }, { type: 'arquero', count: 4, delay: 1.2 }] },
      { title: 'Horda Verde', preview: '6👺 Goblins · 2🗡️ Asesinos', reward: 6, spawns: [{ type: 'goblin', count: 6, delay: 0.3 }, { type: 'asesino', count: 2, delay: 2.0 }] },
      { title: 'Formación', preview: '3💀 · 4🏹 · 1✨ Curandero', reward: 6, spawns: [{ type: 'esqueleto', count: 3, delay: 0.2 }, { type: 'curandero', count: 1, delay: 1.5 }, { type: 'arquero', count: 4, delay: 2.2 }] }
    ]
  },
  {
    id: 3,
    name: 'Paso del Río',
    map: 'puentes',
    startGold: 13,
    hpScale: 1.12,
    dmgScale: 1.06,
    isBossStage: false,
    x: 68, y: 74,
    waves: [
      { title: 'Cruce Doble', preview: '6👺 Goblins · 3💀 Esqueletos', reward: 5, spawns: [{ type: 'esqueleto', count: 3, delay: 0.3 }, { type: 'goblin', count: 6, delay: 1.5 }] },
      { title: 'Salto sobre el Agua', preview: '1👹 Ogro · 3🗡️ Asesinos · 2🏹', reward: 6, spawns: [{ type: 'ogro', count: 1, delay: 0.3 }, { type: 'asesino', count: 3, delay: 1.5 }, { type: 'arquero', count: 2, delay: 2.8 }] },
      { title: 'Puente Blindado', preview: '1👹 Ogro · 3💀 · 3🏹 · 1✨', reward: 7, spawns: [{ type: 'ogro', count: 1, delay: 0.2 }, { type: 'esqueleto', count: 3, delay: 1.2 }, { type: 'curandero', count: 1, delay: 2.2 }, { type: 'arquero', count: 3, delay: 2.8 }] }
    ]
  },
  {
    id: 4,
    name: 'Tormenta Fluvial',
    map: 'puentes',
    startGold: 13,
    hpScale: 1.18,
    dmgScale: 1.1,
    isBossStage: false,
    x: 34, y: 65,
    waves: [
      { title: 'Lanzas y Arcos', preview: '4🔱 Lanceros · 4🏹 Arqueros', reward: 6, spawns: [{ type: 'lancero', count: 4, delay: 0.3 }, { type: 'arquero', count: 4, delay: 1.5 }] },
      { title: 'Fuego sobre el Río', preview: '3🛡️ · 2🔮 Magos · 2⚔️', reward: 6, spawns: [{ type: 'escudero', count: 3, delay: 0.2 }, { type: 'espadachin', count: 2, delay: 1.2 }, { type: 'mago', count: 2, delay: 2.2 }] },
      { title: 'Pinza Nocturna', preview: '4🗡️ Asesinos · 3⚔️ · 2✨', reward: 7, spawns: [{ type: 'espadachin', count: 3, delay: 0.2 }, { type: 'asesino', count: 4, delay: 1.4 }, { type: 'curandero', count: 2, delay: 2.4 }] },
      { title: 'Asedio del Puente', preview: '4🛡️ · 2🔮 · 3🏹 · 2✨', reward: 8, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'curandero', count: 2, delay: 1.4 }, { type: 'mago', count: 2, delay: 2.2 }, { type: 'arquero', count: 3, delay: 3.4 }] }
    ]
  },
  {
    id: 5,
    name: 'JEFE: El Ogro del Bosque',
    map: 'bosque',
    startGold: 14,
    hpScale: 1.22,
    dmgScale: 1.12,
    isBossStage: true,
    x: 66, y: 56,
    waves: [
      { title: 'Sombras', preview: '6👺 Goblins · 3🗡️ Asesinos', reward: 6, spawns: [{ type: 'goblin', count: 6, delay: 0.3 }, { type: 'asesino', count: 3, delay: 1.6 }] },
      { title: 'Cazadores', preview: '4💀 Esqueletos · 4🏹 Arqueros', reward: 6, spawns: [{ type: 'esqueleto', count: 4, delay: 0.2 }, { type: 'arquero', count: 4, delay: 2.0 }] },
      { title: 'Guardia Verde', preview: '2👹 Ogros · 2🔮 Magos · 2✨', reward: 7, spawns: [{ type: 'ogro', count: 2, delay: 0.2 }, { type: 'curandero', count: 2, delay: 1.4 }, { type: 'mago', count: 2, delay: 2.5 }] },
      { title: 'JEFE: El Ogro', preview: '👑 Jefe Ogro · 5👺 Goblins · 3🏹 · 2✨', reward: 9, spawns: [{ type: 'ogro', count: 1, delay: 0.3, isBoss: true }, { type: 'goblin', count: 5, delay: 1.2 }, { type: 'curandero', count: 2, delay: 2.2 }, { type: 'arquero', count: 3, delay: 3.2 }] }
    ]
  },
  {
    id: 6,
    name: 'Espesura Maldita',
    map: 'bosque',
    startGold: 14,
    hpScale: 1.28,
    dmgScale: 1.16,
    isBossStage: false,
    x: 30, y: 47,
    waves: [
      { title: 'Emboscada', preview: '5🗡️ Asesinos · 3🔱', reward: 6, spawns: [{ type: 'lancero', count: 3, delay: 0.2 }, { type: 'asesino', count: 5, delay: 1.4 }] },
      { title: 'Muro Vivo', preview: '4🛡️ · 3✨ · 3🏹', reward: 7, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'curandero', count: 3, delay: 1.4 }, { type: 'arquero', count: 3, delay: 2.4 }] },
      { title: 'Círculo Oscuro', preview: '3🛡️ · 3🔮 Magos · 3⚔️', reward: 7, spawns: [{ type: 'escudero', count: 3, delay: 0.2 }, { type: 'espadachin', count: 3, delay: 1.2 }, { type: 'mago', count: 3, delay: 2.2 }] },
      { title: 'Furia del Bosque', preview: '6⚔️ · 3🗡️ · 2🔮 · 2✨', reward: 8, spawns: [{ type: 'espadachin', count: 6, delay: 0.2 }, { type: 'asesino', count: 3, delay: 1.5 }, { type: 'curandero', count: 2, delay: 2.5 }, { type: 'mago', count: 2, delay: 3.4 }] }
    ]
  },
  {
    id: 7,
    name: 'Cumbre de Acero',
    map: 'colina',
    startGold: 15,
    hpScale: 1.34,
    dmgScale: 1.2,
    isBossStage: false,
    x: 68, y: 38,
    waves: [
      { title: 'Asalto a la Cima', preview: '4🛡️ · 4🔱 Lanceros', reward: 7, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'lancero', count: 4, delay: 1.3 }] },
      { title: 'Francotiradores', preview: '3🛡️ · 5🏹 · 2✨', reward: 7, spawns: [{ type: 'escudero', count: 3, delay: 0.2 }, { type: 'curandero', count: 2, delay: 1.4 }, { type: 'arquero', count: 5, delay: 2.2 }] },
      { title: 'Artillería Alta', preview: '3🛡️ · 3🔮 Magos · 3🗡️', reward: 8, spawns: [{ type: 'escudero', count: 3, delay: 0.2 }, { type: 'mago', count: 3, delay: 1.5 }, { type: 'asesino', count: 3, delay: 3.0 }] },
      { title: 'Falange Suprema', preview: '4🛡️ · 4🔱 · 4🏹 · 2✨', reward: 8, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'lancero', count: 4, delay: 1.2 }, { type: 'curandero', count: 2, delay: 2.2 }, { type: 'arquero', count: 4, delay: 3.2 }] }
    ]
  },
  {
    id: 8,
    name: 'Bastión de la Colina',
    map: 'colina',
    startGold: 15,
    hpScale: 1.4,
    dmgScale: 1.24,
    isBossStage: true,
    x: 34, y: 29,
    waves: [
      { title: 'Vanguardia Pesada', preview: '4🛡️ · 4⚔️ · 2🔮', reward: 7, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'espadachin', count: 4, delay: 1.2 }, { type: 'mago', count: 2, delay: 2.4 }] },
      { title: 'Dagas en la Niebla', preview: '5🗡️ Asesinos · 4🏹 · 2✨', reward: 8, spawns: [{ type: 'asesino', count: 5, delay: 0.3 }, { type: 'curandero', count: 2, delay: 1.6 }, { type: 'arquero', count: 4, delay: 2.4 }] },
      { title: 'Lluvia Arcana', preview: '4🛡️ · 4🔮 Magos · 2✨', reward: 8, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'curandero', count: 2, delay: 1.4 }, { type: 'mago', count: 4, delay: 2.2 }] },
      { title: 'MINIJEFES: Carga Real', preview: '👑 Jefe Lancero · 6⚔️ · 3🗡️ · 2✨', reward: 9, spawns: [{ type: 'lancero', count: 1, delay: 0.3, isBoss: true }, { type: 'espadachin', count: 6, delay: 1.0 }, { type: 'asesino', count: 3, delay: 2.4 }, { type: 'curandero', count: 2, delay: 3.2 }] }
    ]
  },
  {
    id: 9,
    name: 'Ruinas del Pantano',
    map: 'ruinas',
    startGold: 16,
    hpScale: 1.48,
    dmgScale: 1.28,
    isBossStage: false,
    x: 66, y: 20,
    waves: [
      { title: 'Horda del Barro', preview: '8⚔️ · 3🔱 · 2✨', reward: 7, spawns: [{ type: 'espadachin', count: 8, delay: 0.2 }, { type: 'lancero', count: 3, delay: 1.8 }, { type: 'curandero', count: 2, delay: 2.8 }] },
      { title: 'Muros Rotos', preview: '4🛡️ · 4🔮 Magos · 3🏹', reward: 8, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'mago', count: 4, delay: 1.4 }, { type: 'arquero', count: 3, delay: 2.8 }] },
      { title: 'Asesinos del Fango', preview: '6🗡️ Asesinos · 4🔱 · 2✨', reward: 8, spawns: [{ type: 'lancero', count: 4, delay: 0.2 }, { type: 'asesino', count: 6, delay: 1.4 }, { type: 'curandero', count: 2, delay: 2.8 }] },
      { title: 'Legión Antigua', preview: '5🛡️ · 3🔮 · 4🏹 · 3✨', reward: 9, spawns: [{ type: 'escudero', count: 5, delay: 0.2 }, { type: 'curandero', count: 3, delay: 1.4 }, { type: 'mago', count: 3, delay: 2.2 }, { type: 'arquero', count: 4, delay: 3.4 }] },
      { title: 'Último Embate', preview: '4🛡️ · 4🔱 · 3🔮 · 4🗡️', reward: 10, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'lancero', count: 4, delay: 1.2 }, { type: 'mago', count: 3, delay: 2.4 }, { type: 'asesino', count: 4, delay: 3.6 }] }
    ]
  },
  {
    id: 10,
    name: 'JEFE FINAL: Ciudadela Rota',
    map: 'ruinas',
    startGold: 16,
    hpScale: 1.56,
    dmgScale: 1.34,
    isBossStage: true,
    x: 50, y: 10,
    waves: [
      { title: 'Vanguardia Imperial', preview: '5🛡️ · 5⚔️ · 3🏹', reward: 8, spawns: [{ type: 'escudero', count: 5, delay: 0.2 }, { type: 'espadachin', count: 5, delay: 1.0 }, { type: 'arquero', count: 3, delay: 2.4 }] },
      { title: 'Sombras Reales', preview: '6🗡️ Asesinos · 3🔮 · 2✨', reward: 8, spawns: [{ type: 'asesino', count: 6, delay: 0.3 }, { type: 'curandero', count: 2, delay: 1.6 }, { type: 'mago', count: 3, delay: 2.6 }] },
      { title: 'Muralla de Lanzas', preview: '4🛡️ · 5🔱 · 4🏹 · 3✨', reward: 9, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'lancero', count: 5, delay: 1.2 }, { type: 'curandero', count: 3, delay: 2.2 }, { type: 'arquero', count: 4, delay: 3.2 }] },
      { title: 'Tormenta Arcana', preview: '4🛡️ · 5🔮 Magos · 3🗡️', reward: 9, spawns: [{ type: 'escudero', count: 4, delay: 0.2 }, { type: 'mago', count: 5, delay: 1.4 }, { type: 'asesino', count: 3, delay: 3.0 }] },
      { title: 'JEFE FINAL: Señor de la Guerra', preview: '👑 Jefe Ogro · 👑 Jefe Mago · 4💀 · 4👺 · 3✨', reward: 12, spawns: [{ type: 'esqueleto', count: 4, delay: 0.2 }, { type: 'ogro', count: 1, delay: 0.9, isBoss: true }, { type: 'curandero', count: 3, delay: 1.8 }, { type: 'mago', count: 1, delay: 2.8, isBoss: true }, { type: 'goblin', count: 4, delay: 4.0 }, { type: 'mago', count: 2, delay: 5.2 }] }
    ]
  }
];

export const DEFENSE_PERKS = [
  {
    id: 'repair',
    icon: '🛠️',
    name: 'Reparar Torre',
    desc: 'Recupera +85 HP en tu Torre.',
    apply(state) {
      state.banners.blue.hp = Math.min(state.banners.blue.maxHp, state.banners.blue.hp + 85);
    }
  },
  {
    id: 'tower_rate',
    icon: '🏹',
    name: 'Torre Veloz',
    desc: 'La Torre dispara flechas un +25% más rápido.',
    apply(state) {
      state.defense.towerRate = Number((state.defense.towerRate * 1.25).toFixed(2));
    }
  },
  {
    id: 'tower_dmg',
    icon: '🔥',
    name: 'Flechas Pesadas',
    desc: 'La Torre inflige +6 de daño por flecha.',
    apply(state) {
      state.defense.towerDmg += 6;
    }
  },
  {
    id: 'gold_bonus',
    icon: '💰',
    name: 'Cofre de Guerra',
    desc: 'Recibe +4🪙 de oro inmediato para reclutar.',
    apply(state) {
      state.blueGold = Math.min(35, state.blueGold + 4);
    }
  },
  {
    id: 'troop_hp',
    icon: '🛡️',
    name: 'Forja Pesada',
    desc: '+15% de vida máxima a tus tropas actuales y futuras.',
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
    name: 'Filo Afilado',
    desc: '+15% de daño y curación a todas tus tropas.',
    apply(state) {
      state.defense.troopDmgMult = Number((state.defense.troopDmgMult * 1.15).toFixed(2));
    }
  },
  {
    id: 'heal_all',
    icon: '✨',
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

export function pickRandomPerks(state, count = 3) {
  const pool = DEFENSE_PERKS.filter((p) => {
    if (p.id === 'repair' && state.banners.blue.hp >= state.banners.blue.maxHp - 10) return false;
    if (p.id === 'heal_all') {
      const injured = state.units.some((u) => u.team === 'blue' && u.hp > 0 && u.hp < u.maxHp);
      if (!injured) return false;
    }
    return true;
  });
  // Fisher-Yates shuffle imparcial
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

export function buildStageWaveQueue(stageId, waveNum) {
  const stage = getStageDef(stageId);
  const waveDef = stage.waves[Math.min(waveNum - 1, stage.waves.length - 1)];
  const queue = [];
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
    id: 'aldea',
    biome: 'pradera',
    name: 'Aldea de la Pradera',
    icon: '🏠',
    unlockAfterStage: 1,
    x: 22, y: 90.5,
    costs: [1, 2, 3],
    sprites: [
      './assets/buildings/blue_house1.png',
      './assets/buildings/blue_house2.png',
      './assets/buildings/blue_house3.png'
    ],
    bonusLabels: ['+2🪙 oro inicial', '+4🪙 oro inicial', '+6🪙 oro inicial'],
    desc: 'Aumenta el oro inicial en todos los niveles de Campaña.'
  },
  {
    id: 'cuartel',
    biome: 'puentes',
    name: 'Cuartel del Río',
    icon: '⚔️',
    unlockAfterStage: 3,
    x: 78, y: 71.5,
    costs: [1, 2, 3],
    sprites: [
      './assets/buildings/blue_barracks.png',
      './assets/buildings/blue_barracks.png',
      './assets/buildings/blue_barracks.png'
    ],
    bonusLabels: ['+8% HP cuerpo a cuerpo', '+16% HP cuerpo a cuerpo', '+24% HP cuerpo a cuerpo'],
    desc: 'Refuerza la vida de Espadachines, Escuderos, Lanceros y Asesinos.'
  },
  {
    id: 'galeria',
    biome: 'bosque',
    name: 'Galería del Bosque',
    icon: '🏹',
    unlockAfterStage: 5,
    x: 20, y: 50.5,
    costs: [1, 2, 3],
    sprites: [
      './assets/buildings/blue_archery.png',
      './assets/buildings/blue_archery.png',
      './assets/buildings/blue_archery.png'
    ],
    bonusLabels: ['+10% daño Arqueros y Torre', '+20% daño Arqueros y Torre', '+30% daño Arqueros y Torre'],
    desc: 'Mejora el daño de tus Arqueros y las flechas de tu Torre.'
  },
  {
    id: 'monasterio',
    biome: 'colina',
    name: 'Monasterio Alto',
    icon: '✨',
    unlockAfterStage: 7,
    x: 79, y: 34.5,
    costs: [1, 2, 3],
    sprites: [
      './assets/buildings/blue_monastery.png',
      './assets/buildings/blue_monastery.png',
      './assets/buildings/blue_monastery.png'
    ],
    bonusLabels: ['+15% Curación y Magia', '+30% Curación y Magia', '+45% Curación y Magia'],
    desc: 'Potencia el poder arcano de Magos y la sanación de Curanderos.'
  },
  {
    id: 'bastion',
    biome: 'ruinas',
    name: 'Bastión Real',
    icon: '🏰',
    unlockAfterStage: 9,
    x: 25, y: 11.5,
    costs: [1, 2, 3],
    sprites: [
      './assets/buildings/blue_tower.png',
      './assets/buildings/blue_tower.png',
      './assets/buildings/blue_castle.png'
    ],
    bonusLabels: ['+60 HP a tu Torre', '+120 HP a tu Torre', '+200 HP a tu Torre'],
    desc: 'Fortifica los muros de tu Torre defensiva en toda la Campaña.'
  }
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
      return {
        unlockedStage: safeInt(parsed.unlockedStage, 1, CAMPAIGN_STAGES.length, 1),
        stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
        buildings: parsed.buildings && typeof parsed.buildings === 'object' ? parsed.buildings : {}
      };
    }
  } catch (_) {}
  return { unlockedStage: 1, stars: {}, buildings: {} };
}

export function saveCampaignStageResult(stageId, earnedStars) {
  try {
    const prog = loadCampaignProgress();
    const prevStars = safeInt(prog.stars[stageId], 0, 3, 0);
    const cleanStars = safeInt(earnedStars, 1, 3, 1);
    if (cleanStars > prevStars) prog.stars[stageId] = cleanStars;
    if (stageId >= prog.unlockedStage && stageId < CAMPAIGN_STAGES.length) {
      prog.unlockedStage = stageId + 1;
    }
    localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(prog));
    return prog;
  } catch (_) {
    return { unlockedStage: 1, stars: {}, buildings: {} };
  }
}

export function getTotalCampaignStars() {
  const prog = loadCampaignProgress();
  return Object.values(prog.stars).reduce((acc, s) => acc + safeInt(s, 0, 3, 0), 0);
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
  return Number(prog.stars[buildingDef.unlockAfterStage] || 0) > 0;
}

export function upgradeCampaignBuilding(buildingId) {
  const def = CAMPAIGN_BUILDINGS.find((b) => b.id === buildingId);
  if (!def) return { ok: false, reason: 'Edificio no encontrado' };
  const prog = loadCampaignProgress();
  if (!isBuildingPlotUnlocked(def, prog)) {
    return { ok: false, reason: `Completa el Nivel ${def.unlockAfterStage} para desbloquear esta parcela.` };
  }
  const curLvl = Math.min(3, Math.max(0, Number(prog.buildings[buildingId] || 0)));
  if (curLvl >= 3) return { ok: false, reason: 'Nivel máximo alcanzado' };
  const cost = def.costs[curLvl];
  const avail = getAvailableStars();
  if (avail < cost) {
    return { ok: false, reason: `Necesitas ${cost}⭐ disponibles (tienes ${avail}⭐).` };
  }
  prog.buildings[buildingId] = curLvl + 1;
  try {
    localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(prog));
  } catch (_) {}
  return { ok: true, newLevel: curLvl + 1, def };
}

function clampBuildingLevel(val) {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(3, n));
}

export function getKingdomBonuses() {
  const prog = loadCampaignProgress();
  const b = prog.buildings || {};
  const aldea = clampBuildingLevel(b.aldea);
  const cuartel = clampBuildingLevel(b.cuartel);
  const galeria = clampBuildingLevel(b.galeria);
  const monasterio = clampBuildingLevel(b.monasterio);
  const bastion = clampBuildingLevel(b.bastion);

  return {
    startGoldBonus: [0, 2, 4, 6][aldea],
    meleeHpMult: [1, 1.08, 1.16, 1.24][cuartel],
    archerDmgMult: [1, 1.10, 1.20, 1.30][galeria],
    towerDmgMult: [1, 1.10, 1.20, 1.30][galeria],
    magicHealMult: [1, 1.15, 1.30, 1.45][monasterio],
    towerHpBonus: [0, 60, 120, 200][bastion]
  };
}

export function resetCampaignProgress() {
  try {
    localStorage.removeItem(CAMPAIGN_STORAGE_KEY);
  } catch (_) {}
}
