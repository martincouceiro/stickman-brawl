import {
  WORLD_W,
  ARENA_LEFT,
  ARENA_RIGHT,
  ARENA_TOP,
  ARENA_BOTTOM,
  MAX_UNITS_PER_TEAM,
  RIVER_TOP,
  RIVER_BOTTOM,
  RIVER_CENTER,
  HILL,
  MAPS,
  UNIT_TYPES,
  UNIT_ORDER,
  DEFENSE_PATHS
} from './config.js';
import { Sound } from '../systems/sound.js';
import {
  isInsideHill,
  isInsideRamp,
  isInsideBush,
  isInsideMud,
  getDeployBounds,
  isValidDeploySpot,
  isOnBridgeX,
  getNearestBridge,
  getNearestRamp
} from './terrain.js';
import {
  getStageDef,
  pickRandomPerks,
  calculateStageStars,
  saveCampaignStageResult,
  awardCampaignWarGold
} from './defense.js';
import {
  getEndlessEnemyScales,
  getEndlessWaveDef,
  recordEndlessWaveCleared,
  saveEndlessRunResult
} from './endless.js';
import {
  recordStatIncrement,
  recordStatMax,
  evaluateAchievements
} from './achievements.js';

// Sample the same smooth quadratic curve drawn by the renderer so waves follow the exact road
const SAMPLED_DEFENSE_PATHS = {};
function getSampledDefenseRoads(mapKey) {
  if (SAMPLED_DEFENSE_PATHS[mapKey]) return SAMPLED_DEFENSE_PATHS[mapKey];
  const rawList = DEFENSE_PATHS[mapKey];
  if (!rawList) return null;
  const sampled = rawList.map((pts) => {
    if (pts.length <= 2) return pts;
    const out = [pts[0]];
    let prev = pts[0];
    for (let i = 1; i < pts.length - 1; i++) {
      const ctrl = pts[i];
      const end = { x: (pts[i].x + pts[i + 1].x) * 0.5, y: (pts[i].y + pts[i + 1].y) * 0.5 };
      const steps = 4;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        out.push({
          x: u * u * prev.x + 2 * u * t * ctrl.x + t * t * end.x,
          y: u * u * prev.y + 2 * u * t * ctrl.y + t * t * end.y
        });
      }
      prev = end;
    }
    out.push(pts[pts.length - 1]);
    return out;
  });
  SAMPLED_DEFENSE_PATHS[mapKey] = sampled;
  return sampled;
}

const MAX_PARTICLES = 110;
const MAX_FLOATING_TEXTS = 28;

export function spawnParticles(state, x, y, color, count) {
  const room = MAX_PARTICLES - state.particles.length;
  if (room <= 0) return;
  const n = Math.min(count, room);
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 30 + Math.random() * 85;
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 22,
      life: 0.32 + Math.random() * 0.25,
      maxLife: 0.57,
      size: 3 + Math.random() * 2.8,
      color
    });
  }
}

export function spawnFloatingText(state, x, y, text, color) {
  if (state.floatingTexts.length >= MAX_FLOATING_TEXTS) {
    state.floatingTexts.shift();
  }
  state.floatingTexts.push({
    x: x + (Math.random() - 0.5) * 14,
    y,
    text,
    color,
    life: 0.8,
    maxLife: 0.8
  });
}

export function spawnUnit(state, typeId, team, x, y, options = {}) {
  const def = UNIT_TYPES[typeId];
  const isBoss = Boolean(options.isBoss);
  let hp = def.hp;
  if (state.gameMode === 'defense') {
    if (team === 'blue') {
      const isMelee = typeId === 'espadachin' || typeId === 'escudero' || typeId === 'lancero' || typeId === 'asesino';
      const kbHp = isMelee ? (state.defense.meleeHpMult || 1) : 1;
      const unitHpMult = state.defense.unitMults?.[typeId]?.hpMult || 1;
      hp = Math.round(hp * state.defense.troopHpMult * kbHp * unitHpMult);
    }
    if (team === 'red') {
      const bossHpMult = typeId === 'escudero' ? 3.2 : 4.0;
      if (state.defense.isEndless) {
        const scales = getEndlessEnemyScales(state.defense.wave);
        const diffMult = state.difficulty === 'easy' ? 0.82 : (state.difficulty === 'hard' ? 1.22 : 1);
        hp = Math.round(hp * scales.hpScale * diffMult * (isBoss ? bossHpMult : 1));
      } else {
        const stage = getStageDef(state.defense.stageId);
        const heroicMult = state.defense.challengeMode === 'heroic' ? 1.22 : 1;
        hp = Math.round(hp * stage.hpScale * heroicMult * (isBoss ? bossHpMult : 1));
      }
    }
  } else if (!state.multiplayer && team === 'red') {
    const diffMult = state.difficulty === 'easy' ? 0.85 : (state.difficulty === 'hard' ? 1.18 : 1);
    hp = Math.round(hp * diffMult);
  }
  const paths = state.gameMode === 'defense' && team === 'red' ? DEFENSE_PATHS[state.currentMap] : null;
  const unitId = state.nextUnitId++;
  const unit = {
    id: unitId,
    type: typeId,
    team,
    isBoss,
    x,
    y,
    homeX: x,
    homeY: y,
    pathIdx: paths && paths.length > 0 ? unitId % paths.length : 0,
    waypointIdx: 0,
    laneOffset: (Math.random() - 0.5) * 18,
    z: 0,
    hp,
    maxHp: hp,
    shield: 0,
    lookX: 0,
    lookY: team === 'blue' ? -1 : 1,
    facing: team === 'blue' ? 1 : -1,
    cooldown: Math.random() * 0.25,
    walkPhase: Math.random() * Math.PI * 2,
    isMoving: false,
    attackAnim: 0,
    hitFlash: 0,
    shieldFlash: 0,
    inBush: isInsideBush(state.currentMap, x, y),
    revealTimer: 0,
    onHill: isInsideHill(state.currentMap, x, y),
    mudSplashTimer: 0,
    hasLeapt: false,
    isLeaping: false,
    leapProgress: 0,
    leapStartX: x,
    leapStartY: y,
    leapEndX: x,
    leapEndY: y,
    emboscadaReady: false
  };
  state.units.push(unit);
  spawnParticles(state, x, y - 6, team === 'blue' ? '#3b82f6' : '#ef4444', 6);
  return unit;
}

export function findValidRedSpawn(state, isRanged) {
  const bounds = getDeployBounds(state.currentMap, 'red');
  for (let tries = 0; tries < 25; tries++) {
    const x = bounds.xMin + 20 + Math.random() * (bounds.xMax - bounds.xMin - 40);
    const y = isRanged
      ? bounds.yMin + 30 + Math.random() * 85
      : bounds.yMax - 20 - Math.random() * 95;
    if (isValidDeploySpot(state.currentMap, x, y, 'red')) return { x, y };
  }
  return { x: WORLD_W / 2, y: 140 };
}

