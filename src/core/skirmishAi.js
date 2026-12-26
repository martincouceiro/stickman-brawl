import {
  WORLD_W,
  SKIRMISH_SUDDEN_DEATH_TIME,
  UNIT_TYPES,
  UNIT_ORDER,
  getMaxUnitsPerTeam
} from './config.js';
import {
  getDeployBounds,
  isValidDeploySpot,
  hasHighGround,
  isUnderTree,
  isInsideBush
} from './terrain.js';

const RANGED_TYPES = new Set(['arquero', 'mago', 'curandero']);
const isRangedType = (id) => RANGED_TYPES.has(id);

const AI_PROFILES = {
  easy: {
    statMult: 0.9, prepBudget: 11, goldRate: 0.3, baseDelay: 2.8, jitter: 1.6,
    randomChance: 0.45, allowSaveUp: false, terrainAware: false,
    emergencyAware: false, reactivePrep: false, synergyWeight: 0
  },
  normal: {
    statMult: 1.0, prepBudget: 14, goldRate: 0.35, baseDelay: 2.2, jitter: 1.4,
    randomChance: 0.15, allowSaveUp: true, terrainAware: true,
    emergencyAware: true, reactivePrep: true, synergyWeight: 1.0
  },
  hard: {
    statMult: 1.08, prepBudget: 18, goldRate: 0.4, baseDelay: 1.7, jitter: 1.1,
    randomChance: 0.05, allowSaveUp: true, terrainAware: true,
    emergencyAware: true, reactivePrep: true, synergyWeight: 1.5
  }
};

const PREP_PRESETS = [
  { key: 'balanced_mage', units: ['escudero', 'escudero', 'arquero', 'arquero', 'mago', 'espadachin', 'espadachin'] },
  { key: 'rush_dive', units: ['espadachin', 'espadachin', 'asesino', 'lancero', 'lancero', 'curandero', 'espadachin', 'espadachin'] },
  { key: 'sustain_wall', units: ['escudero', 'escudero', 'curandero', 'lancero', 'arquero', 'arquero', 'espadachin'] },
  { key: 'anti_tank_dive', units: ['escudero', 'escudero', 'mago', 'curandero', 'asesino'] }
];

export function getSkirmishAiProfile(difficulty = 'normal') {
  return AI_PROFILES[difficulty] || AI_PROFILES.normal;
}

function pickWeighted(entries) {
  const total = entries.reduce((sum, e) => sum + e.w, 0);
  let r = Math.random() * total;
  for (const e of entries) {
    r -= e.w;
    if (r <= 0) return e.value;
  }
  return entries[entries.length - 1].value;
}

function summarizeBattlefield(state) {
  const b = { total: 0, espadachin: 0, escudero: 0, lancero: 0, arquero: 0, mago: 0, asesino: 0, curandero: 0 };
  const r = { total: 0, espadachin: 0, escudero: 0, lancero: 0, arquero: 0, mago: 0, asesino: 0, curandero: 0 };
  for (const u of state.units) {
    if (u.hp <= 0) continue;
    const bag = u.team === 'blue' ? b : r;
    bag.total++;
    if (u.type in bag) bag[u.type]++;
  }
  b.ranged = b.arquero + b.mago;
  b.fast = b.espadachin + b.asesino;
  r.front = r.escudero + r.lancero + r.espadachin;
  return { b, r };
}

function getEmergencyRedIntruder(state) {
  let worst = null;
  let minY = 210;
  for (const u of state.units) {
    if (u.team === 'blue' && u.hp > 0 && u.y < minY) {
      minY = u.y;
      worst = u;
    }
  }
  return worst;
}

export function getRedPreferredLane(state) {
  let left = 0;
  let right = 0;
  for (const u of state.units) {
    if (u.team !== 'blue' || u.hp <= 0) continue;
    const costWeight = 0.75 + (UNIT_TYPES[u.type]?.cost || 1) * 0.25;
    const urgency = (1 + Math.max(0, (420 - u.y) / 260)) * costWeight;
    if (u.x < WORLD_W / 2) left += urgency;
    else right += urgency;
  }
  if (Math.abs(left - right) < 0.7) return null;
  return left > right ? 'left' : 'right';
}

