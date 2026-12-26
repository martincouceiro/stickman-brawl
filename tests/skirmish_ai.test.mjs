import test from 'node:test';
import assert from 'node:assert/strict';
import { installMockBrowser } from './helpers/mockDom.mjs';

installMockBrowser();

const {
  MAPS,
  UNIT_TYPES,
  UNIT_ORDER,
  WORLD_W,
  SKIRMISH_SUDDEN_DEATH_TIME,
  SKIRMISH_MAX_UNITS_PER_TEAM,
  getMaxUnitsPerTeam
} = await import('../src/core/config.js');
const { createInitialState, resetMatchState } = await import('../src/core/state.js');
const {
  getSkirmishAiProfile,
  spawnUnit,
  spawnRedPrepArmy,
  findValidRedSpawn,
  recalculateSynergies,
  updateSimulation
} = await import('../src/core/simulation.js');
const {
  pickSmartRedUnit,
  getRedPreferredLane,
  updateSkirmishAi
} = await import('../src/core/skirmishAi.js');
const { hasHighGround, isUnderTree, isValidDeploySpot, isBlockedByWater } = await import('../src/core/terrain.js');

test('difficulty profiles scale AI intelligence as well as economy/stats', () => {
  const easy = getSkirmishAiProfile('easy');
  const normal = getSkirmishAiProfile('normal');
  const hard = getSkirmishAiProfile('hard');

  assert.equal(easy.allowSaveUp, false);
  assert.equal(normal.allowSaveUp, true);
  assert.equal(hard.allowSaveUp, true);
  assert.equal(easy.terrainAware, false);
  assert.equal(normal.terrainAware, true);
  assert.equal(easy.emergencyAware, false);
  assert.equal(normal.emergencyAware, true);
  assert.ok(easy.randomChance > normal.randomChance && normal.randomChance > hard.randomChance);
  assert.ok(hard.statMult <= 1.1, 'Hard stat multiplier stays moderate rather than pure brute-force');
});

test('Normal AI saves up for 3g-4g counter units (mago/asesino) instead of eager-spending at 2g', () => {
  const spawned = {};
  for (let trial = 0; trial < 10; trial++) {
    const state = createInitialState();
    state.gameMode = 'skirmish';
    state.difficulty = 'normal';
    state.currentMap = 'pradera';
    resetMatchState(state);
    state.difficulty = 'normal';
    state.phase = 'battle';
    state.redGold = 0;
    state.aiSpawnTimer = 0;

    // Blue deploys a shield wall + mages (ideal targets for Red mago & asesino)
    spawnUnit(state, 'escudero', 'blue', 150, 500);
    spawnUnit(state, 'escudero', 'blue', 200, 500);
    spawnUnit(state, 'escudero', 'blue', 250, 500);
    spawnUnit(state, 'mago', 'blue', 180, 560);
    spawnUnit(state, 'mago', 'blue', 240, 560);
    // Give Red a balanced frontline so battle plays out naturally while testing save-up
    spawnUnit(state, 'escudero', 'red', 170, 260);
    spawnUnit(state, 'escudero', 'red', 230, 260);
    spawnUnit(state, 'lancero', 'red', 200, 240);
    spawnUnit(state, 'curandero', 'red', 200, 170);
    recalculateSynergies(state);

    const initialIds = new Set(state.units.map((u) => u.id));
    for (let i = 0; i < 600 && state.phase === 'battle'; i++) {
      updateSimulation(state, 0.05, {});
      for (const u of state.units) {
        if (u.team === 'red' && !initialIds.has(u.id)) {
          initialIds.add(u.id);
          spawned[u.type] = (spawned[u.type] || 0) + 1;
        }
      }
    }
  }

  const expensiveCount = (spawned.mago || 0) + (spawned.asesino || 0) + (spawned.curandero || 0);
  const totalCount = Object.values(spawned).reduce((a, b) => a + b, 0);
  assert.ok(totalCount >= 10, `Expected >=10 AI reinforcements, got ${totalCount}`);
  assert.ok(
    expensiveCount / totalCount >= 0.15,
    `Expected >=15% 3g-4g reinforcements vs shield+mage comp (was ~2%), got ${expensiveCount}/${totalCount} (${JSON.stringify(spawned)})`
  );
  assert.ok(
    (spawned.mago || 0) + (spawned.asesino || 0) > (spawned.arquero || 0),
    `AI should prefer mago/asesino over arquero vs shield wall + mages (${JSON.stringify(spawned)})`
  );
});

