#!/usr/bin/env node
// =========================================================================
// HEADLESS MONTE CARLO BALANCE SIMULATOR (IRON BANNER — TINY SWORDS)
// Usage:
//   node scripts/balanceSim.mjs [--runs=5] [--bot=tactical|casual|upgraded] [--mode=normal|heroic|iron] [--act=all|1..4] [--stage=all|1..24]
// =========================================================================
import { installMockBrowser } from '../tests/helpers/mockDom.mjs';

const { storage } = installMockBrowser();

const { DEFENSE_SLOTS, UNIT_TYPES, UNIT_ORDER, MAX_UNITS_PER_TEAM } = await import('../src/core/config.js');
const {
  CAMPAIGN_STAGES,
  CAMPAIGN_BUILDINGS,
  CAMPAIGN_TALENTS,
  buildStageWaveQueue,
  calculateStageStars,
  isCampaignUnitUnlocked,
  resetCampaignProgress,
  loadCampaignProgress
} = await import('../src/core/defense.js');
const { createInitialState, resetMatchState } = await import('../src/core/state.js');
const { spawnUnit, spawnRedPrepArmy, recalculateSynergies, updateSimulation } = await import('../src/core/simulation.js');

function parseArgs(argv) {
  const opts = { runs: 5, bot: 'tactical', mode: 'normal', act: 'all', stage: 'all' };
  for (const arg of argv) {
    const m = arg.match(/^--([a-z]+)=(.+)$/);
    if (!m) continue;
    const [, k, v] = m;
    if (k === 'runs') opts.runs = Math.max(1, Number(v) || 5);
    else if (k === 'bot' && ['casual', 'tactical', 'upgraded'].includes(v)) opts.bot = v;
    else if (k === 'mode' && ['normal', 'heroic', 'iron'].includes(v)) opts.mode = v;
    else if (k === 'act') opts.act = v === 'all' ? 'all' : Number(v);
    else if (k === 'stage') opts.stage = v === 'all' ? 'all' : Number(v);
  }
  return opts;
}

export function computeStageThreat(stage) {
  let total = 0;
  for (const w of stage.waves) {
    for (const sp of w.spawns) {
      const def = UNIT_TYPES[sp.type];
      if (!def) continue;
      const bossMult = sp.isBoss ? 4.5 : 1;
      const unitPower = def.hp * def.dmg * (def.rate || 0.8) * stage.hpScale * stage.dmgScale * bossMult;
      total += unitPower * sp.count;
    }
  }
  return Math.round(total / 1000);
}

function setupMetaProgressForStage(stage, botType) {
  storage.clear();
  resetCampaignProgress();
  const prog = loadCampaignProgress();

  // Unlock previous stages so unit unlocks reflect natural campaign progression
  for (let s = 1; s < stage.id; s++) {
    prog.stars[s] = 2;
  }

  if (botType === 'upgraded') {
    const lvl = Math.min(3, Math.max(0, stage.act - 1));
    for (const u of UNIT_ORDER) prog.unitUpgrades[u] = lvl;
    for (const t of CAMPAIGN_TALENTS) prog.talents[t.id] = lvl;
    for (const b of CAMPAIGN_BUILDINGS) {
      if (b.act <= stage.act) prog.buildings[b.id] = lvl;
    }
  }

  storage.setItem('stickman_brawl_campaign_v1', JSON.stringify(prog));
  return prog;
}

const FRONTLINE_TYPES = new Set(['escudero', 'lancero', 'espadachin', 'asesino']);
const BACKLINE_TYPES = new Set(['arquero', 'mago', 'curandero']);

function getFreeSlots(state) {
  const slots = DEFENSE_SLOTS[state.currentMap] || DEFENSE_SLOTS.pradera;
  const occupied = new Set();
  for (const u of state.units) {
    if (u.team !== 'blue' || u.hp <= 0) continue;
    if (u.slotId) occupied.add(u.slotId);
    else {
      for (const s of slots) {
        if (Math.hypot(u.x - s.x, u.y - s.y) < 16) occupied.add(s.id);
      }
    }
  }
  return slots.filter((s) => !occupied.has(s.id));
}

function getAllowedUnits(state, prog) {
  return UNIT_ORDER.filter((typeId) => {
    if (state.defense.challengeMode === 'iron' && typeId === 'mago') return false;
    return isCampaignUnitUnlocked(typeId, prog);
  });
}