export function findValidRedSpawn(state, isRanged, preferredSide = null, options = {}) {
  const bounds = getDeployBounds(state.currentMap, 'red');
  const midX = WORLD_W / 2;
  const { unitType = null, emergencyIntruder = null, terrainAware = false } = options || {};

  // Emergency melee intercept: spawn north of the raiding Blue unit (between intruder and Red banner)
  if (!isRanged && emergencyIntruder) {
    const safeMinY = bounds.yMin + 14;
    const maxY = Math.max(safeMinY + 12, Math.min(bounds.yMax - 12, emergencyIntruder.y - 10));
    const minY = Math.max(safeMinY, maxY - 38);
    for (let tries = 0; tries < 28; tries++) {
      const spread = tries < 16 ? 48 : 95;
      const x = Math.max(bounds.xMin + 16, Math.min(bounds.xMax - 16, emergencyIntruder.x + (Math.random() - 0.5) * spread * 2));
      const y = minY + Math.random() * Math.max(6, maxY - minY);
      if (isValidDeploySpot(state.currentMap, x, y, 'red')) return { x, y };
    }
  }

  const blueThreats = isRanged
    ? state.units.filter((u) => u.team === 'blue' && u.hp > 0 && u.y < bounds.yMax + 110)
    : [];

  let bestPos = null;
  let bestScore = -Infinity;

  for (let tries = 0; tries < 32; tries++) {
    let xMin = bounds.xMin + 20;
    let xMax = bounds.xMax - 20;
    const enforceLane = preferredSide && (tries < 24 || !bestPos);
    if (enforceLane && preferredSide === 'left') xMax = Math.max(xMin + 30, midX - 10);
    else if (enforceLane && preferredSide === 'right') xMin = Math.min(xMax - 30, midX + 10);

    const x = xMin + Math.random() * (xMax - xMin);
    const y = isRanged
      ? bounds.yMin + 28 + Math.random() * 90
      : bounds.yMax - 20 - Math.random() * 95;
    if (!isValidDeploySpot(state.currentMap, x, y, 'red')) continue;
    if (!isRanged && !terrainAware) return { x, y };

    let score = preferredSide && ((preferredSide === 'left') === (x < midX)) ? 50 : 0;
    if (isRanged) {
      let minDist = Infinity;
      for (const b of blueThreats) minDist = Math.min(minDist, Math.hypot(b.x - x, b.y - y));
      if (minDist < 105) score -= 120 + (105 - minDist);
      else if (minDist < 160) score -= (160 - minDist) * 0.4;
    }
    if (terrainAware) {
      if (isRanged && hasHighGround(state.currentMap, x, y, 'skirmish')) score += 35;
      if (isUnderTree(state.currentMap, x, y, 'skirmish')) score += unitType === 'arquero' ? 28 : (isRanged ? 14 : 0);
      if (isInsideBush(state.currentMap, x, y, 'skirmish')) score += isRanged ? 10 : 6;
    }
    if (score > bestScore) {
      bestScore = score;
      bestPos = { x, y };
      if (!terrainAware && score >= (preferredSide ? 50 : 0)) return bestPos;
    }
  }
  return bestPos || { x: WORLD_W / 2, y: 140 };
}

