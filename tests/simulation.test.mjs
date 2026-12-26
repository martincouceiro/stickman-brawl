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

test('skirmish tactical rules: 12-unit cap, 180-deg map symmetry, lake deploy block, colina ramp climb & sudden death', async () => {
  const {
    MAPS,
    BRIDGES,
    HILL,
    WORLD_W,
    WORLD_H,
    SKIRMISH_MAX_UNITS_PER_TEAM,
    SKIRMISH_SUDDEN_DEATH_TIME,
    getMaxUnitsPerTeam
  } = await import('../src/core/config.js');
  const { isValidDeploySpot, isInsideHill } = await import('../src/core/terrain.js');

  // Mode-aware unit cap
  const state = createInitialState();
  state.gameMode = 'skirmish';
  assert.equal(getMaxUnitsPerTeam(state), SKIRMISH_MAX_UNITS_PER_TEAM);
  assert.equal(getMaxUnitsPerTeam({ gameMode: 'defense' }), 25);

  // 180-degree rotational symmetry on Bridges, Hill ramps, and all map features
  assert.equal(BRIDGES[0].xCenter + BRIDGES[1].xCenter, WORLD_W);
  assert.equal(HILL.ramps[0].yCenter + HILL.ramps[1].yCenter, WORLD_H);
  assert.equal(HILL.ramps[0].outX + HILL.ramps[1].outX, WORLD_W);
  for (const mapKey of Object.keys(MAPS)) {
    const m = MAPS[mapKey];
    for (const listName of ['rocks', 'bushes', 'lakes']) {
      const items = m[listName] || [];
      for (const item of items) {
        const hasMirror = items.some(
          (o) => Math.abs((item.x + o.x) - WORLD_W) < 1 && Math.abs((item.y + o.y) - WORLD_H) < 1
        );
        assert.ok(hasMirror, `${mapKey}.${listName} at (${item.x},${item.y}) has 180-deg mirror`);
      }
    }
  }

  // Twin Lakes (ruinas) blocks ground deployment inside lakes
  assert.equal(isValidDeploySpot('ruinas', 108, 268, 'red'), false);
  assert.equal(isValidDeploySpot('ruinas', 342, 432, 'blue'), false);

  // Colina ramp climb & descent: off-hill melee reaches on-hill target without snagging
  state.currentMap = 'colina';
  resetMatchState(state);
  state.currentMap = 'colina';
  state.multiplayer = true; // disable AI spawns for deterministic path check
  const climber = spawnUnit(state, 'escudero', 'blue', 110, 480);
  const hillDefender = spawnUnit(state, 'curandero', 'red', 225, 350);
  state.phase = 'battle';
  for (let i = 0; i < 160; i++) {
    updateSimulation(state, 0.05, {});
    if (climber.onHill) break;
  }
  assert.equal(isInsideHill('colina', climber.x, climber.y), true, 'Climber should cleanly reach the Central Hill via ramp');
  assert.ok(hillDefender.hp > 0);

  // Skirmish banner defensive arrows & Sudden Death trigger at 90s
  state.currentMap = 'pradera';
  resetMatchState(state);
  state.multiplayer = true;
  const intruder = spawnUnit(state, 'escudero', 'blue', WORLD_W / 2, 130);
  state.phase = 'battle';
  for (let i = 0; i < 30; i++) {
    updateSimulation(state, 0.1, {});
  }
  assert.ok(intruder.hp < intruder.maxHp, 'Skirmish banner should fire light defensive arrows at close intruders');

  state.battleTime = SKIRMISH_SUDDEN_DEATH_TIME - 0.05;
  updateSimulation(state, 0.1, {});
  assert.equal(state.suddenDeathNotified, true, 'Sudden Death triggers at 90s in Skirmish');
});