test('emergency melee defense spawns between Blue raider and Red banner', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.difficulty = 'normal';
  state.currentMap = 'pradera';
  resetMatchState(state);
  state.difficulty = 'normal';

  const intruder = spawnUnit(state, 'espadachin', 'blue', 225, 145);
  let interceptCount = 0;
  for (let i = 0; i < 40; i++) {
    const pos = findValidRedSpawn(state, false, null, {
      unitType: 'lancero',
      emergencyIntruder: intruder,
      terrainAware: true
    });
    assert.equal(isValidDeploySpot('pradera', pos.x, pos.y, 'red'), true);
    if (pos.y < intruder.y) interceptCount++;
  }
  assert.ok(
    interceptCount >= 36,
    `Expected >=90% of emergency melee spawns north of intruder (y<145), got ${interceptCount}/40`
  );
});

test('ranged reinforcements avoid spawning right next to raiding Blue melee', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.difficulty = 'normal';
  state.currentMap = 'pradera';
  resetMatchState(state);
  state.difficulty = 'normal';

  spawnUnit(state, 'espadachin', 'blue', 210, 110);
  spawnUnit(state, 'espadachin', 'blue', 225, 110);
  spawnUnit(state, 'espadachin', 'blue', 240, 110);

  let exposed = 0;
  for (let i = 0; i < 40; i++) {
    const pos = findValidRedSpawn(state, true, null, { unitType: 'arquero', terrainAware: true });
    const nearestBlue = Math.min(
      ...state.units.filter((u) => u.team === 'blue').map((b) => Math.hypot(b.x - pos.x, b.y - pos.y))
    );
    if (nearestBlue < 90) exposed++;
  }
  assert.ok(exposed <= 2, `Expected <=5% exposed ranged spawns near raiders, got ${exposed}/40`);
});

test('terrain-aware archer placement prefers trees on pradera', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.currentMap = 'pradera';
  resetMatchState(state);

  let awareHits = 0;
  let blindHits = 0;
  for (let i = 0; i < 60; i++) {
    const pAware = findValidRedSpawn(state, true, null, { unitType: 'arquero', terrainAware: true });
    if (hasHighGround('pradera', pAware.x, pAware.y, 'skirmish') || isUnderTree('pradera', pAware.x, pAware.y, 'skirmish')) {
      awareHits++;
    }
    const pBlind = findValidRedSpawn(state, true, null, { unitType: 'arquero', terrainAware: false });
    if (hasHighGround('pradera', pBlind.x, pBlind.y, 'skirmish') || isUnderTree('pradera', pBlind.x, pBlind.y, 'skirmish')) {
      blindHits++;
    }
  }
  assert.ok(
    awareHits > blindHits + 15,
    `Terrain-aware archer spawns (${awareHits}/60) should substantially exceed blind spawns (${blindHits}/60)`
  );
});

test('Hard prep army respects unit cap and does not dump all extra gold into espadachines', () => {
  let swordSum = 0;
  const trials = 40;
  for (let i = 0; i < trials; i++) {
    const state = createInitialState();
    state.gameMode = 'skirmish';
    state.difficulty = 'hard';
    resetMatchState(state);
    state.difficulty = 'hard';
    spawnRedPrepArmy(state);
    assert.ok(state.units.length <= getMaxUnitsPerTeam(state), 'Prep army stays within team unit cap');
    swordSum += state.units.filter((u) => u.type === 'espadachin').length;
  }
  const avgSwords = swordSum / trials;
  assert.ok(avgSwords < 3.5, `Expected Hard prep avg espadachin < 3.5 (was 5.8), got ${avgSwords.toFixed(2)}`);
});

test('isolated Skirmish curandero retreats toward own banner instead of freezing in midfield', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.currentMap = 'pradera';
  state.multiplayer = true;
  resetMatchState(state);
  state.phase = 'battle';

  const healer = spawnUnit(state, 'curandero', 'red', WORLD_W / 2, 320);
  const startY = healer.y;
  for (let i = 0; i < 40; i++) {
    updateSimulation(state, 0.05, {});
  }
  assert.ok(healer.y < startY - 30, `Isolated red healer should retreat north toward banner (${startY} -> ${healer.y.toFixed(1)})`);
});

