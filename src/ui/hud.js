// =========================================================================
// IN-GAME HUD, UNIT INSPECTOR, SYNERGIES, VICTORY BANNER & SETTINGS SYNC
// =========================================================================
import {
  getMaxUnitsPerTeam,
  MAPS,
  UNIT_TYPES,
  UNIT_ORDER,
  SYNERGY_INFO
} from '../core/config.js';
import { Sound } from '../systems/sound.js';
import { getUnitSvg } from '../render/icons.js';
import {
  CAMPAIGN_STAGES,
  DEFENSE_PERKS,
  getStageDef,
  getKingdomBonuses,
  loadCampaignProgress,
  getMaxCampaignStars,
  getTotalCampaignStars,
  isCampaignUnitUnlocked,
  getUnitUnlockStage
} from '../core/defense.js';
import {
  getLang,
  t,
  tMap,
  tUnit,
  tSynergy,
  tPerk,
  tStageName,
  tWaveTitle
} from '../systems/i18n.js';
import { getEndlessWaveDef } from '../core/endless.js';

export function formatStars(count) {
  return '⭐'.repeat(count) + '☆'.repeat(Math.max(0, 3 - count));
}

export function getLangFlagSvg(lang) {
  if (lang === 'en') {
    return `<svg viewBox="0 0 24 16" class="w-5 h-3.5 rounded-[3px] border border-[#1e1b18] shrink-0" aria-hidden="true">
      <rect width="24" height="16" fill="#1e3a8a"/>
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#ffffff" stroke-width="3.2"/>
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#dc2626" stroke-width="1.5"/>
      <path d="M12 0 V16 M0 8 H24" stroke="#ffffff" stroke-width="5"/>
      <path d="M12 0 V16 M0 8 H24" stroke="#dc2626" stroke-width="2.8"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 24 16" class="w-5 h-3.5 rounded-[3px] border border-[#1e1b18] shrink-0" aria-hidden="true">
    <rect width="24" height="4" y="0" fill="#c81e1e"/>
    <rect width="24" height="8" y="4" fill="#facc15"/>
    <rect width="24" height="4" y="12" fill="#c81e1e"/>
    <rect x="6" y="6" width="3" height="4" rx="0.5" fill="#b45309"/>
  </svg>`;
}

export function createHudController(deps) {
  const { state, getMyTeam, getMyGold, getNetRole, onSelectUnit } = deps;

  function showToast(msg) {
    const el = document.getElementById('toastMsg');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add('hidden'), 1700);
  }

  function renderMapLegendHtml(mapKey) {
    const m = MAPS[mapKey] || MAPS.pradera;
    return `<img src="${m.icon}" alt="" class="ui-icon w-4 h-4 shrink-0"><span class="truncate">${tMap(mapKey).legend}</span>`;
  }

  const MAP_MINI_DESC = {
    es: {
      pradera: 'Campo abierto y árboles',
      puentes: 'Río y dos puentes',
      bosque: 'Bosque denso y sigilo',
      colina: 'Cimas altas y rampas',
      ruinas: 'Cuatro lagos simétricos'
    },
    en: {
      pradera: 'Open field & trees',
      puentes: 'River & two bridges',
      bosque: 'Dense woods & stealth',
      colina: 'High cliffs & ramps',
      ruinas: 'Four symmetric lakes'
    }
  };

  function syncMapSelectors(mapKey) {
    document.getElementById('mapLegend').innerHTML = renderMapLegendHtml(mapKey);

    const listEl = document.getElementById('skirmishMapList');
    if (listEl) {
      const MAP_BADGE_BG = {
        pradera: 'from-[#4f8f7a] to-[#2e6253]',
        puentes: 'from-[#4b8ea0] to-[#2c6173]',
        bosque: 'from-[#3f7a4d] to-[#244e2f]',
        colina: 'from-[#d9a648] to-[#9b6a21]',
        ruinas: 'from-[#4b8ea0] to-[#2c6173]'
      };
      const lang = getLang() === 'en' ? 'en' : 'es';
      const keys = Object.keys(MAPS);
      listEl.innerHTML = '';
      keys.forEach((k) => {
        const m = MAPS[k];
        const meta = tMap(k);
        const shortDesc = MAP_MINI_DESC[lang][k] || '';
        const active = k === mapKey;
        const badgeBg = MAP_BADGE_BG[k] || 'from-[#4f8f7a] to-[#2e6253]';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.map = k;
        btn.className = `skirmish-map-pill w-full flex items-center gap-2.5 text-left px-0.5 py-0.5 map-ts-paper ${active ? 'map-ts-paper-glow' : 'map-ts-paper-dim'}`;
        btn.innerHTML = `
          <div class="w-8 h-8 rounded-lg bg-gradient-to-b ${badgeBg} border-2 ${active ? 'border-[#fbbf24] ring-1 ring-[#231d19]' : 'border-[#231d19]'} shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] flex items-center justify-center shrink-0">
            <img src="${m.icon}" class="ui-icon w-5 h-5" alt="">
          </div>
          <div class="min-w-0 flex-1">
            <div class="font-game text-xs sm:text-[13px] font-extrabold text-[#2b170b] leading-tight truncate">${meta.name}</div>
            <div class="text-[10px] font-semibold text-[#6b4426] leading-tight mt-0.5 truncate">${shortDesc}</div>
          </div>
        `;
        btn.addEventListener('click', () => {
          Sound.init();
          if (typeof deps.onSelectMap === 'function') deps.onSelectMap(k);
        });
        listEl.appendChild(btn);
      });
    }
  }

  let mapPickerCloseTimer = null;

  function syncDifficultyButtons() {
    const diff = state.difficulty || 'normal';
    const DIFF_CLS = {
      easy: 'ts-diff-emerald',
      normal: 'ts-diff-blue',
      hard: 'ts-diff-red'
    };
    document.querySelectorAll('.skirmish-diff-btn').forEach((btn) => {
      const key = btn.dataset.diff;
      const active = key === diff;
      btn.className = `skirmish-diff-btn ts-diff-pill font-game text-[11px] leading-none ${active ? (DIFF_CLS[key] || 'ts-diff-blue') : 'ts-diff-idle'}`;
    });
    const descEl = document.getElementById('skirmishDiffDesc');
    if (descEl) {
      descEl.textContent = t(`diff_desc_${diff}`);
    }
  }

  function openMapPicker() {
    const modal = document.getElementById('skirmishMapModal');
    if (!modal) return;
    if (mapPickerCloseTimer) {
      clearTimeout(mapPickerCloseTimer);
      mapPickerCloseTimer = null;
    }
    syncMapSelectors(state.currentMap);
    syncDifficultyButtons();
    modal.classList.remove('modal-closing', 'hidden');
    updateHUD();
  }

  function closeMapPicker(immediate = false) {
    const modal = document.getElementById('skirmishMapModal');
    if (!modal || modal.classList.contains('hidden')) return;
    if (immediate) {
      modal.classList.remove('modal-closing');
      modal.classList.add('hidden');
      updateHUD();
      return;
    }
    modal.classList.add('modal-closing');
    if (mapPickerCloseTimer) clearTimeout(mapPickerCloseTimer);
    mapPickerCloseTimer = setTimeout(() => {
      modal.classList.add('hidden');
      modal.classList.remove('modal-closing');
      mapPickerCloseTimer = null;
      updateHUD();
    }, 140);
  }

  function updateUnitInspector() {
    const typeId = state.selectedUnitType;
    const def = UNIT_TYPES[typeId];
    if (!def) return;
    const uText = tUnit(typeId);

    const team = getMyTeam();
    const keyIndex = UNIT_ORDER.indexOf(typeId) + 1;
    const svgHtml = getUnitSvg(typeId, team);
    const dmgLabel = typeId === 'curandero' ? t('stat_heal') : t('stat_dmg');
    const statsHtml = `
      <div class="bg-[#e8d3a6] rounded-xl py-1.5 border border-[#b08952]">
        <div class="text-[9px] text-[#6e4526] font-bold">${t('stat_hp')}</div>
        <div class="font-game text-emerald-800 text-xs">${def.hp}</div>
      </div>
      <div class="bg-[#e8d3a6] rounded-xl py-1.5 border border-[#b08952]">
        <div class="text-[9px] text-[#6e4526] font-bold">${dmgLabel}</div>
        <div class="font-game text-rose-800 text-xs">${def.dmg}</div>
      </div>
      <div class="bg-[#e8d3a6] rounded-xl py-1.5 border border-[#b08952]">
        <div class="text-[9px] text-[#6e4526] font-bold">${t('stat_range')}</div>
        <div class="font-game text-blue-800 text-xs">${def.range}</div>
      </div>
      <div class="bg-[#e8d3a6] rounded-xl py-1.5 border border-[#b08952]">
        <div class="text-[9px] text-[#6e4526] font-bold">${t('stat_speed')}</div>
        <div class="font-game text-amber-800 text-xs">${def.speed}</div>
      </div>
    `;

    // Desktop sidebar
    document.getElementById('sideUnitKey').textContent = t('inspector_key', { n: keyIndex });
    document.getElementById('sideUnitSvg').innerHTML = svgHtml;
    document.getElementById('sideUnitName').textContent = uText.name;
    const costHtml = `${def.cost}<img src="./assets/ui/icons/icon_coin.png" alt="" class="ui-icon w-3.5 h-3.5">`;
    document.getElementById('sideUnitCost').innerHTML = costHtml;
    document.getElementById('sideUnitRole').textContent = uText.role;
    document.getElementById('sideUnitStats').innerHTML = statsHtml;
    document.getElementById('sideUnitSpecial').textContent = uText.special;
    document.getElementById('sideUnitStrong').textContent = uText.strong;
    document.getElementById('sideUnitWeak').textContent = uText.weak;

    // Mobile popover
    document.getElementById('popUnitSvg').innerHTML = svgHtml;
    document.getElementById('popUnitName').textContent = uText.name;
    document.getElementById('popUnitCost').innerHTML = costHtml;
    document.getElementById('popUnitRole').textContent = uText.role;
    document.getElementById('popUnitStats').innerHTML = statsHtml;
    document.getElementById('popUnitSpecial').textContent = uText.special;
    document.getElementById('popUnitStrong').textContent = uText.strong;
    document.getElementById('popUnitWeak').textContent = uText.weak;
  }

  function renderSynergyBadges() {
    const bar = document.getElementById('synergyBar');
    const myTeam = getMyTeam();
    const mySyn = state.activeSynergies[myTeam] || {};
    const activeKeys = Object.keys(mySyn).filter((k) => mySyn[k]);

    if (bar) {
      if (activeKeys.length === 0) {
        bar.innerHTML = '';
        bar.classList.add('hidden');
      } else {
        bar.classList.remove('hidden');
        bar.innerHTML = activeKeys
          .map((k) => {
            const info = SYNERGY_INFO[k];
            const sText = tSynergy(k);
            return `<span class="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-md border border-black/25 ${info.color}">✨ ${sText.name}</span>`;
          })
          .join('');
      }
    }

    const sideList = document.getElementById('sideSynergyList');
    if (sideList) {
      sideList.innerHTML = Object.entries(SYNERGY_INFO)
        .map(([key]) => {
          const active = Boolean(mySyn[key]);
          const sText = tSynergy(key);
          return `
            <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border ${
              active
                ? 'bg-amber-300/45 border-amber-700 text-[#2c1a0e]'
                : 'bg-[#ead8b1] border-[#c4a56e] text-[#6e492b]'
            }">
              <div class="min-w-0">
                <div class="font-game text-xs leading-tight ${active ? 'text-[#3b1f0b]' : 'text-[#4a2c16]'}">${
                  active ? '✨ ' : ''
                }${sText.name}</div>
                <div class="text-[10px] truncate">${sText.desc}</div>
              </div>
              <span class="text-[10px] font-bold shrink-0 ${active ? 'text-emerald-800' : 'text-[#9c7b52]'}">${
                active ? t('synergy_active') : '—'
              }</span>
            </div>
          `;
        })
        .join('');
    }
  }

  function collectActiveBattleBonuses() {
    const perks = [];
    const kingdom = [];
    if (state.gameMode !== 'defense' || !state.defense) return { perks, kingdom };

    const applied = state.defense.appliedPerks || {};
    const perkById = Object.fromEntries(DEFENSE_PERKS.map((p) => [p.id, p]));
    const persistentIds = ['troop_dmg', 'troop_hp', 'tower_power', 'repair'];

    for (const id of persistentIds) {
      const count = applied[id] || 0;
      if (count <= 0) continue;
      const def = perkById[id];
      const pText = tPerk(id);
      let shortLabel = pText.name;
      let detail = pText.desc;
      if (id === 'troop_dmg') {
        const pct = Math.round(((state.defense.troopDmgMult || 1) - 1) * 100);
        shortLabel = `+${pct}% DMG`;
        detail = t('bonus_troop_dmg', { pct });
      } else if (id === 'troop_hp') {
        const pct = Math.round(((state.defense.troopHpMult || 1) - 1) * 100);
        shortLabel = `+${pct}% HP`;
        detail = t('bonus_troop_hp', { pct });
      } else if (id === 'tower_power') {
        const towerWord = getLang() === 'en' ? 'Tower' : 'Torre';
        shortLabel = count > 1 ? `${towerWord} ×${count}` : `${towerWord} +50%`;
        detail = t('bonus_tower_stats', { dmg: state.defense.towerDmg, rate: state.defense.towerRate });
      } else if (id === 'repair') {
        const hp = count * 35;
        shortLabel = `+${hp} HP`;
        detail = t('bonus_tower_maxhp', { hp });
      }
      perks.push({
        id,
        count,
        iconSrc: def?.iconSrc || './assets/ui/icons/spellbook.png',
        name: pText.name,
        shortLabel,
        detail
      });
    }

    if (!state.defense.isEndless) {
      const kb = getKingdomBonuses();
      if (kb.towerHpBonus > 0) {
        kingdom.push({
          iconSrc: './assets/ui/icons/guard_shield.png',
          detail: t('bonus_kb_tower_hp', { hp: kb.towerHpBonus })
        });
      }
      if (kb.towerDmgMult > 1) {
        kingdom.push({
          iconSrc: './assets/ui/icons/raining_arrows.png',
          detail: t('bonus_kb_tower_dmg', { pct: Math.round((kb.towerDmgMult - 1) * 100) })
        });
      }
      if (kb.meleeHpMult > 1) {
        kingdom.push({
          iconSrc: './assets/ui/icons/plate_armor.png',
          detail: t('bonus_kb_melee', { pct: Math.round((kb.meleeHpMult - 1) * 100) })
        });
      }
      if (kb.archerDmgMult > 1) {
        kingdom.push({
          iconSrc: './assets/ui/icons/raining_arrows.png',
          detail: t('bonus_kb_archer', { pct: Math.round((kb.archerDmgMult - 1) * 100) })
        });
      }
      if (kb.magicHealMult > 1) {
        kingdom.push({
          iconSrc: './assets/ui/icons/healing.png',
          detail: t('bonus_kb_magic', { pct: Math.round((kb.magicHealMult - 1) * 100) })
        });
      }
      const upgradedUnits = Object.values(kb.unitMults || {}).filter((m) => m.hp > 1 || m.dmg > 1).length;
      if (upgradedUnits > 0) {
        kingdom.push({
          iconSrc: './assets/ui/icons/enchanted_sword.png',
          detail: t('bonus_kb_units', { n: upgradedUnits })
        });
      }
    }

    return { perks, kingdom };
  }

  function buildBonusesDetailHtml(perks, kingdom) {
    const blocks = [];
    if (perks.length > 0) {
      blocks.push(`
        <div>
          <div class="text-[9.5px] font-bold uppercase tracking-wider text-[#7a4b2a] mb-1">${t('bonuses_perks_group')}</div>
          <div class="flex flex-col gap-1">
            ${perks
              .map(
                (p) => `
              <div class="flex items-center gap-2 px-2 py-1 rounded-xl bg-amber-300/35 border border-amber-700/60 text-[#2c1a0e]">
                <img src="${p.iconSrc}" alt="" class="ui-icon w-4 h-4 shrink-0">
                <div class="min-w-0 flex-1">
                  <div class="font-game text-[11px] leading-tight flex items-center gap-1">
                    <span class="truncate">${p.name}</span>
                    ${p.count > 1 ? `<span class="px-1 py-0.2 rounded bg-[#3a200f] text-amber-200 text-[9px] leading-none">×${p.count}</span>` : ''}
                  </div>
                  <div class="text-[10px] text-[#5c391d] leading-snug">${p.detail}</div>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>`);
    }
    if (kingdom.length > 0) {
      blocks.push(`
        <div>
          <div class="text-[9.5px] font-bold uppercase tracking-wider text-[#7a4b2a] mb-1">${t('bonuses_kingdom_group')}</div>
          <div class="flex flex-col gap-1">
            ${kingdom
              .map(
                (k) => `
              <div class="flex items-center gap-2 px-2 py-1 rounded-xl bg-[#ead8b1] border border-[#c4a56e] text-[#2c1a0e]">
                <img src="${k.iconSrc}" alt="" class="ui-icon w-4 h-4 shrink-0">
                <span class="text-[10.5px] font-semibold leading-snug">${k.detail}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>`);
    }
    return blocks.join('');
  }

  function renderBattleBonuses(hideOverlay = false) {
    const bar = document.getElementById('bonusesBar');
    const popover = document.getElementById('bonusesPopover');
    const popoverList = document.getElementById('bonusesPopoverList');
    const sideSection = document.getElementById('sideBonusesSection');
    const sideList = document.getElementById('sideBonusesList');

    const { perks, kingdom } = collectActiveBattleBonuses();
    const total = perks.length + kingdom.length;

    if (bar) {
      if (hideOverlay || total === 0) {
        bar.innerHTML = '';
        bar.classList.add('hidden');
        if (popover) popover.classList.add('hidden');
      } else {
        bar.classList.remove('hidden');
        const pills = perks.map(
          (p) => `
            <button type="button" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2c1a0e]/88 hover:bg-[#3d2312] text-amber-100 text-[10px] font-bold border border-[#d4a353]/80 shadow-md transition-transform active:scale-95" title="${p.name}: ${p.detail}">
              <img src="${p.iconSrc}" alt="" class="ui-icon w-3.5 h-3.5 shrink-0">
              <span>${p.shortLabel}</span>
              ${p.count > 1 ? `<span class="text-[9px] text-amber-300 font-game">×${p.count}</span>` : ''}
            </button>`
        );
        if (kingdom.length > 0) {
          pills.push(`
            <button type="button" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#3b2509]/88 hover:bg-[#52330c] text-amber-200 text-[10px] font-bold border border-amber-400/80 shadow-md transition-transform active:scale-95" title="${t('bonuses_kingdom_group')}">
              <img src="./assets/ui/icons/crown_medal.png" alt="" class="ui-icon w-3.5 h-3.5 shrink-0">
              <span>${t('bonuses_kingdom_pill')} (${kingdom.length})</span>
            </button>`);
        }
        bar.innerHTML = pills.join('');
      }
    }

    const detailHtml = total > 0 ? buildBonusesDetailHtml(perks, kingdom) : '';
    if (popoverList) popoverList.innerHTML = detailHtml;
    if (sideSection && sideList) {
      sideSection.classList.toggle('hidden', total === 0);
      sideList.innerHTML = detailHtml;
    }
  }

  const bonusesBarEl = document.getElementById('bonusesBar');
  const bonusesPopoverEl = document.getElementById('bonusesPopover');
  const closeBonusesPopoverBtn = document.getElementById('closeBonusesPopoverBtn');
  if (bonusesBarEl && bonusesPopoverEl) {
    bonusesBarEl.addEventListener('click', (e) => {
      e.stopPropagation();
      Sound.play('click');
      bonusesPopoverEl.classList.toggle('hidden');
    });
  }
  if (closeBonusesPopoverBtn && bonusesPopoverEl) {
    closeBonusesPopoverBtn.addEventListener('click', () => {
      Sound.play('click');
      bonusesPopoverEl.classList.add('hidden');
    });
  }
  if (typeof document !== 'undefined' && bonusesPopoverEl) {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !bonusesPopoverEl.classList.contains('hidden')) {
        bonusesPopoverEl.classList.add('hidden');
      }
    });
  }

  function updateUnitButtonStyles() {
    const selDef = UNIT_TYPES[state.selectedUnitType];
    const synergyPeers = selDef ? selDef.synergiesWith : [];
    const gold = getMyGold();
    const selClass = getMyTeam() === 'red' ? 'unit-selected-red' : 'unit-selected';

    UNIT_ORDER.forEach((typeId) => {
      const btn = document.getElementById(`btn-unit-${typeId}`);
      if (!btn) return;
      btn.classList.remove('unit-selected', 'unit-selected-red', 'unit-synergy-hint');

      if (typeId === state.selectedUnitType) {
        btn.classList.add(selClass);
      } else if (synergyPeers.includes(typeId)) {
        btn.classList.add('unit-synergy-hint');
      }

      const canAfford = gold >= UNIT_TYPES[typeId].cost;
      btn.disabled = !canAfford || state.phase === 'ended';
    });
  }

  function updateHUD() {
    const myTeam = getMyTeam();
    const isGuest = getNetRole() === 'guest';
    const myGold = getMyGold();

    document.getElementById('myGoldDisplay').textContent = Math.floor(myGold);
    document.getElementById('myTeamDot').className = myTeam === 'red' ? 'team-pip-red' : 'team-pip-blue';

    const myCount = state.units.filter((u) => u.team === myTeam && u.hp > 0).length;
    const capEl = document.getElementById('myCapDisplay');
    capEl.textContent = `${myCount}/${getMaxUnitsPerTeam(state)}`;
    capEl.className = `font-game text-xs leading-none ${myTeam === 'red' ? 'text-rose-300' : 'text-sky-300'}`;

    const blueHp = Math.ceil(state.banners.blue.hp);
    const redHp = Math.ceil(state.banners.red.hp);
    const isDefense = state.gameMode === 'defense';
    const isEndless = isDefense && Boolean(state.defense?.isEndless);

    document.getElementById('skirmishHudCenter').classList.toggle('hidden', isDefense);
    document.getElementById('defenseHudCenter').classList.toggle('hidden', !isDefense);

    if (isDefense) {
      document.getElementById('defenseWaveNum').textContent = isEndless
        ? `${state.defense.wave}/∞`
        : `${state.defense.wave}/${state.defense.maxWaves}`;
      document.getElementById('towerHpText').textContent = blueHp;
      document.getElementById('towerHpBar').style.width = `${Math.max(0, (state.banners.blue.hp / state.banners.blue.maxHp) * 100)}%`;
    } else {
      document.getElementById('blueBannerHp').textContent = blueHp;
      document.getElementById('redBannerHp').textContent = redHp;
      document.getElementById('blueBannerBar').style.width = `${Math.max(0, (state.banners.blue.hp / state.banners.blue.maxHp) * 100)}%`;
      document.getElementById('redBannerBar').style.width = `${Math.max(0, (state.banners.red.hp / state.banners.red.maxHp) * 100)}%`;
    }

    const fightBtn = document.getElementById('fightBtn');
    const phaseBadge = document.getElementById('phaseBadge');
    const mapLegend = document.getElementById('mapLegend');
    const speedBtn = document.getElementById('speedBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const resetBtn = document.getElementById('resetBtn');
    const mpStatusBanner = document.getElementById('mpStatusBanner');

    speedBtn.disabled = isGuest;
    pauseBtn.disabled = isGuest;
    resetBtn.disabled = isGuest;

    const drawerCampaignBtn = document.getElementById('drawerCampaignBtn');
    if (drawerCampaignBtn) drawerCampaignBtn.classList.toggle('hidden', !isDefense || isEndless);

    const inHomeOverlay = !document.getElementById('homeOverlay').classList.contains('hidden');
    const inCampOverlay = !document.getElementById('campaignOverlay').classList.contains('hidden');
    const mapModalOpen = !document.getElementById('skirmishMapModal')?.classList.contains('hidden');

    if (state.phase === 'prep') {
      fightBtn.classList.toggle('hidden', inHomeOverlay || inCampOverlay || mapModalOpen);
      phaseBadge.classList.add('hidden');
      const showLegend = (isDefense || Boolean(state.multiplayer)) && !inHomeOverlay && !inCampOverlay && !mapModalOpen;
      mapLegend.classList.toggle('hidden', !showLegend);

      const compact = window.innerWidth < 380;
      if (isEndless) {
        const eDef = getEndlessWaveDef(state.defense.wave, getLang());
        fightBtn.innerHTML = `<img src="./assets/ui/icons/icon_shield.png" alt="" class="ui-icon w-4 h-4"><span>${compact ? t('wave_btn_compact', { n: state.defense.wave }) : t('wave_btn', { n: state.defense.wave })}</span>`;
        mapLegend.innerHTML = `<img src="${MAPS[state.currentMap].icon}" alt="" class="ui-icon w-4 h-4 shrink-0"><span class="truncate">${t('map_legend_endless', { w: state.defense.wave, title: eDef.title })}</span>`;
        mpStatusBanner.classList.add('hidden');
      } else if (isDefense) {
        const stage = getStageDef(state.defense.stageId);
        const waveIdx = Math.min(state.defense.wave - 1, stage.waves.length - 1);
        fightBtn.innerHTML = `<img src="./assets/ui/icons/icon_shield.png" alt="" class="ui-icon w-4 h-4"><span>${compact ? t('wave_btn_compact', { n: state.defense.wave }) : t('wave_btn', { n: state.defense.wave })}</span>`;
        mapLegend.innerHTML = `<img src="${MAPS[state.currentMap].icon}" alt="" class="ui-icon w-4 h-4 shrink-0"><span class="truncate">${t('map_legend_defense', { id: stage.id, w: state.defense.wave, max: stage.waves.length, title: tWaveTitle(stage, waveIdx) })}</span>`;
        mpStatusBanner.classList.add('hidden');
      } else if (state.multiplayer) {
        const amIReady = state.ready[myTeam];
        const isRivalReady = state.ready[myTeam === 'blue' ? 'red' : 'blue'];
        fightBtn.innerHTML = `<img src="./assets/ui/controls/icon_play.png" alt="" class="ui-icon w-4 h-4"><span>${amIReady ? t('ready_done_btn') : t('ready_btn')}</span>`;
        mapLegend.innerHTML = renderMapLegendHtml(state.currentMap);
        mpStatusBanner.classList.remove('hidden');
        const mpStatusBannerText = document.getElementById('mpStatusBannerText');
        const statusText = isRivalReady
          ? t('mp_banner_rival_ready')
          : t('mp_banner_blind');
        if (mpStatusBannerText) mpStatusBannerText.textContent = statusText;
        else mpStatusBanner.textContent = statusText;
      } else {
        fightBtn.innerHTML = `<img src="./assets/ui/icons/icon_sword.png" alt="" class="ui-icon w-4 h-4"><span>${compact ? t('fight_btn_compact') : t('fight_btn')}</span>`;
        mpStatusBanner.classList.add('hidden');
      }
    } else {
      fightBtn.classList.add('hidden');
      phaseBadge.classList.remove('hidden');
      phaseBadge.textContent =
        state.phase === 'battle'
          ? isDefense ? t('phase_wave', { n: state.defense.wave }) : t('phase_combat')
          : t('phase_end');
      mapLegend.classList.add('hidden');
      mpStatusBanner.classList.add('hidden');
    }

    updateUnitButtonStyles();
    renderBattleBonuses(inHomeOverlay || inCampOverlay || mapModalOpen);
    Sound.setMusicMood(!inHomeOverlay && !inCampOverlay && state.phase === 'battle' ? 'battle' : 'calm');
  }

  function showVictoryBanner(winner) {
    const overlay = document.getElementById('victoryOverlay');
    const ribbon = document.getElementById('victoryRibbon');
    const title = document.getElementById('victoryTitle');
    const sub = document.getElementById('victorySubtitle');
    const icon = document.getElementById('victoryIcon');
    const starsEl = document.getElementById('victoryStars');
    const nextBtn = document.getElementById('nextStageBtn');
    const campBtn = document.getElementById('victoryCampaignBtn');
    const iWon = winner === getMyTeam();

    const setRibbon = (variant) => {
      if (!ribbon) return;
      ribbon.className = `${variant} w-[114%] -ml-[7%] min-h-[54px] flex items-center justify-center px-2 mb-2.5`;
    };
    const setVictorySprite = (src) => {
      icon.innerHTML = `<img src="${src}" alt="" class="ui-icon w-16 h-14 drop-shadow-[0_4px_4px_rgba(0,0,0,0.35)]">`;
    };

    const rewardRow = document.getElementById('victoryRewardRow');
    const warGoldText = document.getElementById('victoryWarGoldText');
    const unlockBadge = document.getElementById('victoryUnlockBadge');
    const unlockText = document.getElementById('victoryUnlockText');

    starsEl.classList.add('hidden');
    nextBtn.classList.add('hidden');
    campBtn.classList.add('hidden');
    if (rewardRow) rewardRow.classList.add('hidden');
    if (unlockBadge) unlockBadge.classList.add('hidden');
    title.className = 'font-game text-base sm:text-lg text-[#fdf6e3] leading-none tracking-wide drop-shadow-[0_2px_0_rgba(18,24,33,0.9)] whitespace-nowrap -mt-1';

    if (state.gameMode === 'defense' && state.defense?.isEndless) {
      const cleared = state.defense.wavesCleared || 0;
      const best = state.defense.bestWave || cleared;
      const kills = state.defense.runKills || 0;
      setVictorySprite(state.defense.isNewRecord ? './assets/buildings/blue_tower.png' : './assets/buildings/red_castle.png');
      setRibbon(state.defense.isNewRecord ? 'ts-ribbon-yellow' : 'ts-ribbon-red');
      title.textContent = state.defense.isNewRecord ? t('endless_new_record') : t('endless_run_over');
      sub.textContent = t('endless_run_sub', { cleared, best, kills });
      if (state.defense.isNewRecord && unlockBadge && unlockText) {
        unlockText.textContent = t('endless_best_badge', { n: best });
        unlockBadge.classList.remove('hidden');
      }
      overlay.classList.remove('hidden');
      return;
    }

    if (state.gameMode === 'defense') {
      const stage = getStageDef(state.defense.stageId);
      const stageName = tStageName(stage);
      campBtn.classList.remove('hidden');
      if (rewardRow && warGoldText && (state.defense.earnedWarGold || 0) > 0) {
        warGoldText.textContent = t('victory_war_gold', { n: state.defense.earnedWarGold });
        rewardRow.classList.remove('hidden');
        rewardRow.classList.add('flex');
      }
      if (iWon) {
        setVictorySprite('./assets/buildings/blue_tower.png');
        setRibbon('ts-ribbon-yellow');
        starsEl.textContent = formatStars(state.defense.earnedStars || 1);
        starsEl.classList.remove('hidden');
        title.textContent = t('victory_stage_cleared', { n: stage.id });
        sub.textContent = t('victory_stage_sub', { name: stageName, pct: Math.round((state.banners.blue.hp / state.banners.blue.maxHp) * 100) });
        if (state.defense.unlockedUnit && unlockBadge && unlockText) {
          unlockText.textContent = t('victory_unlock_unit', { name: tUnit(state.defense.unlockedUnit).name });
          unlockBadge.classList.remove('hidden');
        }
        if (stage.id < CAMPAIGN_STAGES.length) {
          nextBtn.innerHTML = `<img src="./assets/ui/controls/icon_play.png" alt="" class="ui-icon w-4 h-4"><span>${t('victory_next_stage_num', { n: stage.id + 1 }).replace('➡️ ', '')}</span>`;
          nextBtn.classList.remove('hidden');
        }
      } else {
        setVictorySprite('./assets/buildings/red_castle.png');
        setRibbon('ts-ribbon-red');
        title.textContent = t('victory_tower_fallen');
        sub.textContent = t('victory_tower_sub', { n: stage.id, name: stageName, w: state.defense.wave, max: state.defense.maxWaves });
      }
      overlay.classList.remove('hidden');
      return;
    }

    if (iWon) {
      setVictorySprite(winner === 'blue' ? './assets/buildings/blue_castle.png' : './assets/buildings/red_castle.png');
      setRibbon(winner === 'blue' ? 'ts-ribbon-blue' : 'ts-ribbon-red');
      title.textContent = winner === 'blue' ? t('victory_blue') : t('victory_red');
      sub.textContent = t('victory_win_sub');
    } else {
      setVictorySprite(winner === 'red' ? './assets/buildings/red_castle.png' : './assets/buildings/blue_castle.png');
      setRibbon('ts-ribbon-red');
      title.textContent = t('victory_lose');
      sub.textContent = t('victory_lose_sub');
    }
    overlay.classList.remove('hidden');
  }

  function buildUnitButtons() {
    const container = document.getElementById('unitButtons');
    container.innerHTML = '';
    const team = getMyTeam();
    const isCampaign = state.gameMode === 'defense' && !state.defense?.isEndless;
    const prog = isCampaign ? loadCampaignProgress() : null;

    UNIT_ORDER.forEach((typeId, index) => {
      const u = UNIT_TYPES[typeId];
      const ironBanned = isCampaign && state.defense.challengeMode === 'iron' && typeId === 'mago';
      const locked = (isCampaign && !isCampaignUnitUnlocked(typeId, prog)) || ironBanned;
      const reqStage = getUnitUnlockStage(typeId);
      const upgLvl = isCampaign ? Math.min(3, Math.max(0, Number(prog?.unitUpgrades?.[typeId] || 0))) : 0;

      const btn = document.createElement('button');
      btn.id = `btn-unit-${typeId}`;
      btn.addEventListener('click', () => onSelectUnit(typeId));
      btn.className =
        `unit-card shrink-0 flex flex-col items-center justify-between rounded-2xl px-1 pt-1 pb-1 min-w-[58px] flex-1 max-w-[74px] ${locked ? 'opacity-55 grayscale' : ''}`;
      const uText = tUnit(typeId);
      btn.innerHTML = `
        <span class="hidden lg:inline-block absolute top-1 left-1.5 text-[9px] font-mono text-[#7a4b2a] font-bold leading-none">${index + 1}</span>
        ${locked
          ? `<span class="absolute top-0.5 right-0.5 z-10 font-game text-[8.5px] px-1 py-0.5 rounded-md bg-[#3a200f] text-amber-200 border border-[#c88d3a] leading-none">${ironBanned ? t('mode_iron') : t('upg_locked_stage', { n: reqStage })}</span>`
          : `<span class="absolute top-0.5 right-0.5 z-10 font-game text-[9px] px-1 py-0.5 rounded-md bg-amber-500/30 text-amber-950 border border-amber-800/40 leading-none flex items-center gap-0.5">${u.cost}<img src="./assets/ui/icons/icon_coin.png" alt="" class="ui-icon w-2.5 h-2.5"></span>`
        }
        <div class="mt-3 flex items-center justify-center pointer-events-none">${getUnitSvg(typeId, team)}</div>
        <span class="font-game text-[9.5px] leading-tight mt-0.5 truncate w-full text-center text-[#2c1a0e]">${uText.name}</span>
        <span class="text-[8px] text-[#6e4526] font-medium leading-none truncate w-full text-center">${upgLvl > 0 ? `+${upgLvl * 10}%` : uText.shortDesc}</span>
      `;
      container.appendChild(btn);
    });
    updateUnitButtonStyles();
  }

  function updateMusicButton() {
    const btn = document.getElementById('musicBtn');
    if (!btn) return;
    const active = Sound.musicEnabled;
    btn.className = `${active ? 'ts-btn-blue-sm' : 'ts-btn-red-sm'} font-game text-xs py-0.5 flex items-center justify-center gap-1 leading-none`;
    btn.innerHTML = `<span class="inline-flex items-center justify-center gap-1"><img src="./assets/ui/icons/icon_music.png" alt="" class="ui-icon w-3.5 h-3.5 ${active ? '' : 'opacity-50 grayscale'}"><span>${active ? t('drawer_music') : t('state_off')}</span></span>`;
  }

  function syncSettingsUI() {
    const speedBtn = document.getElementById('speedBtn');
    if (speedBtn) {
      const fast = state.gameSpeed === 2;
      speedBtn.innerHTML = `<img src="./assets/ui/controls/icon_play.png" alt="" class="ui-icon w-3.5 h-3.5"><span>${state.gameSpeed}x</span>`;
      speedBtn.className = `${fast ? 'ts-btn-blue-sm' : 'ts-paper-btn-sm'} font-game text-xs py-0.5 flex items-center justify-center gap-1 leading-none`;
    }
    const pauseBtn = document.getElementById('pauseBtn');
    if (pauseBtn) {
      pauseBtn.textContent = state.isPaused ? t('drawer_resume') : t('drawer_pause');
      pauseBtn.className = `${state.isPaused ? 'ts-btn-red-sm' : 'ts-paper-btn-sm'} font-game text-xs py-0.5 leading-none`;
    }
    const muteBtn = document.getElementById('muteBtn');
    if (muteBtn) {
      muteBtn.textContent = Sound.muted ? t('drawer_fx_off') : t('drawer_fx_on');
      muteBtn.className = `${Sound.muted ? 'ts-btn-red-sm' : 'ts-btn-blue-sm'} font-game text-xs py-0.5 leading-none`;
    }
    updateMusicButton();

    const lang = getLang();
    const flagSvg = getLangFlagSvg(lang);
    const langCode = lang === 'en' ? 'EN' : 'ES';

    const drawerLangLabel = document.getElementById('drawerLangLabel');
    if (drawerLangLabel) {
      drawerLangLabel.innerHTML = `<span class="inline-flex items-center gap-1.5">${t('settings_lang_title')}: ${flagSvg}<span>${langCode}</span></span>`;
    }

    const homeLang = document.getElementById('homeLangToggle');
    if (homeLang) {
      homeLang.innerHTML = `${flagSvg}<span>${langCode}</span>`;
    }
    const homeMute = document.getElementById('homeMuteToggle');
    if (homeMute) {
      const on = !Sound.muted;
      homeMute.textContent = on ? t('state_on_m') : t('state_muted');
      homeMute.className = `${on ? 'ts-btn-blue-sm' : 'ts-btn-red-sm'} font-game text-[11px] px-1 py-0 w-[108px] text-center shrink-0 leading-none whitespace-nowrap`;
    }
    const homeMusic = document.getElementById('homeMusicToggle');
    if (homeMusic) {
      const on = Sound.musicEnabled;
      homeMusic.textContent = on ? t('state_on_f') : t('state_off');
      homeMusic.className = `${on ? 'ts-btn-blue-sm' : 'ts-btn-red-sm'} font-game text-[11px] px-1 py-0 w-[108px] text-center shrink-0 leading-none whitespace-nowrap`;
    }
    const homeSpeed = document.getElementById('homeSpeedToggle');
    if (homeSpeed) {
      const fast = state.gameSpeed === 2;
      homeSpeed.textContent = fast ? t('speed_fast') : t('speed_normal');
      homeSpeed.className = `${fast ? 'ts-btn-blue-sm' : 'ts-paper-btn-sm'} font-game text-[11px] px-1 py-0 w-[108px] text-center shrink-0 leading-none whitespace-nowrap`;
    }
    const starsEl = document.getElementById('homeSettingsStars');
    if (starsEl) {
      starsEl.textContent = `${getTotalCampaignStars()}/${getMaxCampaignStars()} ★`;
    }
  }

  return {
    showToast,
    renderMapLegendHtml,
    syncMapSelectors,
    syncDifficultyButtons,
    openMapPicker,
    closeMapPicker,
    updateUnitInspector,
    renderSynergyBadges,
    renderBattleBonuses,
    updateUnitButtonStyles,
    updateHUD,
    showVictoryBanner,
    buildUnitButtons,
    updateMusicButton,
    syncSettingsUI
  };
}