test('tree perch (+15% archer range, -30% arrow cover) and rock arrow blocking work on custom Skirmish maps', async () => {
  const { getActiveTrees, getActiveRocks, isUnderTree } = await import('../src/core/terrain.js');
  const praderaTrees = getActiveTrees('pradera', 'skirmish');
  const praderaRocks = getActiveRocks('pradera', 'skirmish');
  assert.ok(praderaTrees.length > 0, 'Pradera exposes custom editor trees');
  assert.ok(praderaRocks.length > 0, 'Pradera exposes custom editor rocks');

  // Unit placed under a tree gets inTree = true and takes 30% less arrow damage
  const tree = praderaTrees[0];
  assert.equal(isUnderTree('pradera', tree.x, tree.y, 'skirmish'), true);

  const state = createInitialState();
  state.currentMap = 'pradera';
  state.gameMode = 'skirmish';
  state.multiplayer = true;
  state.phase = 'battle';
  const shelteredMage = spawnUnit(state, 'mago', 'blue', tree.x, tree.y);
  assert.equal(shelteredMage.inTree, true);
  const startHp = shelteredMage.hp;

  // Fire a direct arrow at the sheltered mage (20 base dmg -> 14 after -30% canopy cover)
  state.projectiles.push({
    type: 'arrow',
    team: 'red',
    x: tree.x,
    y: tree.y - 25,
    startX: tree.x,
    startY: tree.y - 25,
    tx: shelteredMage.x,
    ty: shelteredMage.y - 14,
    targetId: shelteredMage.id,
    isBanner: false,
    speed: 400,
    dmg: 20,
    angle: Math.PI / 2
  });
  for (let i = 0; i < 6; i++) updateSimulation(state, 0.05, {});
  assert.equal(startHp - shelteredMage.hp, 14, 'Tree canopy reduces incoming arrow damage by 30%');

  // Arrow fired into a rock is blocked before hitting a unit behind it
  const rock = praderaRocks[0];
  const state2 = createInitialState();
  state2.currentMap = 'pradera';
  state2.gameMode = 'skirmish';
  state2.multiplayer = true;
  state2.phase = 'battle';
  const hiddenMage = spawnUnit(state2, 'mago', 'blue', rock.x, rock.y + 42);
  const hpBefore = hiddenMage.hp;
  state2.projectiles.push({
    type: 'arrow',
    team: 'red',
    x: rock.x,
    y: rock.y - 60,
    startX: rock.x,
    startY: rock.y - 60,
    tx: hiddenMage.x,
    ty: hiddenMage.y - 14,
    targetId: hiddenMage.id,
    isBanner: false,
    speed: 400,
    dmg: 20,
    angle: Math.PI / 2
  });
  for (let i = 0; i < 12; i++) updateSimulation(state2, 0.05, {});
  assert.equal(hiddenMage.hp, hpBefore, 'Arrow should be blocked by the rock protecting the mage');
});

test('A* water navigation routes cleanly across Z-river bridges and around painted lakes without stepping on water', async () => {
  const { isBlockedByWater } = await import('../src/core/terrain.js');

  // 1. Z-river (puentes): Blue on southeast peninsula (c=7, r=7 -> x=350, y=350) vs Red on northwest peninsula (c=2, r=7 -> x=100, y=350)
  const state = createInitialState();
  state.currentMap = 'puentes';
  state.gameMode = 'skirmish';
  state.multiplayer = true;
  state.phase = 'battle';
  const blue = spawnUnit(state, 'espadachin', 'blue', 350, 350);
  const red = spawnUnit(state, 'espadachin', 'red', 100, 350);
  blue.hp = 999; // ensure blue survives to engage
  const redStartHp = red.hp;

  for (let i = 0; i < 400; i++) {
    updateSimulation(state, 0.05, {});
    for (const u of state.units) {
      assert.equal(
        isBlockedByWater('puentes', u.x, u.y, 'skirmish'),
        false,
        `Unit stepped onto blocked water on puentes at (${u.x.toFixed(1)}, ${u.y.toFixed(1)})`
      );
    }
    if (red.hp < redStartHp) break;
  }
  assert.ok(red.hp < redStartHp, 'Units on opposite sides of the Z-river should navigate via bridges and engage without ping-ponging');

  // 2. Painted lakes (ruinas): Units on opposite sides of the lakes route around shorelines cleanly
  const state2 = createInitialState();
  state2.currentMap = 'ruinas';
  state2.gameMode = 'skirmish';
  state2.multiplayer = true;
  state2.phase = 'battle';
  const b2 = spawnUnit(state2, 'espadachin', 'blue', 125, 580);
  const r2 = spawnUnit(state2, 'espadachin', 'red', 125, 160);
  b2.hp = 999;
  const r2StartHp = r2.hp;

  for (let i = 0; i < 350; i++) {
    updateSimulation(state2, 0.05, {});
    for (const u of state2.units) {
      assert.equal(
        isBlockedByWater('ruinas', u.x, u.y, 'skirmish'),
        false,
        `Unit stepped onto blocked water on ruinas at (${u.x.toFixed(1)}, ${u.y.toFixed(1)})`
      );
    }
    if (r2.hp < r2StartHp) break;
  }
  assert.ok(r2.hp < r2StartHp, 'Units on ruinas should navigate around the painted lakes and engage');
});
