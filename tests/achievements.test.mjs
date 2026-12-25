import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installMockBrowser } from './helpers/mockDom.mjs';

const { storage } = installMockBrowser();

const {
  ACHIEVEMENT_DEFS,
  onAchievementUnlocked,
  evaluateAchievements,
  recordStatIncrement,
  recordStatMax,
  getAchievementsSummary
} = await import('../src/core/achievements.js');
const { saveCampaignStageResult, resetCampaignProgress } = await import('../src/core/defense.js');
const { recordEndlessWaveCleared } = await import('../src/core/endless.js');
const { setLang, tAchievement } = await import('../src/systems/i18n.js');

test('all 15 achievements have unique IDs, existing PNG icons on disk, and ES/EN translations', () => {
  assert.equal(ACHIEVEMENT_DEFS.length, 15);
  const seen = new Set();

  for (const def of ACHIEVEMENT_DEFS) {
    assert.equal(seen.has(def.id), false, `Duplicate achievement id: ${def.id}`);
    seen.add(def.id);
    assert.ok(def.iconSrc.startsWith('./assets/ui/icons/'), `${def.id} should use Shikashi icon path`);
    const fileUrl = new URL('../' + def.iconSrc.replace(/^\.\//, ''), import.meta.url);
    assert.equal(fs.existsSync(fileUrl), true, `Missing icon file for ${def.id}: ${def.iconSrc}`);
    assert.ok(def.goal >= 1);

    for (const lang of ['es', 'en']) {
      setLang(lang);
      const tr = tAchievement(def.id);
      assert.ok(tr && tr.name && tr.name !== def.id, `Missing ${lang} name for ${def.id}`);
      assert.ok(tr && tr.desc && tr.desc.length > 0, `Missing ${lang} desc for ${def.id}`);
    }
  }
  setLang('es');
});

test('stat-based achievements unlock once and notify listeners without duplicates', () => {
  storage.clear();
  resetCampaignProgress();

  const fired = [];
  const off = onAchievementUnlocked((def) => fired.push(def.id));
  try {
    const u1 = recordStatIncrement('totalWins', 1);
    assert.deepEqual(u1.map((d) => d.id), ['first_blood']);

    // Re-incrementing must not re-fire first_blood
    const u2 = recordStatIncrement('totalWins', 2);
    assert.equal(u2.length, 0);

    const u3 = recordStatIncrement('totalKills', 100);
    assert.deepEqual(u3.map((d) => d.id), ['slayer_100']);

    const u4 = recordStatMax('maxSynergies', 3);
    assert.deepEqual(u4.map((d) => d.id), ['synergy_master']);

    const u5 = recordStatIncrement('sheepExplosions', 1);
    assert.deepEqual(u5.map((d) => d.id), ['sheep_bomber']);

    assert.deepEqual(fired, ['first_blood', 'slayer_100', 'synergy_master', 'sheep_bomber']);

    const summary = getAchievementsSummary();
    assert.equal(summary.unlockedCount, 4);
    assert.equal(summary.total, 15);
  } finally {
    off();
  }
});

test('cross-system achievements unlock from Campaign and Survival progress', () => {
  storage.clear();
  resetCampaignProgress();

  // Clear Act I boss (stage 4) on Heroic & Iron
  saveCampaignStageResult(4, 3, 'normal');
  saveCampaignStageResult(4, 3, 'heroic');
  saveCampaignStageResult(4, 3, 'iron');
  // Reach Wave 10 in Endless
  recordEndlessWaveCleared(10, 'pradera');

  const unlockedIds = evaluateAchievements().map((d) => d.id);
  assert.ok(unlockedIds.includes('campaign_act1'));
  assert.ok(unlockedIds.includes('heroic_clear'));
  assert.ok(unlockedIds.includes('iron_clear'));
  assert.ok(unlockedIds.includes('endless_5'));
  assert.ok(unlockedIds.includes('endless_10'));
  assert.equal(unlockedIds.includes('endless_20'), false);
});