export function spawnRedPrepArmy(state) {
  let budget = state.difficulty === 'easy' ? 11 : (state.difficulty === 'hard' ? 18 : 14);
  const presets = [
    ['escudero', 'escudero', 'arquero', 'arquero', 'mago', 'espadachin', 'espadachin'],
    ['espadachin', 'espadachin', 'espadachin', 'espadachin', 'asesino', 'lancero', 'lancero', 'curandero'],
    ['escudero', 'escudero', 'curandero', 'lancero', 'arquero', 'arquero', 'espadachin'],
    ['escudero', 'escudero', 'mago', 'curandero', 'asesino']
  ];
  const chosen = presets[Math.floor(Math.random() * presets.length)];

  chosen.forEach((typeId) => {
    const def = UNIT_TYPES[typeId];
    if (budget >= def.cost) {
      const isRanged = typeId === 'arquero' || typeId === 'mago' || typeId === 'curandero';
      const pos = findValidRedSpawn(state, isRanged);
      spawnUnit(state, typeId, 'red', pos.x, pos.y);
      budget -= def.cost;
    }
  });
  while (budget >= 1) {
    const pos = findValidRedSpawn(state, false);
    spawnUnit(state, 'espadachin', 'red', pos.x, pos.y);
    budget -= 1;
  }
  state.redGold = 0;
}

export function recalculateSynergies(state, onSynergiesChange) {
  ['blue', 'red'].forEach((team) => {
    const c = { espadachin: 0, escudero: 0, lancero: 0, arquero: 0, mago: 0, asesino: 0, curandero: 0 };
    state.units.forEach((u) => {
      if (u.team === team && u.hp > 0 && u.type in c) c[u.type]++;
    });

    const syn = {
      falange: c.escudero >= 1 && c.arquero >= 1,
      horda: c.espadachin >= 4,
      barrera: c.lancero >= 2,
      arcano: c.escudero >= 2 && c.mago >= 1,
      emboscada: c.asesino >= 1 && c.espadachin >= 2,
      muro: c.escudero >= 2 && c.curandero >= 1
    };
    state.activeSynergies[team] = syn;

    if (syn.arcano) {
      state.units.forEach((u) => {
        if (u.team === team && u.type === 'mago' && !u._gotArcanoShield) {
          u.shield = 40;
          u._gotArcanoShield = true;
        }
      });
    }
  });

  const activeBlueSynCount = Object.values(state.activeSynergies.blue || {}).filter(Boolean).length;
  if (activeBlueSynCount >= 3) {
    recordStatMax('maxSynergies', activeBlueSynCount);
  }
  if (onSynergiesChange) onSynergiesChange();
}

function isUnitStealthedFrom(target, observer) {
  if (!target.inBush) return false;
  if (target.revealTimer > 0) return false;
  if (Math.hypot(target.x - observer.x, target.y - observer.y) <= 60) return false;
  return true;
}

function setLookDirection(u, tx, ty) {
  const dx = tx - u.x;
  const dy = ty - u.y;
  const d = Math.hypot(dx, dy) || 1;
  u.lookX = dx / d;
  u.lookY = dy / d;
  if (Math.abs(dx) > 4) u.facing = dx >= 0 ? 1 : -1;
}

function findNearest(u, list) {
  let best = null;
  let minD = Infinity;
  for (const e of list) {
    const d = Math.hypot(e.x - u.x, e.y - u.y);
    if (d < minD) {
      minD = d;
      best = e;
    }
  }
  return best;
}

