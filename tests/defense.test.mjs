import test from 'node:test';
import assert from 'node:assert/strict';
import { installMockBrowser } from './helpers/mockDom.mjs';

const { storage } = installMockBrowser();

const {
  CAMPAIGN_BUILDINGS,
  DEFENSE_PERKS,
  getStageDef,
  pickRandomPerks,
  buildStageWaveQueue,
  calculateStageStars,
  loadCampaignProgress,
  saveCampaignStageResult,
  awardCampaignWarGold,
  upgradeCampaignBuilding,
  upgradeCampaignTalent,
  getMaxCampaignStars,
  getTotalCampaignStars,
  getSpentStars,
  getAvailableStars,
  getKingdomBonuses,
  getNewlyUnlockedUnit,
  resetCampaignProgress
} = await import('../src/core/defense.js');
const { createInitialState, resetMatchState } = await import('../src/core/state.js');
const { spawnUnit } = await import('../src/core/simulation.js');

test('calculateStageStars returns 3, 2, or 1 stars based on tower HP ratio', () => {
  assert.equal(calculateStageStars(300, 300), 3);
  assert.equal(calculateStageStars(255, 300), 3); // 85%
  assert.equal(calculateStageStars(200, 300), 2); // 66%
  assert.equal(calculateStageStars(150, 300), 2); // 50%
  assert.equal(calculateStageStars(149, 300), 1); // <50%
  assert.equal(calculateStageStars(1, 300), 1);
});

test('buildStageWaveQueue builds normal wave and combines all waves into one mega-wave in Iron mode', () => {
  const stage = getStageDef(1);
  const w1 = buildStageWaveQueue(1, 1, 'normal');
  const ironQueue = buildStageWaveQueue(1, 1, 'iron');

  const expectedNormalCount = stage.waves[0].spawns.reduce((sum, s) => sum + s.count, 0);
  const expectedIronCount = stage.waves.reduce(
    (sum, w) => sum + w.spawns.reduce((s2, sp) => s2 + sp.count, 0),
    0
  );

  assert.equal(w1.length, expectedNormalCount);
  assert.equal(ironQueue.length, expectedIronCount);
  assert.ok(ironQueue.length > w1.length);
});

test('star economy, building upgrades, and getKingdomBonuses scale properly', () => {
  storage.clear();
  resetCampaignProgress();

  assert.equal(getMaxCampaignStars(), 120); // 24 stages * (3 Normal + 1 Heroic + 1 Iron)
  assert.equal(getTotalCampaignStars(), 0);
  assert.equal(getAvailableStars(), 0);

  // Beat stage 1 with 3 stars -> unlocks 'aldea' plot (cost: 1 star for Lv.1)
  saveCampaignStageResult(1, 3, 'normal');
  assert.equal(getTotalCampaignStars(), 3);
  assert.equal(getAvailableStars(), 3);

  const before = getKingdomBonuses();
  const res = upgradeCampaignBuilding('aldea');
  assert.equal(res.ok, true);
  assert.equal(res.newLevel, 1);
  assert.equal(getSpentStars(), 1);
  assert.equal(getAvailableStars(), 2);

  const after = getKingdomBonuses();
  assert.ok(after.startGoldBonus > before.startGoldBonus);
  assert.equal(CAMPAIGN_BUILDINGS.length, 5);
});

test('War Gold is awarded on both victory and defeat, and scales with mode & spoils talent', () => {
  storage.clear();
  resetCampaignProgress();

  const defeatReward = awardCampaignWarGold({ stageId: 1, victory: false, waveReached: 2 });
  assert.ok(defeatReward.gained >= 10);

  const normalWin = awardCampaignWarGold({ stageId: 1, victory: true, stars: 3, challengeMode: 'normal' });
  const ironWin = awardCampaignWarGold({ stageId: 1, victory: true, stars: 3, challengeMode: 'iron' });
  assert.ok(ironWin.gained > normalWin.gained);

  // Buy spoils talent Lv.1 (50g) and verify increased War Gold gain
  const talRes = upgradeCampaignTalent('spoils');
  assert.equal(talRes.ok, true);
  const boostedWin = awardCampaignWarGold({ stageId: 1, victory: true, stars: 3, challengeMode: 'normal' });
  assert.ok(boostedWin.gained > normalWin.gained);
});

test('getNewlyUnlockedUnit unlocks progressive units on first clear of stages 1-4', () => {
  assert.equal(getNewlyUnlockedUnit(1, false), 'lancero');
  assert.equal(getNewlyUnlockedUnit(1, true), null);
  assert.equal(getNewlyUnlockedUnit(2, false), 'curandero');
  assert.equal(getNewlyUnlockedUnit(3, false), 'mago');
  assert.equal(getNewlyUnlockedUnit(4, false), 'asesino');
  assert.equal(getNewlyUnlockedUnit(10, false), null);
});

test('pickRandomPerks returns 3 unique perks and every defense perk applies cleanly', () => {
  const state = createInitialState();
  state.gameMode = 'defense';
  resetMatchState(state);
  const u = spawnUnit(state, 'espadachin', 'blue', 200, 520);
  u.hp = Math.floor(u.maxHp / 2);
  state.banners.blue.hp = 150;

  const picked = pickRandomPerks(state, 3);
  assert.equal(picked.length, 3);
  assert.equal(new Set(picked.map((p) => p.id)).size, 3);

  for (const perk of DEFENSE_PERKS) {
    perk.apply(state);
  }
  assert.equal(u.hp, u.maxHp); // heal_all restored HP
  assert.ok(state.defense.towerDmg > 12);
});
