import test from 'node:test';
import assert from 'node:assert/strict';
import { installMockBrowser } from './helpers/mockDom.mjs';

const { storage } = installMockBrowser();

const { MAPS, UNIT_ORDER, UNIT_TYPES, WORLD_W, WORLD_H } = await import('../src/core/config.js');
const { isValidDeploySpot, isInsideHill, getDeployBounds } = await import('../src/core/terrain.js');
const {
  CAMPAIGN_ACTS,
  CAMPAIGN_STAGES,
  getStageDef,
  getStagesByAct,
  isStageUnlocked,
  isActUnlocked,
  isChallengeUnlocked,
  isCampaignUnitUnlocked,
  loadCampaignProgress,
  saveCampaignStageResult,
  awardCampaignWarGold,
  upgradeCampaignUnit,
  upgradeCampaignTalent,
  resetCampaignProgress,
  unlockAllCampaignProgress
} = await import('../src/core/defense.js');
const { createInitialState, resetMatchState } = await import('../src/core/state.js');
const { spawnUnit, recalculateSynergies, updateSimulation } = await import('../src/core/simulation.js');
const { setLang, t, tUnit, tMap } = await import('../src/systems/i18n.js');

test('terrain deploy bounds and obstacle validation work across maps', () => {
  const blueBounds = getDeployBounds('pradera', 'blue');
  const redBounds = getDeployBounds('pradera', 'red');
  assert.ok(blueBounds.yMin > redBounds.yMax);

  assert.equal(isValidDeploySpot('pradera', WORLD_W / 2, WORLD_H - 150, 'blue'), true);
  assert.equal(isValidDeploySpot('pradera', WORLD_W / 2, 150, 'blue'), false);
  assert.equal(isValidDeploySpot('pradera', WORLD_W / 2, 150, 'red'), true);

  // River center in Dos Puentes is invalid for deployment
  assert.equal(isValidDeploySpot('puentes', WORLD_W / 2, 350, 'blue'), false);

  // Central Hill check
  assert.equal(isInsideHill('colina', WORLD_W / 2, 350), true);
  assert.equal(isInsideHill('pradera', WORLD_W / 2, 350), false);
});

test('campaign has 4 Acts and 24 stages with valid maps and sequential unlocks', () => {
  assert.equal(CAMPAIGN_ACTS.length, 4);
  assert.equal(CAMPAIGN_STAGES.length, 24);

  for (const act of CAMPAIGN_ACTS) {
    assert.equal(getStagesByAct(act.id).length, 6);
  }
  for (const st of CAMPAIGN_STAGES) {
    assert.ok(MAPS[st.map], `Stage ${st.id} references valid map ${st.map}`);
    assert.ok(st.waves.length >= 3, `Stage ${st.id} has at least 3 waves`);
  }

  storage.clear();
  resetCampaignProgress();
  const prog0 = loadCampaignProgress();
  assert.equal(isActUnlocked(1, prog0), true);
  assert.equal(isActUnlocked(2, prog0), false);
  assert.equal(isStageUnlocked(1, prog0), true);
  assert.equal(isStageUnlocked(2, prog0), false);
  assert.equal(isChallengeUnlocked(1, prog0), false);

  // Progressive unit unlocks: espadachin & arquero unlocked at stage 1, others locked
  assert.equal(isCampaignUnitUnlocked('espadachin', prog0), true);
  assert.equal(isCampaignUnitUnlocked('mago', prog0), false);

  // Winning stage 1 unlocks stage 2, unlocks Heroic/Iron for stage 1, and awards War Gold
  saveCampaignStageResult(1, 3, 'normal');
  const reward = awardCampaignWarGold({ stageId: 1, victory: true, stars: 3, waveReached: 3, challengeMode: 'normal' });
  const prog1 = loadCampaignProgress();
  assert.equal(isStageUnlocked(2, prog1), true);
  assert.equal(isChallengeUnlocked(1, prog1), true);
  assert.ok(reward.gained > 0 && prog1.warGold === reward.total);
});

test('campaign meta-progression upgrades and dev unlock work cleanly', () => {
  storage.clear();
  unlockAllCampaignProgress();
  const prog = loadCampaignProgress();
  assert.equal(isActUnlocked(4, prog), true);
  assert.equal(isStageUnlocked(24, prog), true);
  for (const unitId of UNIT_ORDER) {
    assert.equal(isCampaignUnitUnlocked(unitId, prog), true);
  }

  resetCampaignProgress();
  // Grant War Gold via stage wins and test upgrading a troop and a talent
  awardCampaignWarGold({ stageId: 1, victory: true, stars: 3, waveReached: 3 });
  awardCampaignWarGold({ stageId: 2, victory: true, stars: 3, waveReached: 3 });
  awardCampaignWarGold({ stageId: 3, victory: true, stars: 3, waveReached: 3 });
  const upgUnit = upgradeCampaignUnit('espadachin');
  assert.equal(upgUnit.ok, true);
  assert.equal(upgUnit.newLevel, 1);

  const upgTalent = upgradeCampaignTalent('treasury');
  assert.equal(upgTalent.ok, true);
  assert.equal(upgTalent.newLevel, 1);
});

test('simulation calculates synergies and advances combat without errors', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.currentMap = 'pradera';
  resetMatchState(state);

  // 4 Espadachines trigger Horda; 2 Lanceros trigger Barrera
  spawnUnit(state, 'espadachin', 'blue', 140, 520);
  spawnUnit(state, 'espadachin', 'blue', 175, 520);
  spawnUnit(state, 'espadachin', 'blue', 210, 520);
  spawnUnit(state, 'espadachin', 'blue', 245, 520);
  spawnUnit(state, 'lancero', 'blue', 280, 520);
  spawnUnit(state, 'lancero', 'blue', 315, 520);
  spawnUnit(state, 'espadachin', 'red', 225, 180);

  recalculateSynergies(state);
  assert.equal(Boolean(state.activeSynergies.blue.horda), true);
  assert.equal(Boolean(state.activeSynergies.blue.barrera), true);

  state.phase = 'battle';
  for (let i = 0; i < 60; i++) {
    updateSimulation(state, 0.05, {});
  }
  assert.ok(state.animTime > 0);
});

test('i18n supports ES and EN switching with valid unit and map translations', () => {
  for (const lang of ['es', 'en']) {
    setLang(lang);
    assert.ok(t('fight_btn').length > 0);
    for (const unitId of UNIT_ORDER) {
      assert.ok(UNIT_TYPES[unitId]);
      assert.ok(tUnit(unitId).name.length > 0);
    }
    for (const mapKey of Object.keys(MAPS)) {
      assert.ok(tMap(mapKey).name.length > 0);
    }
  }
  setLang('es');
});