function moveUnitWithTerrain(state, u, tx, ty, baseSpeed, dt) {
  const mapKey = state.currentMap;
  let destX = tx;
  let destY = ty;
  let speed = baseSpeed;

  // 1. Mud modifier (50% speed + brown splashes)
  if (isInsideMud(mapKey, u.x, u.y)) {
    speed *= 0.5;
    u.mudSplashTimer -= dt;
    if (u.mudSplashTimer <= 0) {
      u.mudSplashTimer = 0.22;
      state.particles.push({
        x: u.x + (Math.random() - 0.5) * 10,
        y: u.y,
        vx: (Math.random() - 0.5) * 30,
        vy: -22 - Math.random() * 18,
        life: 0.28,
        maxLife: 0.28,
        size: 2.5,
        color: '#78350f'
      });
    }
  }

  // 2. "Two Bridges" pathfinding (prevents ping-ponging or stalls across opposite bridges)
  if (mapKey === 'puentes') {
    const unitAbove = u.y < RIVER_TOP;
    const unitBelow = u.y > RIVER_BOTTOM;
    const onRiverSpan = !unitAbove && !unitBelow;
    const targetAbove = ty < RIVER_TOP;
    const targetBelow = ty > RIVER_BOTTOM;
    const targetOnSpan = !targetAbove && !targetBelow;

    if ((unitAbove && !targetAbove) || (unitBelow && !targetBelow)) {
      const bridge = targetOnSpan ? getNearestBridge(tx) : getNearestBridge(u.x);
      const onThisBridge = Math.abs(u.x - bridge.xCenter) <= 26;
      if (!onThisBridge) {
        destX = bridge.xCenter;
        destY = unitAbove ? RIVER_TOP - 10 : RIVER_BOTTOM + 10;
      } else {
        destX = bridge.xCenter;
        destY = targetOnSpan ? ty : (unitAbove ? RIVER_BOTTOM + 16 : RIVER_TOP - 16);
      }
    } else if (onRiverSpan) {
      const myBridge = getNearestBridge(u.x);
      const targetBridge = targetOnSpan ? getNearestBridge(tx) : myBridge;
      if (targetOnSpan && targetBridge.xCenter !== myBridge.xCenter) {
        destX = myBridge.xCenter;
        destY = u.y < RIVER_CENTER ? RIVER_TOP - 16 : RIVER_BOTTOM + 16;
      } else {
        destX = myBridge.xCenter;
        destY = targetBelow ? RIVER_BOTTOM + 16 : targetAbove ? RIVER_TOP - 16 : ty;
      }
    }
  }

  // 3. "Central Hill" pathfinding (side ramps + routing around flat cliffs)
  if (mapKey === 'colina') {
    const targetOnHill = isInsideHill(mapKey, tx, ty);
    const onRamp = isInsideRamp(mapKey, u.x, u.y);
    if (onRamp) speed *= 0.7;

    if (u.onHill && !targetOnHill) {
      const ramp = getNearestRamp(u.x, u.y);
      destX = ramp.outX;
      destY = ramp.yCenter;
    } else if (!u.onHill && targetOnHill) {
      const ramp = getNearestRamp(u.x, u.y);
      const nearMouth = Math.hypot(u.x - ramp.outX, u.y - ramp.yCenter) < 18;
      if (!onRamp && !nearMouth) {
        destX = ramp.outX;
        destY = ramp.yCenter;
      } else {
        destX = ramp.inX;
        destY = ramp.yCenter;
      }
    } else if (!u.onHill && !targetOnHill && !onRamp) {
      // Clean, oscillation-free routing around the Central Hill
      const pad = 10;
      const hxMin = HILL.xMin - pad;
      const hxMax = HILL.xMax + pad;
      const hyMin = HILL.yMin - pad;
      const hyMax = HILL.yMax + pad;

      // Check whether the straight segment (u -> target) crosses the hill bounding box
      const minX = Math.min(u.x, tx), maxX = Math.max(u.x, tx);
      const minY = Math.min(u.y, ty), maxY = Math.max(u.y, ty);
      const boxesOverlap = maxX >= hxMin && minX <= hxMax && maxY >= hyMin && minY <= hyMax;

      if (boxesOverlap) {
        const goLeft = u.x < HILL.xMin ? true : u.x > HILL.xMax ? false : (u.x <= WORLD_W / 2);
        // Clear outer lane (outside side ramps 84..132 and 318..366)
        const flankX = goLeft ? 68 : WORLD_W - 68;

        if (u.y < hyMin && ty > hyMax) {
          if (u.x > 76 && u.x < WORLD_W - 76) {
            destX = flankX;
            destY = hyMin - 6;
          } else {
            destX = flankX;
            destY = hyMax + 18;
          }
        } else if (u.y > hyMax && ty < hyMin) {
          if (u.x > 76 && u.x < WORLD_W - 76) {
            destX = flankX;
            destY = hyMax + 6;
          } else {
            destX = flankX;
            destY = hyMin - 18;
          }
        } else if (u.y >= hyMin && u.y <= hyMax) {
          destX = flankX;
          destY = ty < u.y ? hyMin - 18 : hyMax + 18;
        }
      }
    }
  }

  // 4. Base movement + smooth sliding around circular rocks/walls
  const dx = destX - u.x;
  const dy = destY - u.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 1) {
    let vx = dx / dist;
    let vy = dy / dist;

    const rocks = MAPS[mapKey].rocks;
    for (const rk of rocks) {
      const rx = u.x - rk.x;
      const ry = u.y - rk.y;
      const rDist = Math.hypot(rx, ry);
      const avoidR = rk.r + 22;
      if (rDist > 0.1 && rDist < avoidR) {
        const tx1 = -ry / rDist;
        const ty1 = rx / rDist;
        const dot = tx1 * vx + ty1 * vy;
        const sign = dot >= 0 ? 1 : -1;
        const weight = (avoidR - rDist) / avoidR;
        vx += tx1 * sign * weight * 1.4;
        vy += ty1 * sign * weight * 1.4;
      }
    }

    const vLen = Math.hypot(vx, vy) || 1;
    const prevX = u.x;
    const prevY = u.y;
    const wasOnHill = u.onHill;
    u.x += (vx / vLen) * speed * dt;
    u.y += (vy / vLen) * speed * dt;

    if (mapKey === 'colina' && !isInsideRamp(mapKey, u.x, u.y) && !isInsideRamp(mapKey, prevX, prevY)) {
      const nowOnHill = isInsideHill(mapKey, u.x, u.y);
      if (wasOnHill !== nowOnHill) {
        if (isInsideHill(mapKey, u.x, prevY) === wasOnHill) {
          u.y = prevY;
        } else if (isInsideHill(mapKey, prevX, u.y) === wasOnHill) {
          u.x = prevX;
        } else {
          u.x = prevX;
          u.y = prevY;
        }
      }
    }

    u.isMoving = true;
    u.walkPhase += dt * (speed * 0.19);
  }
}

function playSfx(type, callbacks) {
  Sound.play(type);
  if (callbacks && callbacks.onSound) callbacks.onSound(type);
}

function damageBanner(state, banner, amount, callbacks) {
  banner.hp = Math.max(0, banner.hp - amount);
  banner.hitFlash = 1;
  state.screenShake = Math.max(state.screenShake, 4.5);
  playSfx('banner', callbacks);
  spawnFloatingText(state, banner.x, banner.y - 52, `-${amount}`, '#dc2626');
  spawnParticles(state, banner.x, banner.y - 26, '#fbbf24', 5);
  if (callbacks.onHudChange) callbacks.onHudChange();
}

function applyDamage(state, target, amount, isArrow, isCrit = false, callbacks = null) {
  let dmg = amount;
  if (isArrow && target.type === 'escudero') {
    dmg = Math.round(dmg * 0.5);
    target.shieldFlash = 1;
    playSfx('shield', callbacks);
  }
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, dmg);
    target.shield -= absorbed;
    dmg -= absorbed;
  }
  target.hp -= dmg;
  target.hitFlash = 1;
  spawnFloatingText(
    state,
    target.x,
    target.y - 30 - (target.onHill ? 10 : 0),
    isCrit ? `¡CRÍTICO -${dmg}!` : `-${dmg}`,
    isCrit ? '#e11d48' : '#dc2626'
  );
}

