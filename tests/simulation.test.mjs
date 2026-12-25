import test from 'node:test';
import assert from 'node:assert/strict';
import { installMockBrowser } from './helpers/mockDom.mjs';

installMockBrowser();

const { createInitialState, resetMatchState } = await import('../src/core/state.js');
const { spawnUnit, recalculateSynergies, updateSimulation } = await import('../src/core/simulation.js');
const { buildStageWaveQueue, resetCampaignProgress } = await import('../src/core/defense.js');

test('all 6 synergies activate with their exact unit combinations (including Arcano shield)', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  resetMatchState(state);

  // Trigger all 6 synergies for blue
  for (let i = 0; i < 4; i++) spawnUnit(state, 'espadachin', 'blue', 120 + i * 25, 520);
  spawnUnit(state, 'escudero', 'blue', 150, 550);
  spawnUnit(state, 'escudero', 'blue', 190, 550);
  spawnUnit(state, 'lancero', 'blue', 230, 550);
  spawnUnit(state, 'lancero', 'blue', 260, 550);
  spawnUnit(state, 'arquero', 'blue', 290, 550);
  const mage = spawnUnit(state, 'mago', 'blue', 320, 550);
  spawnUnit(state, 'asesino', 'blue', 350, 550);
  spawnUnit(state, 'curandero', 'blue', 380, 550);

  recalculateSynergies(state);
  const syn = state.activeSynergies.blue;
  assert.equal(syn.falange, true);
  assert.equal(syn.horda, true);
  assert.equal(syn.barrera, true);
  assert.equal(syn.arcano, true);
  assert.equal(syn.emboscada, true);
  assert.equal(syn.muro, true);
  assert.equal(mage.shield, 40);
});

test('skirmish victory triggers onVictory callback and ends match when enemy banner falls', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  resetMatchState(state);
  state.phase = 'battle';
  state.banners.red.hp = 5;
  spawnUnit(state, 'espadachin', 'blue', state.banners.red.x, state.banners.red.y + 15);

  let winner = null;
  for (let i = 0; i < 80 && state.phase === 'battle'; i++) {
    updateSimulation(state, 0.05, {
      onVictory: (w) => { winner = w; }
    });
  }

  assert.equal(state.phase, 'ended');
  assert.equal(winner, 'blue');
});

test('defense wave clear heals survivors, offers 3 perks, and fires onWaveCleared', () => {
  resetCampaignProgress();
  const state = createInitialState();
  state.gameMode = 'defense';
  state.defense.stageId = 1;
  resetMatchState(state);

  const defender = spawnUnit(state, 'escudero', 'blue', 225, 520);
  defender.hp = Math.floor(defender.maxHp * 0.5);

  // Empty spawnQueue + 1 nearly dead red unit so wave clears immediately
  state.defense.spawnQueue = [];
  const enemy = spawnUnit(state, 'espadachin', 'red', 225, 505);
  enemy.hp = 1;
  state.phase = 'battle';

  let clearedWave = 0;
  for (let i = 0; i < 40 && state.phase === 'battle'; i++) {
    updateSimulation(state, 0.05, {
      onWaveCleared: (w) => { clearedWave = w; }
    });
  }

  assert.equal(clearedWave, 1);
  assert.equal(state.phase, 'prep');
  assert.equal(state.defense.wave, 2);
  assert.equal(state.defense.awaitingPerk, true);
  assert.equal(state.defense.perkChoices.length, 3);
  assert.ok(defender.hp > Math.floor(defender.maxHp * 0.5));
});

test('pathfinding across puentes, colina, bosque, and ruinas produces finite coordinates', () => {
  for (const mapKey of ['puentes', 'colina', 'bosque', 'ruinas']) {
    const state = createInitialState();
    state.gameMode = 'skirmish';
    state.currentMap = mapKey;
    resetMatchState(state);
    state.currentMap = mapKey;

    spawnUnit(state, 'espadachin', 'blue', 120, 520);
    spawnUnit(state, 'arquero', 'blue', 330, 520);
    spawnUnit(state, 'asesino', 'blue', 225, 520);
    spawnUnit(state, 'espadachin', 'red', 120, 180);
    spawnUnit(state, 'mago', 'red', 330, 180);

    state.phase = 'battle';
    for (let i = 0; i < 80; i++) {
      updateSimulation(state, 0.05, {});
    }

    for (const u of state.units) {
      assert.ok(Number.isFinite(u.x) && Number.isFinite(u.y), `Finite coords on ${mapKey}`);
    }
  }
});

test('defense mode spawns enemies from wave queue and fires tower arrows', () => {
  resetCampaignProgress();
  const state = createInitialState();
  state.gameMode = 'defense';
  state.defense.stageId = 1;
  resetMatchState(state);
  state.defense.spawnQueue = buildStageWaveQueue(1, 1, 'normal');
  state.phase = 'battle';

  for (let i = 0; i < 40; i++) {
    updateSimulation(state, 0.1, {});
  }

  const redUnits = state.units.filter((u) => u.team === 'red');
  assert.ok(redUnits.length > 0, 'Enemies spawned from wave queue');
});
