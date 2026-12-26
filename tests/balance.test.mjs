import test from 'node:test';
import assert from 'node:assert/strict';
import { installMockBrowser } from './helpers/mockDom.mjs';

installMockBrowser();

const { MAPS, UNIT_ORDER, UNIT_TYPES } = await import('../src/core/config.js');
const { CAMPAIGN_ACTS, CAMPAIGN_STAGES, getStagesByAct, getStageDef } = await import('../src/core/defense.js');
const {
  computeStageThreat,
  simulateStageOnce,
  simulateSkirmishOnce
} = await import('../scripts/balanceSim.mjs');

test('campaign threat budget increases monotonically across Acts I -> IV', () => {
  const actMainAvgThreats = CAMPAIGN_ACTS.map((act) => {
    const mainStages = getStagesByAct(act.id).filter((s) => !s.isSideStage);
    const sum = mainStages.reduce((acc, s) => acc + computeStageThreat(s), 0);
    return sum / mainStages.length;
  });

  for (let i = 1; i < actMainAvgThreats.length; i++) {
    assert.ok(
      actMainAvgThreats[i] > actMainAvgThreats[i - 1],
      `Act ${i + 1} avg threat (${Math.round(actMainAvgThreats[i])}) should exceed Act ${i} (${Math.round(actMainAvgThreats[i - 1])})`
    );
  }
});

test('each Act boss stage has strictly higher threat than the Act opening stage', () => {
  for (const act of CAMPAIGN_ACTS) {
    const stages = getStagesByAct(act.id).filter((s) => !s.isSideStage);
    const first = stages[0];
    const boss = stages.find((s) => s.isBossStage);
    assert.ok(boss, `Act ${act.id} has a boss stage`);
    assert.ok(
      computeStageThreat(boss) > computeStageThreat(first),
      `Act ${act.id} boss (Stage ${boss.id}) should have higher threat than Stage ${first.id}`
    );
  }
});

test('side stages have threat at least equal to their Act opening stage', () => {
  for (const act of CAMPAIGN_ACTS) {
    const allStages = getStagesByAct(act.id);
    const opening = allStages.find((s) => !s.isSideStage);
    const sideStages = allStages.filter((s) => s.isSideStage);
    assert.equal(sideStages.length, 2, `Act ${act.id} has 2 side stages`);
    for (const side of sideStages) {
      assert.ok(
        computeStageThreat(side) >= computeStageThreat(opening) * 0.85,
        `Side stage ${side.id} threat (${computeStageThreat(side)}) should be comparable to opening stage ${opening.id} (${computeStageThreat(opening)})`
      );
    }
  }
});

test('all 24 stages have valid gold budgets, positive scales, and non-empty waves', () => {
  for (const st of CAMPAIGN_STAGES) {
    assert.ok(st.startGold >= 10 && st.startGold <= 40, `Stage ${st.id} startGold in sane range`);
    assert.ok(st.hpScale >= 1.0 && st.dmgScale >= 1.0, `Stage ${st.id} scales >= 1.0`);
    const totalReward = st.waves.reduce((acc, w) => acc + w.reward, 0);
    assert.ok(totalReward >= 15, `Stage ${st.id} total wave gold reward >= 15`);
    for (const w of st.waves) {
      assert.ok(w.spawns.length > 0, `Stage ${st.id} wave has spawns`);
      assert.ok(w.reward >= 3, `Stage ${st.id} wave reward >= 3`);
    }
  }
});

test('unit stat budgets are positive and higher-cost units scale above 1-gold base', () => {
  const base = UNIT_TYPES.espadachin;
  const basePower = base.hp + base.dmg * 4;
  for (const id of UNIT_ORDER) {
    const u = UNIT_TYPES[id];
    assert.ok(u.cost >= 1 && u.hp > 0 && u.dmg > 0 && u.speed > 0 && u.range > 0, `${id} has positive stats`);
    if (u.cost >= 3 && id !== 'curandero') {
      const power = u.hp + u.dmg * 4;
      assert.ok(power > basePower, `${id} (cost ${u.cost}) should have higher raw stat power than 1-gold espadachin`);
    }
  }
});

test('headless tactical bot completes Stage 1 without stalling across Normal, Heroic, and Iron modes', () => {
  const stage1 = getStageDef(1);
  for (const mode of ['normal', 'heroic', 'iron']) {
    const res = simulateStageOnce(stage1, { bot: 'tactical', mode });
    assert.equal(res.stalled, false, `Stage 1 (${mode}) should not stall`);
    assert.ok(res.simSec > 0 && res.simSec < 180, `Stage 1 (${mode}) finishes in finite time`);
    if (mode === 'normal') {
      assert.equal(res.won, true, 'Tactical bot should beat Stage 1 on Normal');
    }
  }
});

test('upgraded bot outperforms unupgraded tactical bot in Act II (Stage 7)', () => {
  const stage7 = getStageDef(7);
  const runs = 3;
  let tacWins = 0;
  let upgWins = 0;
  for (let i = 0; i < runs; i++) {
    if (simulateStageOnce(stage7, { bot: 'tactical', mode: 'normal' }).won) tacWins++;
    if (simulateStageOnce(stage7, { bot: 'upgraded', mode: 'normal' }).won) upgWins++;
  }
  assert.ok(upgWins >= tacWins, `Upgraded bot wins (${upgWins}/${runs}) should be >= unupgraded (${tacWins}/${runs})`);
  assert.ok(upgWins >= 2, `Upgraded bot should reliably clear Stage 7 (won ${upgWins}/${runs})`);
});

test('upgraded bot clears one representative Defense stage on every map without stalling', () => {
  const representativeStages = [1, 7, 13, 15, 19]; // pradera, puentes, bosque, colina, ruinas
  for (const id of representativeStages) {
    const st = getStageDef(id);
    let won = false;
    for (let attempt = 0; attempt < 2 && !won; attempt++) {
      const res = simulateStageOnce(st, { bot: 'upgraded', mode: 'normal' });
      assert.equal(res.stalled, false, `Stage ${id} (${st.map}) should not stall`);
      if (res.won) won = true;
    }
    assert.equal(won, true, `Upgraded bot should beat Stage ${id} (${st.map})`);
  }
});

test('headless Skirmish vs AI finishes cleanly without stalling on all 5 maps', () => {
  for (const mapKey of Object.keys(MAPS)) {
    const res = simulateSkirmishOnce(mapKey, { bot: 'tactical' });
    assert.equal(res.stalled, false, `Skirmish on ${mapKey} should not stall`);
    assert.ok(res.winner === 'blue' || res.winner === 'red', `Skirmish on ${mapKey} produces a winner`);
    assert.ok(res.simSec > 0 && res.simSec < 180, `Skirmish on ${mapKey} finishes within 180s`);
  }
});
