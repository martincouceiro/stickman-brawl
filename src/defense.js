// =========================================================================
// MODO "DEFIENDE LA TORRE" — 10 OLEADAS TÁCTICAS + MEJORAS ROGUELITE
// =========================================================================

const BEST_WAVE_KEY = 'stickman_brawl_best_wave_v1';

export const TOWER_BASE_HP = 300;
export const TOWER_BASE_DMG = 12;
export const TOWER_BASE_RATE = 0.85; // flechas por segundo
export const TOWER_BASE_RANGE = 185;

export const DEFENSE_WAVES = [
  {
    wave: 1,
    title: 'Vanguardia',
    preview: '7⚔️ Espadachines · 1🛡️ Escudero',
    reward: 5,
    spawns: [
      { type: 'escudero', count: 1, delay: 0.2 },
      { type: 'espadachin', count: 4, delay: 0.6 },
      { type: 'espadachin', count: 3, delay: 3.0 }
    ]
  },
  {
    wave: 2,
    title: 'Lluvia de Flechas',
    preview: '3🛡️ Escuderos · 5🏹 Arqueros · 2⚔️',
    reward: 5,
    spawns: [
      { type: 'escudero', count: 3, delay: 0.2 },
      { type: 'arquero', count: 3, delay: 1.0 },
      { type: 'espadachin', count: 2, delay: 2.5 },
      { type: 'arquero', count: 2, delay: 3.6 }
    ]
  },
  {
    wave: 3,
    title: 'Asalto Rápido',
    preview: '6⚔️ Espadachines · 3🗡️ Asesinos · 2🔱',
    reward: 6,
    spawns: [
      { type: 'espadachin', count: 4, delay: 0.2 },
      { type: 'asesino', count: 2, delay: 1.6 },
      { type: 'lancero', count: 2, delay: 2.8 },
      { type: 'espadachin', count: 2, delay: 3.5 },
      { type: 'asesino', count: 1, delay: 4.4 }
    ]
  },
  {
    wave: 4,
    title: 'Falange Enemiga',
    preview: '3🛡️ · 3🔱 Lanceros · 4🏹 · 2✨ Curanderos',
    reward: 7,
    spawns: [
      { type: 'escudero', count: 3, delay: 0.2 },
      { type: 'lancero', count: 3, delay: 1.0 },
      { type: 'curandero', count: 2, delay: 2.0 },
      { type: 'arquero', count: 4, delay: 2.8 }
    ]
  },
  {
    wave: 5,
    title: 'JEFE: El Coloso',
    preview: '👑 Jefe Escudero · 4⚔️ · 3🏹 · 2✨ · 1🔮',
    reward: 8,
    spawns: [
      { type: 'escudero', count: 1, delay: 0.3, isBoss: true },
      { type: 'espadachin', count: 4, delay: 1.2 },
      { type: 'curandero', count: 2, delay: 2.2 },
      { type: 'arquero', count: 3, delay: 3.0 },
      { type: 'mago', count: 1, delay: 4.0 }
    ]
  },
  {
    wave: 6,
    title: 'Emboscada Oscura',
    preview: '5🗡️ Asesinos · 4🔱 Lanceros · 2🔮 Magos',
    reward: 8,
    spawns: [
      { type: 'lancero', count: 4, delay: 0.2 },
      { type: 'asesino', count: 3, delay: 1.2 },
      { type: 'mago', count: 2, delay: 2.6 },
      { type: 'asesino', count: 2, delay: 4.2 }
    ]
  },
  {
    wave: 7,
    title: 'Legión Arcana',
    preview: '4🛡️ Escuderos · 4🔮 Magos · 3✨ Curanderos',
    reward: 9,
    spawns: [
      { type: 'escudero', count: 4, delay: 0.2 },
      { type: 'mago', count: 2, delay: 1.3 },
      { type: 'curandero', count: 3, delay: 2.2 },
      { type: 'mago', count: 2, delay: 3.8 }
    ]
  },
  {
    wave: 8,
    title: 'MINIJEFES: Carga Real',
    preview: '👑 Jefe Lancero · 8⚔️ · 3🗡️ Asesinos · 3🏹',
    reward: 9,
    spawns: [
      { type: 'lancero', count: 1, delay: 0.3, isBoss: true },
      { type: 'espadachin', count: 5, delay: 0.9 },
      { type: 'asesino', count: 3, delay: 2.0 },
      { type: 'arquero', count: 3, delay: 3.2 },
      { type: 'espadachin', count: 3, delay: 4.4 }
    ]
  },
  {
    wave: 9,
    title: 'Asedio Implacable',
    preview: '4🛡️ · 4🔱 · 3🔮 Magos · 3🗡️ · 3✨',
    reward: 10,
    spawns: [
      { type: 'escudero', count: 4, delay: 0.2 },
      { type: 'lancero', count: 4, delay: 1.0 },
      { type: 'curandero', count: 3, delay: 2.0 },
      { type: 'mago', count: 3, delay: 3.0 },
      { type: 'asesino', count: 3, delay: 4.5 }
    ]
  },
  {
    wave: 10,
    title: 'JEFE FINAL: Señor de la Guerra',
    preview: '👑 Jefe Espadachín · 👑 Jefe Mago · 3🛡️ · 3🗡️ · 3✨',
    reward: 12,
    spawns: [
      { type: 'escudero', count: 3, delay: 0.2 },
      { type: 'espadachin', count: 1, delay: 0.9, isBoss: true },
      { type: 'curandero', count: 3, delay: 1.8 },
      { type: 'mago', count: 1, delay: 2.8, isBoss: true },
      { type: 'asesino', count: 3, delay: 4.0 },
      { type: 'mago', count: 2, delay: 5.2 }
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

export function pickRandomPerks(state, count = 3) {
  const pool = DEFENSE_PERKS.filter((p) => {
    if (p.id === 'repair' && state.banners.blue.hp >= state.banners.blue.maxHp - 10) return false;
    if (p.id === 'heal_all') {
      const injured = state.units.some((u) => u.team === 'blue' && u.hp > 0 && u.hp < u.maxHp);
      if (!injured) return false;
    }
    return true;
  });
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function buildWaveSpawnQueue(waveNum) {
  const waveDef = DEFENSE_WAVES[Math.min(waveNum - 1, DEFENSE_WAVES.length - 1)];
  const queue = [];
  waveDef.spawns.forEach((group) => {
    for (let i = 0; i < group.count; i++) {
      queue.push({
        type: group.type,
        isBoss: Boolean(group.isBoss),
        spawnAt: group.delay + i * 0.38
      });
    }
  });
  queue.sort((a, b) => a.spawnAt - b.spawnAt);
  return queue;
}

export function getBestDefenseWave() {
  try {
    return Number(localStorage.getItem(BEST_WAVE_KEY) || 0);
  } catch (_) {
    return 0;
  }
}

export function saveBestDefenseWave(wave) {
  try {
    const prev = getBestDefenseWave();
    if (wave > prev) localStorage.setItem(BEST_WAVE_KEY, String(wave));
  } catch (_) {}
}