function botDeploy(state, prog, botType) {
  const allowed = getAllowedUnits(state, prog);
  if (allowed.length === 0) return;

  let guard = 0;
  while (guard++ < 20) {
    const blueCount = state.units.filter((u) => u.team === 'blue' && u.hp > 0).length;
    if (blueCount >= MAX_UNITS_PER_TEAM) break;
    const freeSlots = getFreeSlots(state);
    if (freeSlots.length === 0) break;

    const affordable = allowed.filter((id) => UNIT_TYPES[id].cost <= state.blueGold);
    if (affordable.length === 0) break;

    let chosenType;
    let chosenSlot;

    if (botType === 'casual') {
      chosenType = affordable[Math.floor(Math.random() * affordable.length)];
      chosenSlot = freeSlots[Math.floor(Math.random() * freeSlots.length)];
    } else {
      // Tactical / Upgraded bot: maintain frontline/backline ratio and synergy targets
      const counts = {};
      for (const u of state.units) {
        if (u.team === 'blue' && u.hp > 0) counts[u.type] = (counts[u.type] || 0) + 1;
      }
      const frontCount = (counts.escudero || 0) + (counts.lancero || 0) + (counts.espadachin || 0);
      const backCount = (counts.arquero || 0) + (counts.mago || 0) + (counts.curandero || 0);

      const pickFirst = (list) => list.find((id) => affordable.includes(id));

      if ((counts.escudero || 0) < 2 && pickFirst(['escudero'])) {
        chosenType = 'escudero';
      } else if ((counts.curandero || 0) < 1 && frontCount >= 2 && pickFirst(['curandero'])) {
        chosenType = 'curandero';
      } else if ((counts.mago || 0) < 1 && (counts.escudero || 0) >= 2 && pickFirst(['mago'])) {
        chosenType = 'mago';
      } else if ((counts.lancero || 0) < 2 && pickFirst(['lancero'])) {
        chosenType = 'lancero';
      } else if (backCount < frontCount * 0.85) {
        chosenType = pickFirst(['arquero', 'mago', 'curandero', 'espadachin']) || affordable[0];
      } else {
        chosenType = pickFirst(['escudero', 'lancero', 'espadachin', 'arquero']) || affordable[0];
      }

      // Sort free pads: frontline takes smaller y (closer to enemy), backline takes mid/rear y
      const sorted = [...freeSlots].sort((a, b) => a.y - b.y);
      if (FRONTLINE_TYPES.has(chosenType)) {
        chosenSlot = sorted[0];
      } else if (BACKLINE_TYPES.has(chosenType)) {
        chosenSlot = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.65))];
      } else {
        chosenSlot = sorted[0];
      }
    }

    const def = UNIT_TYPES[chosenType];
    state.blueGold -= def.cost;
    const spawned = spawnUnit(state, chosenType, 'blue', chosenSlot.x, chosenSlot.y);
    if (spawned) spawned.slotId = chosenSlot.id;
  }
  recalculateSynergies(state);
}

function botPickPerk(state, botType) {
  if (!state.defense.awaitingPerk || state.defense.perkChoices.length === 0) return;
  const choices = state.defense.perkChoices;
  let picked = choices[0];

  if (botType === 'casual') {
    picked = choices[Math.floor(Math.random() * choices.length)];
  } else {
    const towerRatio = state.banners.blue.hp / Math.max(1, state.banners.blue.maxHp);
    const priority = towerRatio < 0.7
      ? ['repair', 'troop_dmg', 'tower_power', 'troop_hp', 'gold', 'heal_all']
      : ['troop_dmg', 'tower_power', 'troop_hp', 'gold', 'heal_all', 'repair'];
    for (const id of priority) {
      const found = choices.find((p) => p.id === id);
      if (found) {
        picked = found;
        break;
      }
    }
  }

  picked.apply(state);
  state.defense.awaitingPerk = false;
  state.defense.perkChoices = [];
}

export function simulateStageOnce(stage, { bot = 'tactical', mode = 'normal' } = {}) {
  const prog = setupMetaProgressForStage(stage, bot);
  const state = createInitialState();
  state.gameMode = 'defense';
  state.defense.stageId = stage.id;
  state.defense.challengeMode = mode;
  resetMatchState(state);

  const DT = 0.05;
  const MAX_WAVE_SEC = 180;
  let totalSimSec = 0;
  let winner = null;
  let stalled = false;

  const callbacks = {
    onVictory: (w) => { winner = w; }
  };

  while (state.phase !== 'ended' && !stalled) {
    // Prep phase: pick perk if pending, deploy troops, start wave
    botPickPerk(state, bot);
    botDeploy(state, prog, bot);

    state.defense.waveTime = 0;
    state.defense.spawnQueue = buildStageWaveQueue(stage.id, state.defense.wave, mode);
    state.phase = 'battle';
    recalculateSynergies(state);

    let waveSec = 0;
    let reinforceTimer = 0;
    while (state.phase === 'battle') {
      updateSimulation(state, DT, callbacks);
      waveSec += DT;
      totalSimSec += DT;
      reinforceTimer += DT;

      if (reinforceTimer >= 2.0) {
        reinforceTimer = 0;
        botDeploy(state, prog, bot);
      }

      if (waveSec >= MAX_WAVE_SEC) {
        stalled = true;
        break;
      }
    }
  }

  const won = winner === 'blue';
  const hpPct = Math.max(0, Math.round((state.banners.blue.hp / Math.max(1, state.banners.blue.maxHp)) * 100));
  const stars = won ? calculateStageStars(state.banners.blue.hp, state.banners.blue.maxHp) : 0;

  return {
    won,
    stalled,
    hpPct,
    stars,
    simSec: Math.round(totalSimSec),
    waveReached: state.defense.wave
  };
}