// Helper to sample pickSmartRedUnit distribution deterministically enough to avoid flakes
function samplePicks(state, candidates = UNIT_ORDER, n = 400, opts = {}) {
  const counts = {};
  for (let i = 0; i < n; i++) {
    const pick = pickSmartRedUnit(state, candidates, opts);
    counts[pick] = (counts[pick] || 0) + 1;
  }
  return counts;
}

test('counter-picking: escudero & asesino counter archer_spam while squishy mago is deprioritized', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.difficulty = 'hard';
  resetMatchState(state);
  state.difficulty = 'hard';

  for (let i = 0; i < 4; i++) spawnUnit(state, 'arquero', 'blue', 120 + i * 50, 560);
  spawnUnit(state, 'escudero', 'red', 180, 260);
  spawnUnit(state, 'escudero', 'red', 260, 260);

  const counts = samplePicks(state, UNIT_ORDER, 600);
  assert.ok((counts.escudero || 0) + (counts.asesino || 0) > (counts.mago || 0) * 1.6,
    `Expected escudero+asesino >> mago vs 4 archers: ${JSON.stringify(counts)}`);
});

test('counter-picking: asesino counters mage_ball and escudero is not baited by mages', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.difficulty = 'hard';
  resetMatchState(state);
  state.difficulty = 'hard';

  spawnUnit(state, 'escudero', 'blue', 180, 500);
  spawnUnit(state, 'escudero', 'blue', 240, 500);
  spawnUnit(state, 'mago', 'blue', 190, 570);
  spawnUnit(state, 'mago', 'blue', 250, 570);
  spawnUnit(state, 'escudero', 'red', 180, 260);
  spawnUnit(state, 'lancero', 'red', 240, 260);

  const counts = samplePicks(state);
  assert.ok((counts.asesino || 0) > (counts.escudero || 0) * 2,
    `Expected asesino >> escudero vs mage_ball: ${JSON.stringify(counts)}`);
  assert.ok((counts.asesino || 0) > (counts.arquero || 0) * 3,
    `Expected asesino >>> arquero vs mage_ball: ${JSON.stringify(counts)}`);
});

test('counter-picking: lancero counters horde_rush and mago/arquero counter lancer_phalanx', () => {
  const hordeState = createInitialState();
  hordeState.gameMode = 'skirmish';
  hordeState.difficulty = 'hard';
  resetMatchState(hordeState);
  hordeState.difficulty = 'hard';
  for (let i = 0; i < 5; i++) spawnUnit(hordeState, 'espadachin', 'blue', 100 + i * 45, 500);
  const hordeCounts = samplePicks(hordeState, UNIT_ORDER, 600);
  assert.ok((hordeCounts.lancero || 0) > (hordeCounts.espadachin || 0) * 1.5,
    `Expected lancero to strongly outrank espadachin vs horde_rush: ${JSON.stringify(hordeCounts)}`);

  const lancerState = createInitialState();
  lancerState.gameMode = 'skirmish';
  lancerState.difficulty = 'hard';
  resetMatchState(lancerState);
  lancerState.difficulty = 'hard';
  for (let i = 0; i < 3; i++) spawnUnit(lancerState, 'lancero', 'blue', 140 + i * 50, 500);
  spawnUnit(lancerState, 'escudero', 'red', 180, 260);
  spawnUnit(lancerState, 'escudero', 'red', 240, 260);
  const lancerCounts = samplePicks(lancerState);
  assert.ok(
    (lancerCounts.mago || 0) + (lancerCounts.arquero || 0) > ((lancerCounts.asesino || 0) + (lancerCounts.espadachin || 0)) * 2,
    `Expected mago+arquero >> asesino+espadachin vs lancers: ${JSON.stringify(lancerCounts)}`
  );
});

