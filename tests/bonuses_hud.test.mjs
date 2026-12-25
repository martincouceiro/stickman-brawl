import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installMockBrowser } from './helpers/mockDom.mjs';

const { storage } = installMockBrowser();

// Minimal DOM element mock for HUD controller tests
function makeEl(id, initialClasses = []) {
  const classes = new Set(initialClasses);
  const listeners = new Map();
  return {
    id,
    innerHTML: '',
    textContent: '',
    disabled: false,
    className: '',
    dataset: {},
    classList: {
      add: (...cls) => cls.forEach((c) => classes.add(c)),
      remove: (...cls) => cls.forEach((c) => classes.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
        } else if (force) {
          classes.add(c);
        } else {
          classes.delete(c);
        }
      },
      contains: (c) => classes.has(c)
    },
    addEventListener: (evt, fn) => {
      if (!listeners.has(evt)) listeners.set(evt, []);
      listeners.get(evt).push(fn);
    },
    click: () => {
      const fns = listeners.get('click') || [];
      fns.forEach((fn) => fn({ stopPropagation: () => {} }));
    }
  };
}

const domMap = new Map();
for (const id of [
  'bonusesBar',
  'bonusesPopover',
  'bonusesPopoverList',
  'closeBonusesPopoverBtn',
  'sideBonusesSection',
  'sideBonusesList'
]) {
  domMap.set(id, makeEl(id, ['hidden']));
}
globalThis.document.getElementById = (id) => domMap.get(id) || null;

const { createInitialState, resetMatchState } = await import('../src/core/state.js');
const {
  DEFENSE_PERKS,
  getStageDef,
  saveCampaignStageResult,
  upgradeCampaignBuilding,
  resetCampaignProgress
} = await import('../src/core/defense.js');
const { setLang, t } = await import('../src/systems/i18n.js');
const { createHudController } = await import('../src/ui/hud.js');

test('Wave banners omit enemy unit composition previews in ES and EN', () => {
  const hudSrc = fs.readFileSync(new URL('../src/ui/hud.js', import.meta.url), 'utf8');
  assert.equal(hudSrc.includes('tWavePreview'), false, 'hud.js must not use tWavePreview');
  assert.equal(hudSrc.includes('eDef.preview'), false, 'hud.js must not render eDef.preview');

  for (const lang of ['es', 'en']) {
    setLang(lang);
    const campBanner = t('map_legend_defense', { id: 1, w: 2, max: 3, title: 'Escolta' });
    const endlessBanner = t('map_legend_endless', { w: 4, title: 'Vanguardia' });

    assert.equal(campBanner.includes('{preview}'), false, `${lang} map_legend_defense should not have {preview}`);
    assert.equal(endlessBanner.includes('{preview}'), false, `${lang} map_legend_endless should not have {preview}`);
    assert.equal(endlessBanner.includes('♾️'), false, `${lang} map_legend_endless should not use raw infinity emoji`);
    assert.ok(campBanner.includes('Escolta'));
    assert.ok(endlessBanner.includes('Vanguardia'));
  }
  setLang('es');
});

test('Battle Bonuses HUD renders stacked wave perks, toggles popover, and hides in Skirmish/overlays', () => {
  storage.clear();
  resetCampaignProgress();

  const state = createInitialState();
  const hud = createHudController({
    state,
    getMyTeam: () => 'blue',
    getMyGold: () => state.blueGold,
    getNetRole: () => null,
    onSelectUnit: () => {},
    onSelectMap: () => {},
    onSelectDifficulty: () => {}
  });

  // 1. Skirmish mode -> always hidden
  state.gameMode = 'skirmish';
  resetMatchState(state);
  hud.renderBattleBonuses(false);
  assert.equal(domMap.get('bonusesBar').classList.contains('hidden'), true);
  assert.equal(domMap.get('sideBonusesSection').classList.contains('hidden'), true);

  // 2. Survival (Endless) fresh -> appliedPerks empty, hidden
  state.gameMode = 'defense';
  state.defense.isEndless = true;
  state.defense.challengeMode = 'endless';
  resetMatchState(state);
  assert.deepEqual(state.defense.appliedPerks, {});
  hud.renderBattleBonuses(false);
  assert.equal(domMap.get('bonusesBar').classList.contains('hidden'), true);

  // 3. Apply stacked wave perks: 2x troop_dmg, 1x tower_power, 1x repair
  const dmgPerk = DEFENSE_PERKS.find((p) => p.id === 'troop_dmg');
  const towerPerk = DEFENSE_PERKS.find((p) => p.id === 'tower_power');
  const repairPerk = DEFENSE_PERKS.find((p) => p.id === 'repair');

  dmgPerk.apply(state);
  dmgPerk.apply(state);
  towerPerk.apply(state);
  repairPerk.apply(state);
  state.defense.appliedPerks = { troop_dmg: 2, tower_power: 1, repair: 1 };

  setLang('es');
  hud.renderBattleBonuses(false);

  const bar = domMap.get('bonusesBar');
  const popover = domMap.get('bonusesPopover');
  const popoverList = domMap.get('bonusesPopoverList');
  const sideSection = domMap.get('sideBonusesSection');

  assert.equal(bar.classList.contains('hidden'), false);
  assert.equal(sideSection.classList.contains('hidden'), false);
  assert.ok(bar.innerHTML.includes('+32% DMG'), `Expected stacked +32% DMG, got: ${bar.innerHTML}`);
  assert.ok(bar.innerHTML.includes('×2'), 'Expected ×2 stack badge for troop_dmg');
  assert.ok(bar.innerHTML.includes('Torre +50%'));
  assert.ok(bar.innerHTML.includes('+35 HP'));
  assert.equal(bar.innerHTML.includes('Reino'), false, 'Survival must not show Campaign Kingdom bonuses');

  // Popover toggles on click and closes via close button
  assert.equal(popover.classList.contains('hidden'), true);
  bar.click();
  assert.equal(popover.classList.contains('hidden'), false);
  assert.ok(popoverList.innerHTML.includes('Filo Afilado'));
  assert.ok(popoverList.innerHTML.includes('Flechas de Fuego'));
  assert.ok(popoverList.innerHTML.includes('Muros de Piedra'));
  domMap.get('closeBonusesPopoverBtn').click();
  assert.equal(popover.classList.contains('hidden'), true);

  // EN localization check
  setLang('en');
  hud.renderBattleBonuses(false);
  assert.ok(bar.innerHTML.includes('Tower +50%'));
  assert.ok(popoverList.innerHTML.includes('Keen Edge'));
  assert.ok(popoverList.innerHTML.includes('Fire Arrows'));
  setLang('es');

  // 4. Hiding when overlay is open
  bar.click();
  assert.equal(popover.classList.contains('hidden'), false);
  hud.renderBattleBonuses(true);
  assert.equal(bar.classList.contains('hidden'), true);
  assert.equal(popover.classList.contains('hidden'), true);

  // 5. Reset match clears appliedPerks
  resetMatchState(state);
  assert.deepEqual(state.defense.appliedPerks, {});
});