function performAttack(state, u, target, def, syn, isBanner, callbacks) {
  const hillOffset = u.onHill ? 10 : 0;
  let dmgMult = 1;
  if (state.gameMode === 'defense') {
    if (u.team === 'blue') {
      const unitDmgMult = state.defense.unitMults?.[u.type]?.dmgMult || 1;
      dmgMult = state.defense.troopDmgMult * unitDmgMult;
      if (u.type === 'arquero') dmgMult *= (state.defense.archerDmgMult || 1);
      if (u.type === 'mago') dmgMult *= (state.defense.magicHealMult || 1);
    } else {
      const bossDmgMult = u.type === 'mago' ? 1.35 : 1.7;
      if (state.defense.isEndless) {
        const scales = getEndlessEnemyScales(state.defense.wave);
        const diffMult = state.difficulty === 'easy' ? 0.82 : (state.difficulty === 'hard' ? 1.22 : 1);
        dmgMult = scales.dmgScale * diffMult * (u.isBoss ? bossDmgMult : 1);
      } else {
        const stage = getStageDef(state.defense.stageId);
        const heroicDmgMult = state.defense.challengeMode === 'heroic' ? 1.22 : 1;
        dmgMult = stage.dmgScale * heroicDmgMult * (u.isBoss ? bossDmgMult : 1);
      }
    }
  } else if (!state.multiplayer && u.team === 'red') {
    dmgMult = state.difficulty === 'easy' ? 0.85 : (state.difficulty === 'hard' ? 1.18 : 1);
  }
  const scaledDmg = Math.round(def.dmg * dmgMult);

  if (u.type === 'arquero') {
    playSfx('arrow', callbacks);
    state.projectiles.push({
      type: 'arrow',
      team: u.team,
      x: u.x + u.lookX * 12,
      y: u.y - 16 - hillOffset + u.lookY * 6,
      tx: target.x,
      ty: isBanner ? target.y - 24 : target.y - 14,
      targetId: isBanner ? null : target.id,
      isBanner,
      dmg: scaledDmg,
      speed: 390
    });
  } else if (u.type === 'mago') {
    state.projectiles.push({
      type: 'orb',
      team: u.team,
      x: u.x + u.lookX * 12,
      y: u.y - 22 - hillOffset,
      tx: target.x,
      ty: isBanner ? target.y - 20 : target.y - 12,
      targetId: isBanner ? null : target.id,
      isBanner,
      dmg: scaledDmg,
      speed: 265,
      radius: 60
    });
  } else {
    let dmg = scaledDmg;
    let isCrit = false;
    if (!isBanner && u.type === 'lancero' && UNIT_TYPES[target.type].speed > 55) {
      dmg *= 2;
    }
    if (u.type === 'asesino' && u.emboscadaReady) {
      dmg = Math.round(dmg * 1.5);
      u.emboscadaReady = false;
      isCrit = true;
    }

    if (isBanner) {
      damageBanner(state, target, dmg, callbacks);
    } else {
      playSfx('sword', callbacks);
      applyDamage(state, target, dmg, false, isCrit, callbacks);
      if (u.type === 'lancero' && syn.barrera) {
        const prevTx = target.x;
        const prevTy = target.y;
        const dx = target.x - u.x;
        const dy = target.y - u.y;
        const d = Math.hypot(dx, dy) || 1;
        target.x += (dx / d) * 15;
        target.y += (dy / d) * 15;
        if (
          state.currentMap === 'colina' &&
          isInsideHill('colina', target.x, target.y) !== target.onHill &&
          !isInsideRamp('colina', target.x, target.y)
        ) {
          target.x = prevTx;
          target.y = prevTy;
        }
      }
    }

    if (u.type === 'espadachin') {
      state.effects.push({
        type: 'slash',
        x: u.x + u.lookX * 16,
        y: u.y - 15 - hillOffset + u.lookY * 12,
        angle: Math.atan2(u.lookY, u.lookX),
        life: 0.18,
        maxLife: 0.18
      });
    }
  }
}

function returnToDefensePost(state, u, speed, dt) {
  const hx = Number.isFinite(u.homeX) ? u.homeX : u.x;
  const hy = Number.isFinite(u.homeY) ? u.homeY : u.y;
  const d = Math.hypot(hx - u.x, hy - u.y);
  if (d > 4) {
    setLookDirection(u, hx, hy);
    moveUnitWithTerrain(state, u, hx, hy, speed, dt);
  } else {
    u.x = hx;
    u.y = hy;
    u.isMoving = false;
    u.lookX = 0;
    u.lookY = -1;
  }
}