test('Sudden Death deprioritizes curandero when healing is halved', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.difficulty = 'hard';
  resetMatchState(state);
  state.difficulty = 'hard';

  spawnUnit(state, 'escudero', 'red', 180, 260);
  spawnUnit(state, 'escudero', 'red', 240, 260);
  spawnUnit(state, 'espadachin', 'blue', 200, 500);

  state.battleTime = 20;
  const normalCounts = samplePicks(state, UNIT_ORDER, 500);

  state.battleTime = SKIRMISH_SUDDEN_DEATH_TIME + 5;
  const sdCounts = samplePicks(state, UNIT_ORDER, 500);

  assert.ok(
    (sdCounts.curandero || 0) < (normalCounts.curandero || 0) * 0.5,
    `Expected curandero picks to drop >50% in Sudden Death (${normalCounts.curandero} -> ${sdCounts.curandero})`
  );
});

test('synergy completion boosts Arcano mago on Hard when Red has 2 escuderos', () => {
  const baseState = createInitialState();
  baseState.gameMode = 'skirmish';
  baseState.difficulty = 'hard';
  resetMatchState(baseState);
  baseState.difficulty = 'hard';
  spawnUnit(baseState, 'espadachin', 'blue', 200, 500);
  const withoutTanks = samplePicks(baseState, ['mago', 'arquero', 'lancero'], 500);

  spawnUnit(baseState, 'escudero', 'red', 180, 260);
  spawnUnit(baseState, 'escudero', 'red', 240, 260);
  const withTanks = samplePicks(baseState, ['mago', 'arquero', 'lancero'], 500);

  assert.ok(
    (withTanks.mago || 0) > (withoutTanks.mago || 0) + 40,
    `Expected 2 escuderos to boost mago for Arcano synergy (${withoutTanks.mago} -> ${withTanks.mago})`
  );
});

test('getRedPreferredLane weights unit cost and proximity to Red banner', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  resetMatchState(state);

  // Expensive mage close to Red banner on left vs cheap espadachin far away on right
  spawnUnit(state, 'mago', 'blue', 120, 180);
  spawnUnit(state, 'espadachin', 'blue', 340, 580);
  assert.equal(getRedPreferredLane(state), 'left');

  // Balanced symmetric threats return null
  state.units = [];
  spawnUnit(state, 'escudero', 'blue', 120, 420);
  spawnUnit(state, 'escudero', 'blue', 330, 420);
  assert.equal(getRedPreferredLane(state), null);
});

test('terrain scoring never overrides preferredSide lane alignment across all 5 maps', () => {
  for (const mapKey of Object.keys(MAPS)) {
    const state = createInitialState();
    state.gameMode = 'skirmish';
    state.currentMap = mapKey;
    resetMatchState(state);
    state.currentMap = mapKey;

    let leftHits = 0;
    const trials = 40;
    for (let i = 0; i < trials; i++) {
      const pos = findValidRedSpawn(state, i % 2 === 0, 'left', {
        unitType: i % 2 === 0 ? 'arquero' : 'escudero',
        terrainAware: true
      });
      assert.equal(isValidDeploySpot(mapKey, pos.x, pos.y, 'red'), true, `Valid spot on ${mapKey}`);
      assert.equal(isBlockedByWater(mapKey, pos.x, pos.y, 'skirmish'), false, `Dry spot on ${mapKey}`);
      if (pos.x < WORLD_W / 2) leftHits++;
    }
    assert.ok(
      leftHits >= 34,
      `Expected >=85% left-lane spawns on ${mapKey} with terrainAware=true, got ${leftHits}/${trials}`
    );
  }
});

test('updateSkirmishAi waits until redGold >= 1.5 to lock aiNextUnit and respects team cap', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.difficulty = 'normal';
  resetMatchState(state);
  state.difficulty = 'normal';
  state.phase = 'battle';
  state.aiSpawnTimer = 0;
  state.redGold = 1.0;

  updateSkirmishAi(state, 0.05, {}, spawnUnit, recalculateSynergies);
  assert.equal(state.aiNextUnit, null, 'Should not lock aiNextUnit while gold < 1.5');

  state.redGold = 1.6;
  state.aiSpawnTimer = 0;
  updateSkirmishAi(state, 0.05, {}, spawnUnit, recalculateSynergies);
  // Either locked a 2g+ save-up target or spawned a 1g unit immediately
  const redCount = state.units.filter((u) => u.team === 'red').length;
  assert.ok(state.aiNextUnit !== null || redCount === 1, 'Should lock save-up target or spawn at gold >= 1.5');

  // Fill to cap and verify no extra unit spawns even with max gold
  while (state.units.filter((u) => u.team === 'red').length < SKIRMISH_MAX_UNITS_PER_TEAM) {
    spawnUnit(state, 'espadachin', 'red', 200, 180);
  }
  state.redGold = 18;
  state.aiSpawnTimer = 0;
  updateSkirmishAi(state, 0.05, {}, spawnUnit, recalculateSynergies);
  assert.equal(state.units.filter((u) => u.team === 'red').length, SKIRMISH_MAX_UNITS_PER_TEAM);
});