const UNIT_WEIGHT_RULES = {
  escudero: ({ b, r, synW, isSD }) => {
    let w = 1 + (b.arquero >= 2 ? 3.2 : 0) + (b.arquero >= 4 ? 1.6 : 0) + (r.front < 2 ? 1.8 : 0)
      + (b.asesino >= 1 && r.front < 3 ? 1.0 : 0)
      + (r.mago >= 1 && r.escudero === 1 ? 1.8 * synW : 0)
      + (r.curandero >= 1 && r.escudero === 1 && !isSD ? 1.5 * synW : 0);
    if (b.mago >= 2 && b.arquero === 0) w *= 0.55;
    return w;
  },
  lancero: ({ b, r, synW }) =>
    1 + (b.fast >= 2 ? 2.8 : 0) + (b.asesino >= 1 ? 1.0 : 0) + (r.front < 2 ? 1.2 : 0) + (r.lancero === 1 ? 1.4 * synW : 0),
  arquero: ({ b, r, synW }) => {
    let w = 1 + (r.front >= 2 && b.escudero < 2 ? 1.6 : 0) + (b.lancero >= 2 ? 2.4 : 0)
      + (r.escudero >= 1 && r.arquero === 0 && b.escudero < 3 ? 1.4 * synW : 0);
    if (b.escudero >= 3) w *= 0.3;
    else if (b.escudero >= 2) w *= 0.6;
    return w;
  },
  mago: ({ b, r, synW }) => {
    let w = 1 + (b.total >= 4 ? 2.8 : 0) + (b.escudero >= 2 ? 3.0 : 0) + (b.lancero >= 2 ? 2.4 : 0)
      + (b.curandero >= 1 ? 1.6 : 0) + (r.front >= 2 && r.mago === 0 ? 1.4 : 0)
      + (r.escudero >= 2 && r.mago === 0 ? 2.2 * synW : 0);
    if (b.arquero >= 3) w *= 0.5;
    if (r.mago >= 2) w *= 0.45;
    return w;
  },
  asesino: ({ b, r, synW }) => {
    let w = 1 + (b.mago >= 1 ? 4.2 : 0) + (b.mago >= 2 ? 2.4 : 0) + (b.arquero >= 2 ? 2.8 : 0)
      + (b.curandero >= 1 ? 2.2 : 0)
      + (r.espadachin >= 2 && r.asesino === 0 && (b.ranged >= 1 || b.curandero >= 1) ? 1.4 * synW : 0);
    if (b.lancero >= 2) w *= 0.35;
    if (r.asesino >= 2 && b.mago < 2) w *= 0.45;
    return w;
  },
  curandero: ({ r, synW, isSD }) => {
    let w = 1 + (r.front >= 2 && r.curandero === 0 ? 2.6 : (r.escudero >= 2 && r.curandero === 1 ? 1.0 : 0))
      + (r.escudero >= 2 && r.curandero === 0 ? 1.6 * synW : 0);
    if (r.curandero >= 2) w *= 0.15;
    if (isSD) w *= 0.25;
    return w;
  },
  espadachin: ({ b, r, synW }) => {
    let w = 1 + (r.total < 3 ? 1.2 : 0) + (r.espadachin === 3 && b.lancero < 2 ? 1.5 * synW : 0);
    if (b.lancero >= 2) w *= 0.4;
    return w;
  }
};

export function pickSmartRedUnit(state, candidates, { isEmergency = false } = {}) {
  if (candidates.length === 1) return candidates[0];
  const profile = getSkirmishAiProfile(state.difficulty);
  if (!isEmergency && Math.random() < profile.randomChance) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  const { b, r } = summarizeBattlefield(state);
  const ctx = {
    b, r,
    synW: profile.synergyWeight,
    isSD: state.gameMode !== 'defense' && (state.battleTime || 0) >= SKIRMISH_SUDDEN_DEATH_TIME
  };
  return pickWeighted(candidates.map((id) => {
    let w = UNIT_WEIGHT_RULES[id] ? UNIT_WEIGHT_RULES[id](ctx) : 1;
    if (isEmergency) {
      if (id === 'lancero' || id === 'escudero' || id === 'espadachin') w *= 1.6;
      else if (id === 'asesino' && b.mago >= 1) w *= 1.5;
      else if (id === 'curandero') w *= 0.15;
    }
    return { value: id, w: Math.max(0.05, w) };
  }));
}