function updateUnit(state, u, dt, callbacks) {
  const def = UNIT_TYPES[u.type];
  const syn = state.activeSynergies[u.team];

  if (u.attackAnim > 0) u.attackAnim = Math.max(0, u.attackAnim - dt * 4.5);
  if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt * 7);
  if (u.shieldFlash > 0) u.shieldFlash = Math.max(0, u.shieldFlash - dt * 5);
  if (u.revealTimer > 0) u.revealTimer = Math.max(0, u.revealTimer - dt);
  if (u.cooldown > 0) u.cooldown -= dt;

  // Assassin parabolic leap
  if (u.isLeaping) {
    u.leapProgress += dt * 1.85;
    if (u.leapProgress >= 1) {
      u.isLeaping = false;
      u.z = 0;
      u.x = u.leapEndX;
      u.y = u.leapEndY;
      if (syn.emboscada) u.emboscadaReady = true;
      spawnParticles(state, u.x, u.y, '#64748b', 8);
    } else {
      const t = u.leapProgress;
      u.x = u.leapStartX + (u.leapEndX - u.leapStartX) * t;
      u.y = u.leapStartY + (u.leapEndY - u.leapStartY) * t;
      u.z = Math.sin(t * Math.PI) * 110;
      if (Math.random() < 0.55) {
        state.particles.push({
          x: u.x,
          y: u.y - u.z - 10,
          vx: 0,
          vy: 0,
          life: 0.24,
          maxLife: 0.24,
          size: 4.5,
          color: 'rgba(15,23,42,0.45)'
        });
      }
    }
    return;
  }

  const rangeMult = u.onHill ? 1.2 : 1.0;
  const isDefenseBlue = state.gameMode === 'defense' && u.team === 'blue';

  // Healer: heals the wounded ally with the lowest HP percentage
  if (u.type === 'curandero') {
    const healRange = def.range * rangeMult * (isDefenseBlue ? 1.15 : 1.0);
    const allies = state.units.filter((a) => {
      if (a.team !== u.team || a.id === u.id || a.hp <= 0) return false;
      if (isDefenseBlue) {
        return Math.hypot(a.x - u.x, a.y - u.y) <= healRange;
      }
      return true;
    });
    let target = null;
    let lowestRatio = 1.01;
    allies.forEach((a) => {
      const r = a.hp / a.maxHp;
      if (r < lowestRatio) {
        lowestRatio = r;
        target = a;
      }
    });
    if (!target) {
      if (state.gameMode === 'defense' && u.team === 'red') {
        const b = state.banners.blue;
        setLookDirection(u, b.x, b.y);
        moveUnitWithTerrain(state, u, b.x, b.y, def.speed, dt);
        return;
      }
      if (isDefenseBlue) {
        returnToDefensePost(state, u, def.speed, dt);
        return;
      }
      u.isMoving = false;
      return;
    }

    const dist = Math.hypot(target.x - u.x, target.y - u.y);
    setLookDirection(u, target.x, target.y);

    if (!isDefenseBlue && dist > def.range * rangeMult) {
      moveUnitWithTerrain(state, u, target.x, target.y, def.speed, dt);
    } else if (dist <= healRange) {
      if (isDefenseBlue && Math.hypot(u.homeX - u.x, u.homeY - u.y) > 5) {
        returnToDefensePost(state, u, def.speed, dt);
      } else {
        u.isMoving = false;
      }
      if (u.cooldown <= 0 && target.hp < target.maxHp) {
        u.cooldown = 1 / def.rate;
        u.attackAnim = 1;
        u.revealTimer = 1.5;
        const monkUpgradeMult = isDefenseBlue ? (state.defense.unitMults?.curandero?.dmgMult || 1) : 1;
        let healAmt = isDefenseBlue
          ? Math.round(def.dmg * state.defense.troopDmgMult * (state.defense.magicHealMult || 1) * monkUpgradeMult)
          : def.dmg;
        if (syn.muro && target.type === 'escudero') healAmt = Math.round(healAmt * 1.3);
        target.hp = Math.min(target.maxHp, target.hp + healAmt);
        playSfx('heal', callbacks);
        spawnFloatingText(state, target.x, target.y - 32, `+${healAmt}`, '#16a34a');
        state.effects.push({ type: 'heal', x: target.x, y: target.y - 16, life: 0.6, maxLife: 0.6 });
      }
    }
    return;
  }

  // Find visible enemies (respecting bush stealth)
  const visibleEnemies = state.units.filter(
    (e) => e.team !== u.team && e.hp > 0 && !isUnitStealthedFrom(e, u)
  );
  const enemyBanner = u.team === 'blue' ? state.banners.red : state.banners.blue;
  const isRangedDefense = isDefenseBlue && (u.type === 'arquero' || u.type === 'mago');
  const queueEmpty = (state.defense?.spawnQueue || []).length === 0;

  // In Defend the Tower, each blue troop holds its tactical post (Kingdom Rush style)
  // Never cross into the enemy side (y < 340) to chase enemies still marching down.
  const defenseLineY = state.currentMap === 'puentes' ? RIVER_BOTTOM - 8 : 340;
  const guardEnemies = isDefenseBlue
    ? visibleEnemies.filter((e) => {
        const hx = Number.isFinite(u.homeX) ? u.homeX : u.x;
        const hy = Number.isFinite(u.homeY) ? u.homeY : u.y;
        if (isRangedDefense) {
          return Math.hypot(e.x - u.x, e.y - u.y) <= def.range * rangeMult;
        }
        if (e.y < defenseLineY) return false;
        return Math.hypot(e.x - hx, e.y - hy) <= 145 || e.y >= hy - 110;
      })
    : visibleEnemies;

  // Assassin leap toward visible backline (in Campaign only once the enemy enters guard zone)
  const leapPool = isDefenseBlue ? guardEnemies : visibleEnemies;
  if (u.type === 'asesino' && !u.hasLeapt && leapPool.length > 0) {
    const nearest = findNearest(u, leapPool);
    if (nearest && Math.hypot(nearest.x - u.x, nearest.y - u.y) < 195) {
      const priority = leapPool.filter(
        (e) => e.type === 'arquero' || e.type === 'mago' || e.type === 'curandero'
      );
      const pool = priority.length > 0 ? priority : leapPool;
      let farthest = pool[0];
      let maxD = -1;
      pool.forEach((e) => {
        const d = Math.hypot(e.x - u.x, e.y - u.y);
        if (d > maxD) {
          maxD = d;
          farthest = e;
        }
      });
      u.hasLeapt = true;
      u.isLeaping = true;
      u.leapProgress = 0;
      u.leapStartX = u.x;
      u.leapStartY = u.y;
      u.leapEndX = Math.max(ARENA_LEFT + 12, Math.min(ARENA_RIGHT - 12, farthest.x));
      u.leapEndY = Math.max(
        ARENA_TOP + 12,
        Math.min(ARENA_BOTTOM - 12, farthest.y + (u.team === 'blue' ? -18 : 18))
      );
      setLookDirection(u, u.leapEndX, u.leapEndY);
      playSfx('whoosh', callbacks);
      return;
    }
  }

  let target = findNearest(u, isDefenseBlue ? guardEnemies : visibleEnemies);
  let targetingBanner = false;

  if (isDefenseBlue) {
    if (!target) {
      if (queueEmpty) {
        // Only clear stragglers on our side (e.g. enemies hidden in bushes)
        // or if stuck near the top for > 8s without advancing (anti-softlock safety net).
        const hasBlueMelee = isRangedDefense && state.units.some(
          (a) => a.team === 'blue' && a.hp > 0 && a.type !== 'arquero' && a.type !== 'mago' && a.type !== 'curandero'
        );
        if (!hasBlueMelee) {
          const allowUpperFlush = (state.defense?.stragglerTimer || 0) > 8;
          const stragglers = state.units.filter(
            (e) => e.team !== u.team && e.hp > 0 && (allowUpperFlush || e.y >= defenseLineY)
          );
          const straggler = findNearest(u, stragglers);
          if (straggler) {
            target = straggler;
          }
        }
      }
      if (!target) {
        returnToDefensePost(state, u, def.speed, dt);
        return;
      }
    }
  }

  const distToBanner = Math.hypot(enemyBanner.x - u.x, enemyBanner.y - u.y);
  const distToEnemy = target ? Math.hypot(target.x - u.x, target.y - u.y) : Infinity;
  const isDefenseRed = state.gameMode === 'defense' && u.team === 'red';

  // In Defend the Tower, enemy waves march along the winding road (Kingdom Rush style).
  // Ranged enemies (archers/mages) must cross into the defensive zone before stopping to fire
  // and use a reduced tactical range (<=120px) so they cannot snipe safely out of defender reach.
  const isRedRangedDefense = isDefenseRed && (u.type === 'arquero' || u.type === 'mago');
  const redMaxDefenseRange = isRedRangedDefense ? Math.min(def.range * rangeMult, 120) : def.range * rangeMult;
  if (isDefenseRed) {
    const mustKeepMarching = isRedRangedDefense && u.y < defenseLineY;
    const aggroDist = isRedRangedDefense ? redMaxDefenseRange : Math.max(92, def.range * rangeMult);
    const roadPaths = getSampledDefenseRoads(state.currentMap);
    const road = roadPaths && roadPaths[u.pathIdx % roadPaths.length];
    if (road && (mustKeepMarching || !target || distToEnemy > aggroDist) && distToBanner > redMaxDefenseRange + 26) {
      let wpIdx = Math.min(u.waypointIdx || 0, road.length - 1);
      // Never backtrack to a passed waypoint after combat detour: advance to the nearest forward point
      let bestAheadIdx = wpIdx;
      let bestAheadDist = Math.hypot(road[wpIdx].x - u.x, road[wpIdx].y - u.y);
      const lookMax = Math.min(road.length - 1, wpIdx + 6);
      for (let k = wpIdx + 1; k <= lookMax; k++) {
        const d = Math.hypot(road[k].x - u.x, road[k].y - u.y);
        if (d < bestAheadDist) {
          bestAheadDist = d;
          bestAheadIdx = k;
        }
      }
      wpIdx = bestAheadIdx;
      const offsetScale = (state.currentMap === 'puentes' && u.y > RIVER_TOP - 24 && u.y < RIVER_BOTTOM + 24) ? 0.35 : 1;
      const getWpPos = (idx) => {
        const pt = road[idx];
        const isLast = idx >= road.length - 1;
        return {
          x: isLast ? pt.x : Math.max(ARENA_LEFT + 14, Math.min(ARENA_RIGHT - 14, pt.x + (u.laneOffset || 0) * offsetScale)),
          y: pt.y
        };
      };
      let dest = getWpPos(wpIdx);
      while (Math.hypot(dest.x - u.x, dest.y - u.y) <= 20 && wpIdx < road.length - 1) {
        wpIdx++;
        dest = getWpPos(wpIdx);
      }
      u.waypointIdx = wpIdx;
      setLookDirection(u, dest.x, dest.y);
      let moveSpeed = def.speed;
      if (u.type === 'espadachin' && syn.horda) moveSpeed *= 1.25;
      moveUnitWithTerrain(state, u, dest.x, dest.y, moveSpeed, dt);
      return;
    }
  }

  if (!isDefenseBlue && (!target || distToBanner + 25 < distToEnemy)) {
    target = enemyBanner;
    targetingBanner = true;
  }

  const dist = targetingBanner ? distToBanner : distToEnemy;
  const baseEffectiveRange = isRedRangedDefense ? redMaxDefenseRange : def.range * rangeMult;
  const effectiveRange = targetingBanner ? baseEffectiveRange + 22 : baseEffectiveRange;
  setLookDirection(u, target.x, target.y);

  let moveSpeed = def.speed;
  if (u.type === 'espadachin' && syn.horda) moveSpeed *= 1.25;

  if (dist > effectiveRange) {
    moveUnitWithTerrain(state, u, target.x, target.y, moveSpeed, dt);
  } else {
    u.isMoving = false;
    if (u.cooldown <= 0) {
      let rate = def.rate;
      if (u.type === 'arquero' && syn.falange) rate *= 1.25;
      u.cooldown = 1 / rate;
      u.attackAnim = 1;
      u.revealTimer = 1.5;
      performAttack(state, u, target, def, syn, targetingBanner, callbacks);
    }
  }
}

