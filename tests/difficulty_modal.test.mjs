import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installMockBrowser } from './helpers/mockDom.mjs';

installMockBrowser();

const { UNIT_TYPES } = await import('../src/core/config.js');
const { createInitialState, resetMatchState } = await import('../src/core/state.js');
const { spawnUnit, spawnRedPrepArmy, updateSimulation } = await import('../src/core/simulation.js');
const { ENDLESS_START_GOLD } = await import('../src/core/endless.js');
const { setLang, t } = await import('../src/systems/i18n.js');

test('Skirmish difficulty scales enemy HP, army budget, and gold income while keeping Blue fair', () => {
  const hpByDiff = {};
  const budgetCostByDiff = {};
  const redGoldGainByDiff = {};

  for (const diff of ['easy', 'normal', 'hard']) {
    const state = createInitialState();
    state.gameMode = 'skirmish';
    state.difficulty = diff;
    state.currentMap = 'pradera';
    resetMatchState(state);

    const blue = spawnUnit(state, 'escudero', 'blue', 200, 520);
    const red = spawnUnit(state, 'escudero', 'red', 200, 180);
    assert.equal(blue.maxHp, UNIT_TYPES.escudero.hp, `Blue HP should stay baseline on ${diff}`);
    hpByDiff[diff] = red.maxHp;

    // Army prep budget test
    state.units = [];
    spawnRedPrepArmy(state);
    budgetCostByDiff[diff] = state.units.reduce((sum, u) => sum + UNIT_TYPES[u.type].cost, 0);

    // Passive gold income test during battle
    state.units = [];
    state.phase = 'battle';
    state.blueGold = 0;
    state.redGold = 0;
    state.aiSpawnTimer = 999; // prevent spending during 1s tick
    updateSimulation(state, 1.0, {});
    redGoldGainByDiff[diff] = state.redGold;
    assert.ok(Math.abs(state.blueGold - 0.35) < 0.05, `Blue gold income stays 0.35/s on ${diff}`);
  }

  assert.ok(hpByDiff.easy < hpByDiff.normal && hpByDiff.normal < hpByDiff.hard,
    `Expected Red HP easy < normal < hard, got ${JSON.stringify(hpByDiff)}`);
  assert.equal(budgetCostByDiff.easy, 11);
  assert.equal(budgetCostByDiff.normal, 14);
  assert.equal(budgetCostByDiff.hard, 18);
  assert.ok(redGoldGainByDiff.easy < redGoldGainByDiff.normal && redGoldGainByDiff.normal < redGoldGainByDiff.hard,
    `Expected Red gold rate easy < normal < hard, got ${JSON.stringify(redGoldGainByDiff)}`);
});

test('1v1 Multiplayer ignores single-player difficulty so both sides stay symmetric', () => {
  const state = createInitialState();
  state.gameMode = 'skirmish';
  state.difficulty = 'hard';
  state.multiplayer = { role: 'host' };
  resetMatchState(state);

  const blue = spawnUnit(state, 'escudero', 'blue', 200, 520);
  const red = spawnUnit(state, 'escudero', 'red', 200, 180);
  assert.equal(red.maxHp, blue.maxHp);

  state.phase = 'battle';
  state.blueGold = 0;
  state.redGold = 0;
  updateSimulation(state, 1.0, {});
  assert.ok(Math.abs(state.redGold - state.blueGold) < 0.01);
});

test('Survival (Endless) difficulty scales starting gold and enemy wave HP', () => {
  const startGold = {};
  const enemyHp = {};

  for (const diff of ['easy', 'normal', 'hard']) {
    const state = createInitialState();
    state.gameMode = 'defense';
    state.difficulty = diff;
    state.defense.isEndless = true;
    state.defense.challengeMode = 'endless';
    resetMatchState(state);

    startGold[diff] = state.blueGold;
    const red = spawnUnit(state, 'espadachin', 'red', 220, 100);
    enemyHp[diff] = red.maxHp;
  }

  assert.equal(startGold.easy, ENDLESS_START_GOLD + 2);
  assert.equal(startGold.normal, ENDLESS_START_GOLD);
  assert.equal(startGold.hard, ENDLESS_START_GOLD - 2);
  assert.ok(enemyHp.easy < enemyHp.normal && enemyHp.normal < enemyHp.hard,
    `Expected Endless enemy HP easy < normal < hard, got ${JSON.stringify(enemyHp)}`);
});

test('Pre-match map & difficulty modal structure, transition curtain, and i18n keys exist cleanly', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

  // Pre-match modal + difficulty buttons + transition curtain exist
  assert.ok(html.includes('id="skirmishMapModal"'));
  assert.ok(html.includes('id="skirmishMapList"'));
  assert.ok(html.includes('id="skirmishDiffRow"'));
  assert.ok(html.includes('data-diff="easy"'));
  assert.ok(html.includes('data-diff="normal"'));
  assert.ok(html.includes('data-diff="hard"'));
  assert.ok(html.includes('id="skirmishMapConfirmBtn"'));
  assert.ok(html.includes('id="modeTransitionCurtain"'));

  // No X close button on map modal and no in-game map selectors
  assert.equal(html.includes('id="closeSkirmishMapBtn"'), false);
  assert.equal(html.includes('id="skirmishMapPillBtn"'), false);
  assert.equal(html.includes('id="mapSelectGroup"'), false);

  // Bilingual ES & EN keys resolve (including B1 medieval ranks & descriptions)
  const keys = [
    'map_picker_title', 'map_picker_deploy',
    'map_tag_pradera', 'map_tag_puentes', 'map_tag_bosque', 'map_tag_colina', 'map_tag_ruinas',
    'diff_label', 'diff_easy', 'diff_normal', 'diff_hard',
    'diff_desc_easy', 'diff_desc_normal', 'diff_desc_hard'
  ];
  for (const lang of ['es', 'en']) {
    setLang(lang);
    for (const k of keys) {
      const val = t(k);
      assert.ok(val && val !== k, `Missing ${lang} translation for ${k}`);
    }
  }
  setLang('es');
  assert.equal(t('diff_easy'), 'Recluta');
  assert.equal(t('diff_normal'), 'Capitán');
  assert.equal(t('diff_hard'), 'Leyenda');
  setLang('en');
  assert.equal(t('diff_easy'), 'Recruit');
  assert.equal(t('diff_normal'), 'Captain');
  assert.equal(t('diff_hard'), 'Legend');
  setLang('es');

  // CSS defines all B1/C1 color pills and GPU SVG iris mask classes
  const css = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  for (const cls of [
    '.ts-diff-pill', '.ts-diff-idle', '.ts-diff-emerald',
    '.ts-diff-blue', '.ts-diff-red', '.ts-diff-gold', '.ts-diff-iron',
    '.iris-mask-circle', '.iris-ring-circle'
  ]) {
    assert.ok(css.includes(cls), `styles.css missing ${cls}`);
  }
});