export function simulateSkirmishOnce(mapKey = 'pradera', { bot = 'tactical' } = {}) {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.currentMap = mapKey;
  resetMatchState(state);
  state.currentMap = mapKey;

  // Deploy initial blue army using defense slot positions (all valid blue-half coords)
  const slots = DEFENSE_SLOTS[mapKey] || DEFENSE_SLOTS.pradera;
  const roster = bot === 'casual'
    ? ['espadachin', 'arquero', 'espadachin', 'lancero']
    : ['escudero', 'escudero', 'arquero', 'curandero', 'lancero', 'espadachin'];
  let slotIdx = 0;
  for (const typeId of roster) {
    const def = UNIT_TYPES[typeId];
    if (state.blueGold < def.cost || slotIdx >= slots.length) continue;
    const slot = slots[slotIdx++];
    state.blueGold -= def.cost;
    spawnUnit(state, typeId, 'blue', slot.x, slot.y);
  }
  spawnRedPrepArmy(state);
  state.phase = 'battle';
  recalculateSynergies(state);

  const DT = 0.05;
  const MAX_SEC = 180;
  let simSec = 0;
  let winner = null;
  let reinforceTimer = 0;

  while (state.phase === 'battle' && simSec < MAX_SEC) {
    updateSimulation(state, DT, { onVictory: (w) => { winner = w; } });
    simSec += DT;
    reinforceTimer += DT;
    if (reinforceTimer >= 2.5 && state.blueGold >= 2) {
      reinforceTimer = 0;
      const typeId = state.blueGold >= 3 ? 'mago' : 'arquero';
      const def = UNIT_TYPES[typeId];
      if (state.blueGold >= def.cost) {
        state.blueGold -= def.cost;
        spawnUnit(state, typeId, 'blue', 120 + Math.random() * 210, 520 + Math.random() * 60);
        recalculateSynergies(state);
      }
    }
  }

  return {
    winner,
    stalled: state.phase === 'battle',
    simSec: Math.round(simSec),
    blueBannerHp: Math.round(state.banners.blue.hp),
    redBannerHp: Math.round(state.banners.red.hp)
  };
}

// CLI execution
const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  const opts = parseArgs(process.argv.slice(2));
  const stages = CAMPAIGN_STAGES.filter((s) => {
    if (opts.stage !== 'all' && s.id !== opts.stage) return false;
    if (opts.act !== 'all' && s.act !== opts.act) return false;
    return true;
  });

  console.log(`\n=== Iron Banner Balance Simulation | bot=${opts.bot} | mode=${opts.mode} | runs=${opts.runs} ===\n`);
  console.log(
    'Stg | Act | Map      | Threat | Win %  | AvgHP | Stars | Time | Flags'
  );
  console.log(
    '----+-----+----------+--------+--------+-------+-------+------+--------------------'
  );

  let totalWins = 0;
  let totalRuns = 0;

  for (const st of stages) {
    const threat = computeStageThreat(st);
    let wins = 0;
    let stalls = 0;
    let hpSum = 0;
    let starSum = 0;
    let secSum = 0;

    for (let r = 0; r < opts.runs; r++) {
      const res = simulateStageOnce(st, { bot: opts.bot, mode: opts.mode });
      if (res.won) wins++;
      if (res.stalled) stalls++;
      hpSum += res.hpPct;
      starSum += res.stars;
      secSum += res.simSec;
    }

    totalWins += wins;
    totalRuns += opts.runs;

    const winPct = Math.round((wins / opts.runs) * 100);
    const avgHp = Math.round(hpSum / opts.runs);
    const avgStars = (starSum / opts.runs).toFixed(1);
    const avgSec = Math.round(secSum / opts.runs);

    const flags = [];
    if (stalls > 0) flags.push(`STALL(${stalls})`);
    if (winPct === 0) flags.push('IMPOSSIBLE?');
    else if (winPct < 40) flags.push('HARD');
    else if (winPct === 100 && avgHp >= 95 && st.act >= 2) flags.push('EASY');
    if (st.isBossStage) flags.push('BOSS');
    if (st.isSideStage) flags.push('SIDE');

    console.log(
      `${String(st.id).padStart(3)} | ` +
      ` ${st.act}  | ` +
      `${st.map.padEnd(8)} | ` +
      `${String(threat).padStart(6)} | ` +
      `${(winPct + '%').padStart(6)} | ` +
      `${(avgHp + '%').padStart(5)} | ` +
      `${String(avgStars).padStart(5)} | ` +
      `${(avgSec + 's').padStart(4)} | ` +
      `${flags.join(' ')}`
    );
  }

  const overallWin = totalRuns > 0 ? Math.round((totalWins / totalRuns) * 100) : 0;
  console.log(`\nOverall win rate: ${overallWin}% (${totalWins}/${totalRuns} runs)\n`);
}