test('Campaign mode displays Kingdom Upgrades pill when buildings are upgraded, while Survival ignores them', () => {
  storage.clear();
  resetCampaignProgress();

  // Beat stage 7 so 'cuartel' (unlockAfterStage: 7) is unlocked, plus plenty of stars
  saveCampaignStageResult(1, 3, 'normal');
  saveCampaignStageResult(7, 3, 'normal');
  const upg = upgradeCampaignBuilding('cuartel');
  assert.equal(upg.ok, true);

  const state = createInitialState();
  const hud = createHudController({
    state,
    getMyTeam: () => 'blue',
    getMyGold: () => state.blueGold,
    getNetRole: () => null,
    onSelectUnit: () => {},
    onSelectMap: () => {},
    onSelectDifficulty: () => {}
  });

  // Campaign battle -> shows Kingdom pill
  state.gameMode = 'defense';
  state.defense.isEndless = false;
  state.defense.challengeMode = 'normal';
  state.defense.stageId = 1;
  resetMatchState(state);

  setLang('es');
  hud.renderBattleBonuses(false);
  assert.equal(domMap.get('bonusesBar').classList.contains('hidden'), false);
  assert.ok(domMap.get('bonusesBar').innerHTML.includes('Reino (1)'));
  assert.ok(domMap.get('bonusesPopoverList').innerHTML.includes('+8% HP cuerpo a cuerpo'));

  // Survival battle -> ignores Campaign Kingdom upgrades
  state.defense.isEndless = true;
  state.defense.challengeMode = 'endless';
  resetMatchState(state);
  hud.renderBattleBonuses(false);
  assert.equal(domMap.get('bonusesBar').classList.contains('hidden'), true);
});

test('Campaign Heroic and Iron challenge modes enforce 1-HP tower and mega-wave invariants', () => {
  storage.clear();
  resetCampaignProgress();

  const stage = getStageDef(1);
  const repairPerk = DEFENSE_PERKS.find((p) => p.id === 'repair');

  // Heroic: 1 HP tower, +4 bonus gold, repair perk is a no-op
  const heroicState = createInitialState();
  heroicState.gameMode = 'defense';
  heroicState.defense.stageId = 1;
  heroicState.defense.challengeMode = 'heroic';
  resetMatchState(heroicState);

  assert.equal(heroicState.banners.blue.maxHp, 1);
  assert.equal(heroicState.banners.blue.hp, 1);
  assert.equal(heroicState.blueGold, stage.startGold + 4);
  repairPerk.apply(heroicState);
  assert.equal(heroicState.banners.blue.maxHp, 1);
  assert.equal(heroicState.banners.blue.hp, 1);

  // Iron: single mega-wave (maxWaves === 1) and +10 bonus gold
  const ironState = createInitialState();
  ironState.gameMode = 'defense';
  ironState.defense.stageId = 1;
  ironState.defense.challengeMode = 'iron';
  resetMatchState(ironState);

  assert.equal(ironState.defense.maxWaves, 1);
  assert.equal(ironState.blueGold, stage.startGold + 10);
});

test('index.html and styles.css include Battle Bonuses DOM and centered #fightBtn active fix', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of [
    'bonusesBar',
    'bonusesPopover',
    'bonusesPopoverList',
    'closeBonusesPopoverBtn',
    'sideBonusesSection',
    'sideBonusesList'
  ]) {
    assert.ok(html.includes(`id="${id}"`), `index.html missing id="${id}"`);
  }

  const css = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.ok(
    css.includes('#fightBtn:active:not(:disabled)') && css.includes('translate(-50%, 2px)'),
    'styles.css must preserve horizontal centering on #fightBtn:active'
  );
});