function updateProjectiles(state, dt, callbacks) {
  const rocks = MAPS[state.currentMap].rocks;
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    let target = null;
    if (p.isBanner) {
      target = p.team === 'blue' ? state.banners.red : state.banners.blue;
      p.tx = target.x;
      p.ty = target.y - 24;
    } else {
      target = state.units.find((u) => u.id === p.targetId && u.hp > 0);
      if (target) {
        p.tx = target.x;
        p.ty = target.y - 14 - (target.onHill ? 10 : 0);
      }
    }

    const dx = p.tx - p.x;
    const dy = p.ty - p.y;
    const dist = Math.hypot(dx, dy);

    const stepDist = p.speed * dt;
    const hitRadius = Math.max(14, stepDist);

    if (p.type === 'arrow' && rocks.length > 0) {
      let blocked = false;
      const nx = dist > 0.01 ? p.x + (dx / dist) * Math.min(dist, stepDist) : p.tx;
      const ny = dist > 0.01 ? p.y + (dy / dist) * Math.min(dist, stepDist) : p.ty;
      for (let s = 0; s <= 2 && !blocked; s++) {
        const f = s / 2;
        const sx = p.x + (nx - p.x) * f;
        const sy = p.y + (ny - p.y) * f;
        for (const rk of rocks) {
          if (Math.hypot(sx - rk.x, sy - (rk.y - 6)) < rk.r) {
            blocked = true;
            p.x = sx;
            p.y = sy;
            break;
          }
        }
      }
      if (blocked) {
        playSfx('clink', callbacks);
        spawnParticles(state, p.x, p.y, '#fef08a', 6);
        state.projectiles.splice(i, 1);
        continue;
      }
    }

    if (dist <= hitRadius) {
      if (p.type === 'arrow') {
        if (p.isBanner && target) damageBanner(state, target, p.dmg, callbacks);
        else if (target) applyDamage(state, target, p.dmg, true, false, callbacks);
      } else if (p.type === 'orb') {
        playSfx('mage', callbacks);
        state.screenShake = Math.max(state.screenShake, 5.5);
        state.effects.push({
          type: 'aoe',
          x: p.tx,
          y: p.ty + 10,
          radius: p.radius,
          life: 0.35,
          maxLife: 0.35
        });
        if (p.isBanner && target) damageBanner(state, target, p.dmg, callbacks);
        state.units.forEach((e) => {
          if (e.team !== p.team && e.hp > 0) {
            if (Math.hypot(e.x - p.tx, (e.y - 10) - p.ty) <= p.radius) {
              applyDamage(state, e, p.dmg, false, false, callbacks);
            }
          }
        });
      }
      state.projectiles.splice(i, 1);
    } else {
      p.x += (dx / dist) * p.speed * dt;
      p.y += (dy / dist) * p.speed * dt;
      p.angle = Math.atan2(dy, dx);
    }
  }
}

function updateEffectsAndParticles(state, dt) {
  for (let i = state.effects.length - 1; i >= 0; i--) {
    state.effects[i].life -= dt;
    if (state.effects[i].life <= 0) state.effects.splice(i, 1);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 180 * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const t = state.floatingTexts[i];
    t.y -= 28 * dt;
    t.life -= dt;
    if (t.life <= 0) state.floatingTexts.splice(i, 1);
  }
}