export function spawnRedPrepArmyWith(state, spawnUnitFn) {
  const profile = getSkirmishAiProfile(state.difficulty);
  let budget = profile.prepBudget;
  const cap = getMaxUnitsPerTeam(state);
  const preferredLane = profile.reactivePrep ? getRedPreferredLane(state) : null;

  let chosen = PREP_PRESETS[Math.floor(Math.random() * PREP_PRESETS.length)].units;
  if (profile.reactivePrep) {
    const { b } = summarizeBattlefield(state);
    chosen = pickWeighted(PREP_PRESETS.map((p) => {
      let w = 1;
      if (p.key === 'anti_tank_dive' && (b.escudero >= 3 || b.mago >= 1 || b.ranged >= 3)) w += 3.0;
      if (p.key === 'balanced_mage' && (b.escudero >= 2 || b.fast >= 4)) w += 2.2;
      if (p.key === 'rush_dive' && (b.fast >= 3 || b.ranged >= 3)) w += 2.4;
      if (p.key === 'sustain_wall' && b.escudero < 3 && b.mago === 0) w += 1.6;
      return { value: p.units, w };
    }));
  }

  let spawnedCount = state.units.filter((u) => u.team === 'red' && u.hp > 0).length;
  chosen.forEach((typeId, idx) => {
    if (spawnedCount >= cap || budget < UNIT_TYPES[typeId].cost) return;
    const isRanged = isRangedType(typeId);
    const lane = preferredLane && (!isRanged || idx % 5 !== 4) ? preferredLane : null;
    const pos = findValidRedSpawn(state, isRanged, lane, { unitType: typeId, terrainAware: profile.terrainAware });
    spawnUnitFn(state, typeId, 'red', pos.x, pos.y);
    budget -= UNIT_TYPES[typeId].cost;
    spawnedCount++;
  });

  while (budget >= 1 && spawnedCount < cap) {
    const affordable = UNIT_ORDER.filter((id) => UNIT_TYPES[id].cost <= budget);
    if (!affordable.length) break;
    const pick = profile.reactivePrep
      ? pickSmartRedUnit(state, affordable)
      : affordable[Math.floor(Math.random() * affordable.length)];
    const pos = findValidRedSpawn(state, isRangedType(pick), preferredLane, { unitType: pick, terrainAware: profile.terrainAware });
    spawnUnitFn(state, pick, 'red', pos.x, pos.y);
    budget -= UNIT_TYPES[pick].cost;
    spawnedCount++;
  }
  state.redGold = 0;
  state.aiNextUnit = null;
}

export function updateSkirmishAi(state, stepDt, callbacks, spawnUnitFn, recalcSynergiesFn) {
  state.aiSpawnTimer -= stepDt;
  const redCap = getMaxUnitsPerTeam(state);
  const redCount = state.units.filter((u) => u.team === 'red' && u.hp > 0).length;
  if (state.aiSpawnTimer > 0 || redCount >= redCap) return;

  const profile = getSkirmishAiProfile(state.difficulty);
  const emergencyIntruder = profile.emergencyAware ? getEmergencyRedIntruder(state) : null;
  const criticalThreat = emergencyIntruder && emergencyIntruder.y < 175;
  let pick = null;

  if (criticalThreat && state.redGold >= 2) {
    state.aiNextUnit = null;
    const nonSword = UNIT_ORDER.filter((id) => UNIT_TYPES[id].cost <= state.redGold && id !== 'espadachin');
    const pool = nonSword.length ? nonSword : UNIT_ORDER.filter((id) => UNIT_TYPES[id].cost <= state.redGold);
    if (pool.length) pick = pickSmartRedUnit(state, pool, { isEmergency: true });
  } else if (profile.allowSaveUp) {
    if (state.redGold >= 1.5) {
      if (!state.aiNextUnit || !(state.aiNextUnit in UNIT_TYPES)) {
        state.aiNextUnit = pickSmartRedUnit(state, UNIT_ORDER);
      }
      if (state.redGold >= UNIT_TYPES[state.aiNextUnit].cost) {
        pick = state.aiNextUnit;
        state.aiNextUnit = null;
      }
    }
  } else if (state.redGold >= 2) {
    const affordable = UNIT_ORDER.filter((id) => UNIT_TYPES[id].cost <= state.redGold);
    if (affordable.length) pick = pickSmartRedUnit(state, affordable);
  }

  if (!pick) return;
  state.redGold -= UNIT_TYPES[pick].cost;
  const pos = findValidRedSpawn(state, isRangedType(pick), getRedPreferredLane(state), {
    unitType: pick,
    emergencyIntruder,
    terrainAware: profile.terrainAware
  });
  spawnUnitFn(state, pick, 'red', pos.x, pos.y);
  recalcSynergiesFn(state, callbacks.onSynergiesChange);
  state.aiSpawnTimer = profile.baseDelay + Math.random() * profile.jitter;
}