test('emergency banner threat cancels expensive save-up and deploys a 2g+ defender immediately', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.difficulty = 'normal';
  state.currentMap = 'pradera';
  resetMatchState(state);
  state.difficulty = 'normal';
  state.phase = 'battle';

  state.aiNextUnit = 'mago'; // 4g save-up in progress
  state.redGold = 2.4;
  state.aiSpawnTimer = 0;
  const raider = spawnUnit(state, 'espadachin', 'blue', 225, 140);

  updateSkirmishAi(state, 0.05, {}, spawnUnit, recalculateSynergies);
  const redUnits = state.units.filter((u) => u.team === 'red');
  assert.equal(redUnits.length, 1, 'Should immediately deploy a defender on critical banner threat');
  assert.equal(state.aiNextUnit, null, 'Should clear save-up target on emergency');
  assert.ok(UNIT_TYPES[redUnits[0].type].cost >= 2, `Should deploy a 2g+ defender, got ${redUnits[0].type}`);
  if (redUnits[0].type !== 'arquero' && redUnits[0].type !== 'mago' && redUnits[0].type !== 'curandero') {
    assert.ok(redUnits[0].y < raider.y, 'Melee emergency defender should intercept north of raider');
  }
});

test('reactive prep army mirrors Blue flank concentration on Normal/Hard', () => {
  let leftTotal = 0;
  let allTotal = 0;
  for (let i = 0; i < 15; i++) {
    const state = createInitialState();
    state.gameMode = 'skirmish';
    state.difficulty = 'normal';
    state.currentMap = 'pradera';
    resetMatchState(state);
    state.difficulty = 'normal';

    // Blue concentrates entire prep army on left flank
    spawnUnit(state, 'escudero', 'blue', 100, 460);
    spawnUnit(state, 'escudero', 'blue', 120, 480);
    spawnUnit(state, 'arquero', 'blue', 100, 560);
    spawnUnit(state, 'mago', 'blue', 130, 570);

    spawnRedPrepArmy(state);
    for (const u of state.units) {
      if (u.team !== 'red') continue;
      allTotal++;
      if (u.x < WORLD_W / 2) leftTotal++;
    }
  }
  assert.ok(
    leftTotal / allTotal >= 0.75,
    `Expected reactive prep to mirror Blue left flank (>=75%), got ${leftTotal}/${allTotal}`
  );
});

test('Skirmish curandero prioritizes nearby wounded frontline over distant diving assassin', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.currentMap = 'pradera';
  state.multiplayer = true;
  resetMatchState(state);
  state.phase = 'battle';

  const healer = spawnUnit(state, 'curandero', 'red', 225, 180);
  const tank = spawnUnit(state, 'escudero', 'red', 225, 250);
  tank.hp = Math.round(tank.maxHp * 0.7);
  const divingAssassin = spawnUnit(state, 'asesino', 'red', 225, 580);
  divingAssassin.hp = Math.round(divingAssassin.maxHp * 0.2);
  // Keep enemy far so units focus on healing decision
  spawnUnit(state, 'escudero', 'blue', 40, 620);

  const tankHpBefore = tank.hp;
  healer.cooldown = 0;
  for (let i = 0; i < 10; i++) updateSimulation(state, 0.05, {});

  assert.ok(tank.hp > tankHpBefore, 'Healer should heal nearby frontline tank instead of chasing distant assassin');
  assert.ok(healer.y < 230, `Healer should stay in backline (y=${healer.y.toFixed(1)}), not walk to midfield`);
});