export function updateSimulation(state, dt, callbacks = {}) {
  state.animTime = (state.animTime || 0) + dt;
  if (state.isPaused) return;
  const stepDt = dt * state.gameSpeed;

  if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 28);
  if (state.banners.blue.hitFlash > 0) state.banners.blue.hitFlash = Math.max(0, state.banners.blue.hitFlash - dt * 6);
  if (state.banners.red.hitFlash > 0) state.banners.red.hitFlash = Math.max(0, state.banners.red.hitFlash - dt * 6);

  if (state.phase === 'prep') {
    state.units.forEach((u) => {
      u.walkPhase += dt * 2.8;
    });
    updateEffectsAndParticles(state, dt);
    return;
  }

  if (state.phase === 'battle') {
    // Economy: +0.5 gold/sec in Skirmish/1v1 (in Defend the Tower only kills + wave clear)
    if (state.gameMode !== 'defense') {
      const prevBlueInt = Math.floor(state.blueGold);
      const redGoldRate = !state.multiplayer
        ? (state.difficulty === 'easy' ? 0.38 : (state.difficulty === 'hard' ? 0.65 : 0.5))
        : 0.5;
      state.blueGold = Math.min(25, state.blueGold + 0.5 * stepDt);
      state.redGold = Math.min(25, state.redGold + redGoldRate * stepDt);
      if (Math.floor(state.blueGold) !== prevBlueInt && callbacks.onHudChange) {
        callbacks.onHudChange();
      }
    }

    // Red AI reinforcements (Skirmish vs AI only)
    if (!state.multiplayer && state.gameMode === 'skirmish') {
      state.aiSpawnTimer -= stepDt;
      const redCount = state.units.filter((u) => u.team === 'red' && u.hp > 0).length;
      if (state.aiSpawnTimer <= 0 && state.redGold >= 2 && redCount < MAX_UNITS_PER_TEAM) {
        const affordable = UNIT_ORDER.filter((id) => UNIT_TYPES[id].cost <= state.redGold);
        if (affordable.length > 0) {
          const pick = affordable[Math.floor(Math.random() * affordable.length)];
          state.redGold -= UNIT_TYPES[pick].cost;
          const isRanged = pick === 'arquero' || pick === 'mago' || pick === 'curandero';
          const pos = findValidRedSpawn(state, isRanged);
          spawnUnit(state, pick, 'red', pos.x, pos.y);
          recalculateSynergies(state, callbacks.onSynergiesChange);
          const baseDelay = state.difficulty === 'easy' ? 3.0 : (state.difficulty === 'hard' ? 1.7 : 2.3);
          const jitter = state.difficulty === 'easy' ? 2.0 : (state.difficulty === 'hard' ? 1.3 : 1.7);
          state.aiSpawnTimer = baseDelay + Math.random() * jitter;
        }
      }
    }

    // Defend the Tower mode: waves from top portal + active defensive Tower
    if (state.gameMode === 'defense') {
      const def = state.defense;
      def.waveTime += stepDt;

      // 1. Spawn scheduled wave enemies
      while (def.spawnQueue.length > 0 && def.waveTime >= def.spawnQueue[0].spawnAt) {
        const next = def.spawnQueue.shift();
        const sx = ARENA_LEFT + 60 + Math.random() * (ARENA_RIGHT - ARENA_LEFT - 120);
        const sy = ARENA_TOP + 34 + Math.random() * 24;
        spawnUnit(state, next.type, 'red', sx, sy, { isBoss: next.isBoss });
        recalculateSynergies(state, callbacks.onSynergiesChange);
      }

      // 2. Automatic arrow volleys from the Blue Tower
      def.towerCooldown -= stepDt;
      if (def.towerCooldown <= 0) {
        const tower = state.banners.blue;
        const enemiesInRange = state.units.filter(
          (e) =>
            e.team === 'red' &&
            e.hp > 0 &&
            !(e.inBush && e.revealTimer <= 0) &&
            Math.hypot(e.x - tower.x, e.y - tower.y) <= def.towerRange
        );
        if (enemiesInRange.length > 0) {
          const nearest = findNearest(tower, enemiesInRange);
          def.towerCooldown = 1 / def.towerRate;
          playSfx('arrow', callbacks);
          state.projectiles.push({
            type: 'arrow',
            team: 'blue',
            x: tower.x,
            y: tower.y - 44,
            tx: nearest.x,
            ty: nearest.y - 14,
            targetId: nearest.id,
            isBanner: false,
            dmg: def.towerDmg,
            speed: 440
          });
        }
      }
    }

    // Update units
    for (let i = 0; i < state.units.length; i++) {
      updateUnit(state, state.units[i], stepDt, callbacks);
    }

    // Soft separation between unit capsules (with nudge for exact overlap and cliff bounds)
    for (let i = 0; i < state.units.length; i++) {
      for (let j = i + 1; j < state.units.length; j++) {
        const a = state.units[i];
        const b = state.units[j];
        if (a.isLeaping || b.isLeaping) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = 19;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.45 * stepDt * 10;
          const nx = dist > 0.001 ? dx / dist : (i % 2 === 0 ? 1 : -1);
          const ny = dist > 0.001 ? dy / dist : 0;
          const prevAx = a.x, prevAy = a.y, prevBx = b.x, prevBy = b.y;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
          if (state.currentMap === 'colina') {
            if (isInsideHill('colina', a.x, a.y) !== a.onHill && !isInsideRamp('colina', a.x, a.y)) {
              a.x = prevAx; a.y = prevAy;
            }
            if (isInsideHill('colina', b.x, b.y) !== b.onHill && !isInsideRamp('colina', b.x, b.y)) {
              b.x = prevBx; b.y = prevBy;
            }
          }
        }
      }
    }

    // Resolve circular collisions with rocks/walls, arena bounds, and river
    const rocks = MAPS[state.currentMap].rocks;
    state.units.forEach((u) => {
      if (!u.isLeaping) {
        for (const rk of rocks) {
          const dx = u.x - rk.x;
          const dy = u.y - rk.y;
          const d = Math.hypot(dx, dy);
          const minD = rk.r + 11;
          if (d < minD) {
            const nx = d > 0.01 ? dx / d : 1;
            const ny = d > 0.01 ? dy / d : 0;
            u.x = rk.x + nx * minD;
            u.y = rk.y + ny * minD;
          }
        }
        if (state.currentMap === 'puentes' && u.y > RIVER_TOP - 6 && u.y < RIVER_BOTTOM + 6) {
          if (!isOnBridgeX(u.x)) {
            const bridge = getNearestBridge(u.x);
            if (Math.abs(u.x - bridge.xCenter) < 42) {
              u.x = Math.max(bridge.xMin + 8, Math.min(bridge.xMax - 8, u.x));
            } else {
              u.y = u.y < RIVER_CENTER ? RIVER_TOP - 7 : RIVER_BOTTOM + 7;
            }
          }
        }
      }
      u.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, u.x));
      u.y = Math.max(ARENA_TOP, Math.min(ARENA_BOTTOM, u.y));
      u.inBush = isInsideBush(state.currentMap, u.x, u.y);
      u.onHill = isInsideHill(state.currentMap, u.x, u.y);
    });

    // Projectiles run BEFORE death filtering so arrow/orb kills award gold and clean up immediately
    updateProjectiles(state, stepDt, callbacks);

    // Process deaths and gold rewards (respects 35 cap in Defend the Tower and Boss bonuses)
    const maxGold = state.gameMode === 'defense' ? 35 : 25;
    const beforeCount = state.units.length;
    let redKilledThisTick = 0;
    state.units = state.units.filter((u) => {
      if (u.hp <= 0) {
        spawnParticles(state, u.x, u.y - 12, u.team === 'blue' ? '#2563eb' : '#dc2626', 14);
        if (u.team === 'red') {
          redKilledThisTick++;
          const reward = u.isBoss ? 3 : 0.5;
          state.blueGold = Math.min(maxGold, state.blueGold + reward);
          spawnFloatingText(state, u.x, u.y - 24, `+${reward}🪙`, u.isBoss ? '#f59e0b' : '#d97706');
        } else {
          state.redGold = Math.min(25, state.redGold + 0.5);
        }
        return false;
      }
      return true;
    });
    if (redKilledThisTick > 0) {
      if (state.defense?.isEndless) {
        state.defense.runKills = (state.defense.runKills || 0) + redKilledThisTick;
      }
      recordStatIncrement('totalKills', redKilledThisTick);
    }
    if (state.units.length !== beforeCount) {
      recalculateSynergies(state, callbacks.onSynergiesChange);
      if (callbacks.onHudChange) callbacks.onHudChange();
    }

    // Victory condition / wave clear
    if (state.gameMode === 'defense') {
      if (state.banners.blue.hp <= 0) {
        state.phase = 'ended';
        state.projectiles = [];
        state.defense.earnedStars = 0;
        if (state.defense.isEndless) {
          const runRes = saveEndlessRunResult(state.defense.wavesCleared || 0, state.currentMap);
          state.defense.isNewRecord = Boolean(state.defense.isNewRecord || runRes.isNewRecord);
          state.defense.bestWave = runRes.bestWave;
          state.defense.earnedWarGold = 0;
          state.defense.unlockedUnit = null;
        } else {
          const reward = awardCampaignWarGold({
            stageId: state.defense.stageId,
            victory: false,
            stars: 0,
            waveReached: state.defense.wave,
            challengeMode: state.defense.challengeMode
          });
          state.defense.earnedWarGold = reward.gained;
          state.defense.unlockedUnit = null;
        }
        evaluateAchievements();
        Sound.play('lose');
        if (callbacks.onHudChange) callbacks.onHudChange();
        if (callbacks.onVictory) callbacks.onVictory('red');
      } else {
        const defenseLineY = state.currentMap === 'puentes' ? RIVER_BOTTOM - 8 : 340;
        const redAlive = state.units.some((u) => u.team === 'red' && u.hp > 0);
        const redOnBlueSide = state.units.some((u) => u.team === 'red' && u.hp > 0 && u.y >= defenseLineY);
        if (state.defense.spawnQueue.length === 0 && redAlive && !redOnBlueSide) {
          state.defense.stragglerTimer = (state.defense.stragglerTimer || 0) + stepDt;
        } else {
          state.defense.stragglerTimer = 0;
        }
        if (state.defense.spawnQueue.length === 0 && !redAlive) {
          const isEndless = Boolean(state.defense.isEndless);
          const stage = isEndless ? null : getStageDef(state.defense.stageId);
          const clearedWave = state.defense.wave;
          state.projectiles = [];
          if (!isEndless && clearedWave >= state.defense.maxWaves) {
            state.phase = 'ended';
            const mode = state.defense.challengeMode || 'normal';
            const stars = mode === 'normal'
              ? calculateStageStars(state.banners.blue.hp, state.banners.blue.maxHp)
              : 1;
            state.defense.earnedStars = stars;
            const saveRes = saveCampaignStageResult(stage.id, stars, mode);
            const reward = awardCampaignWarGold({
              stageId: stage.id,
              victory: true,
              stars,
              waveReached: clearedWave,
              challengeMode: mode
            });
            state.defense.earnedWarGold = reward.gained;
            state.defense.unlockedUnit = saveRes.unlockedUnit || null;
            recordStatIncrement('totalWins', 1);
            Sound.play('win');
            if (callbacks.onHudChange) callbacks.onHudChange();
            if (callbacks.onVictory) callbacks.onVictory('blue');
          } else {
            // Wave cleared: heal survivors by 20%, regroup to formation, and offer 3 perks
            let rewardGold = 6;
            if (isEndless) {
              const eDef = getEndlessWaveDef(clearedWave);
              rewardGold = eDef.reward;
              state.defense.wavesCleared = clearedWave;
              const liveBest = recordEndlessWaveCleared(clearedWave, state.currentMap);
              if (liveBest.isNewRecord) state.defense.isNewRecord = true;
              state.defense.bestWave = liveBest.bestWave;
              evaluateAchievements();
            } else {
              rewardGold = stage.waves[clearedWave - 1].reward;
            }
            state.blueGold = Math.min(35, state.blueGold + rewardGold);
            const blueBounds = getDeployBounds(state.currentMap, 'blue');
            state.units.forEach((u, idx) => {
              if (u.team === 'blue' && u.hp > 0) {
                u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.2));
                // Return the unit to its saved formation position
                let rx = Number.isFinite(u.homeX) ? u.homeX : u.x;
                let ry = Number.isFinite(u.homeY) ? u.homeY : u.y;
                if (!isValidDeploySpot(state.currentMap, rx, ry, 'blue')) {
                  const isRanged = u.type === 'arquero' || u.type === 'mago' || u.type === 'curandero';
                  const fallbackY = isRanged
                    ? Math.min(blueBounds.yMax - 30, blueBounds.yMin + 150)
                    : Math.min(blueBounds.yMax - 60, blueBounds.yMin + 65);
                  const fallbackX = Math.max(
                    blueBounds.xMin + 24,
                    Math.min(blueBounds.xMax - 24, WORLD_W / 2 + ((idx % 5) - 2) * 52)
                  );
                  rx = fallbackX;
                  ry = fallbackY;
                }
                u.x = rx;
                u.y = ry;
                u.homeX = rx;
                u.homeY = ry;
                u.z = 0;
                u.isLeaping = false;
                u.hasLeapt = false;
                u.isMoving = false;
                u.attackAnim = 0;
                u.lookX = 0;
                u.lookY = -1;
                u.facing = 1;
                u.inBush = isInsideBush(state.currentMap, rx, ry);
                u.onHill = isInsideHill(state.currentMap, rx, ry);
                spawnParticles(state, rx, ry - 10, '#60a5fa', 6);
              }
            });
            state.phase = 'prep';
            state.defense.wave = clearedWave + 1;
            state.defense.waveTime = 0;
            state.defense.awaitingPerk = true;
            state.defense.perkChoices = pickRandomPerks(state, 3);
            Sound.play('win');
            recalculateSynergies(state, callbacks.onSynergiesChange);
            if (callbacks.onHudChange) callbacks.onHudChange();
            if (callbacks.onWaveCleared) callbacks.onWaveCleared(clearedWave, rewardGold);
          }
        }
      }
    } else if (state.banners.red.hp <= 0 || state.banners.blue.hp <= 0) {
      state.phase = 'ended';
      state.projectiles = [];
      const winner = state.banners.red.hp <= 0 ? 'blue' : 'red';
      if (winner === 'blue') recordStatIncrement('totalWins', 1);
      Sound.play(winner === 'blue' ? 'win' : 'lose');
      if (callbacks.onHudChange) callbacks.onHudChange();
      if (callbacks.onVictory) callbacks.onVictory(winner);
    }
  }

  updateEffectsAndParticles(state, stepDt);
}
