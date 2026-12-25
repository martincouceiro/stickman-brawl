import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { installMockBrowser } from './helpers/mockDom.mjs';

installMockBrowser();

const { MAPS, UNIT_ORDER, SYNERGY_INFO } = await import('../src/core/config.js');
const { CAMPAIGN_STAGES, CAMPAIGN_BUILDINGS, DEFENSE_PERKS } = await import('../src/core/defense.js');
const {
  setLang,
  toggleLang,
  getLang,
  t,
  tMap,
  tUnit,
  tSynergy,
  tPerk,
  tBuilding,
  tRegion,
  tStageName,
  tWaveTitle,
  tWavePreview
} = await import('../src/systems/i18n.js');

test('i18n ES and EN string tables have matching keys', () => {
  const code = fs.readFileSync(path.join(process.cwd(), 'src/systems/i18n.js'), 'utf8').replace(/\r\n/g, '\n');
  const dictMatch = code.match(/const STRINGS = \{([\s\S]*?)\n\};/);
  assert.ok(dictMatch, 'Found STRINGS block');
  const dictBody = dictMatch[1];
  const esMatch = dictBody.match(/\bes:\s*\{([\s\S]*?)\n  \},\s*\n  en:\s*\{/);
  const enMatch = dictBody.match(/\ben:\s*\{([\s\S]*?)\n  \}\s*$/);
  assert.ok(esMatch && enMatch, 'Found es and en string blocks');

  const extractKeys = (block) => new Set(
    [...block.matchAll(/^\s+([a-z0-9_]+):/gm)].map((m) => m[1])
  );
  const esKeys = extractKeys(esMatch[1]);
  const enKeys = extractKeys(enMatch[1]);

  const missingInEn = [...esKeys].filter((k) => !enKeys.has(k));
  const missingInEs = [...enKeys].filter((k) => !esKeys.has(k));

  assert.deepEqual(missingInEn, [], 'Keys present in ES but missing in EN');
  assert.deepEqual(missingInEs, [], 'Keys present in EN but missing in ES');
});

test('all entity, perk, building, synergy, region, and 24-stage translations resolve in ES and EN', () => {
  for (const lang of ['es', 'en']) {
    setLang(lang);
    assert.equal(getLang(), lang);

    for (const unitId of UNIT_ORDER) {
      const u = tUnit(unitId);
      assert.ok(u.name && u.role && u.special);
    }
    for (const mapKey of Object.keys(MAPS)) {
      const m = tMap(mapKey);
      assert.ok(m.name && m.legend);
      assert.ok(tRegion(mapKey).length > 0);
    }
    for (const synKey of Object.keys(SYNERGY_INFO)) {
      const s = tSynergy(synKey);
      assert.ok(s.name && s.desc);
    }
    for (const perk of DEFENSE_PERKS) {
      const p = tPerk(perk.id);
      assert.ok(p.name && p.desc);
    }
    for (const bld of CAMPAIGN_BUILDINGS) {
      const b = tBuilding(bld.id);
      assert.ok(b.name && b.desc && b.bonusLabels.length === 3);
    }
    for (const st of CAMPAIGN_STAGES) {
      assert.ok(tStageName(st).length > 0);
      st.waves.forEach((_, idx) => {
        assert.ok(tWaveTitle(st, idx).length > 0);
        assert.ok(tWavePreview(st, idx).length > 0);
      });
    }
  }

  // Interpolation & toggleLang
  setLang('en');
  assert.ok(t('campaign_level', { n: 5 }).includes('5'));
  toggleLang();
  assert.equal(getLang(), 'es');
});
