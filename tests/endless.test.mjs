import test from 'node:test';
import assert from 'node:assert/strict';
import { installMockBrowser } from './helpers/mockDom.mjs';

const { storage } = installMockBrowser();

const {
  ENDLESS_START_GOLD,
  loadEndlessStats,
  recordEndlessWaveCleared,
  saveEndlessRunResult,
  getEndlessEnemyScales,
  getEndlessWaveDef,
  buildEndlessWaveQueue
} = await import('../src/core/endless.js');

test('getEndlessEnemyScales increases HP and DMG monotonically across waves', () => {
  let prev = getEndlessEnemyScales(1);
  assert.ok(prev.hpScale >= 1 && prev.dmgScale >= 1);
  for (let w = 2; w <= 25; w++) {
    const cur = getEndlessEnemyScales(w);
    assert.ok(cur.hpScale > prev.hpScale, `Wave ${w} hpScale (${cur.hpScale}) should exceed wave ${w - 1} (${prev.hpScale})`);
    assert.ok(cur.dmgScale > prev.dmgScale, `Wave ${w} dmgScale (${cur.dmgScale}) should exceed wave ${w - 1} (${prev.dmgScale})`);
    prev = cur;
  }
});

test('getEndlessWaveDef produces Boss waves every 5th wave with ES/EN titles and valid spawns', () => {
  assert.equal(ENDLESS_START_GOLD, 16);

  for (let w = 1; w <= 15; w++) {
    const es = getEndlessWaveDef(w, 'es');
    const en = getEndlessWaveDef(w, 'en');
    assert.equal(es.wave, w);
    assert.equal(es.isBossWave, w % 5 === 0);
    assert.ok(es.title.length > 0 && en.title.length > 0);
    assert.ok(es.preview.length > 0);
    assert.ok(es.spawns.length > 0);
    assert.ok(es.reward >= 6);

    if (w % 5 === 0) {
      assert.ok(es.spawns.some((s) => s.isBoss), `Wave ${w} must include a boss spawn`);
    } else {
      assert.equal(es.spawns.some((s) => s.isBoss), false, `Wave ${w} should not be a boss wave`);
    }
  }
});

test('buildEndlessWaveQueue returns chronologically sorted spawns with boss flag preserved', () => {
  const { waveDef, queue } = buildEndlessWaveQueue(5);
  assert.equal(waveDef.isBossWave, true);
  assert.ok(queue.length >= 6);
  assert.ok(queue.some((q) => q.isBoss));

  for (let i = 1; i < queue.length; i++) {
    assert.ok(queue[i].spawnAt >= queue[i - 1].spawnAt, 'Spawn queue must be sorted by spawnAt');
  }
});

test('Endless stats persist bestWave, bestWaveByMap, totalWavesCleared, and totalRuns cleanly', () => {
  storage.clear();
  const initial = loadEndlessStats();
  assert.equal(initial.bestWave, 0);
  assert.equal(initial.totalRuns, 0);
  assert.equal(initial.totalWavesCleared, 0);

  const r1 = recordEndlessWaveCleared(3, 'bosque');
  assert.equal(r1.isNewRecord, true);
  assert.equal(r1.bestWave, 3);
  assert.equal(r1.stats.bestWaveByMap.bosque, 3);
  assert.equal(r1.stats.totalWavesCleared, 1);

  const r2 = recordEndlessWaveCleared(2, 'pradera');
  assert.equal(r2.isNewRecord, false);
  assert.equal(r2.bestWave, 3);
  assert.equal(r2.stats.bestWaveByMap.pradera, 2);
  assert.equal(r2.stats.totalWavesCleared, 2);

  const run = saveEndlessRunResult(6, 'ruinas');
  assert.equal(run.isNewRecord, true);
  assert.equal(run.bestWave, 6);
  assert.equal(run.stats.totalRuns, 1);
  assert.equal(run.stats.bestWaveByMap.ruinas, 6);
});
