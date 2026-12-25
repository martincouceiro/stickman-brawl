// =========================================================================
// CAMPAIGN UPGRADES, KINGDOM BUILDINGS & WAVE PERK MODALS
// =========================================================================
import { UNIT_ORDER } from '../core/config.js';
import { Sound } from '../systems/sound.js';
import { getUnitSvg } from '../render/icons.js';
import {
  CAMPAIGN_BUILDINGS,
  CAMPAIGN_TALENTS,
  CAMPAIGN_UNIT_UPGRADE_COSTS,
  loadCampaignProgress,
  getAvailableStars,
  upgradeCampaignBuilding,
  isCampaignUnitUnlocked,
  getUnitUnlockStage,
  upgradeCampaignUnit,
  upgradeCampaignTalent
} from '../core/defense.js';
import { triggerCampaignLevelUpFx } from '../scenes/campaignMap.js';
import { evaluateAchievements } from '../core/achievements.js';
import { t, tUnit, tPerk, tBuilding } from '../systems/i18n.js';

export function createUpgradesController(deps) {
  const { state, showToast, updateHUD, renderCampaignMap } = deps;

  let activeBuildingModalId = null;
  let activeUpgradesTab = 'troops';

  function openBuildingModal(buildingId) {
    const def = CAMPAIGN_BUILDINGS.find((b) => b.id === buildingId);
    if (!def) return;
    const bText = tBuilding(def.id);
    const prog = loadCampaignProgress();
    const lvl = Math.min(3, Math.max(0, Number(prog.buildings[def.id] || 0)));
    const avail = getAvailableStars();
    activeBuildingModalId = def.id;

    document.getElementById('bldModalImg').src = def.sprites[Math.max(0, lvl - 1)];
    document.getElementById('bldModalName').textContent = bText.name;
    document.getElementById('bldModalDesc').textContent = bText.desc;
    document.getElementById('bldModalLevel').textContent =
      lvl === 0 ? t('bld_free_plot') : lvl >= 3 ? t('bld_max_level') : t('bld_level', { n: lvl });
    document.getElementById('bldModalCurrent').textContent =
      lvl === 0 ? t('bld_no_bonus') : bText.bonusLabels[lvl - 1];

    const nextEl = document.getElementById('bldModalNext');
    const btn = document.getElementById('bldUpgradeBtn');

    if (lvl >= 3) {
      nextEl.textContent = t('bld_at_max');
      btn.innerHTML = `<img src="./assets/ui/icons/crown_medal.png" alt="" class="ui-icon w-4 h-4 shrink-0"><span>${t('bld_btn_max')}</span>`;
      btn.disabled = true;
    } else {
      const cost = def.costs[lvl];
      nextEl.textContent = bText.bonusLabels[lvl];
      const label = avail < cost
        ? t('bld_btn_need_stars', { avail, cost })
        : (lvl === 0 ? t('bld_btn_build', { cost }) : t('bld_btn_upgrade', { lvl: lvl + 1, cost }));
      btn.innerHTML = `<img src="./assets/ui/icons/icon_hammer.png" alt="" class="ui-icon w-4 h-4 shrink-0"><span>${label}</span>`;
      btn.disabled = avail < cost;
    }

    document.getElementById('buildingModal').classList.remove('hidden');
  }

  function closeBuildingModal() {
    activeBuildingModalId = null;
    document.getElementById('buildingModal').classList.add('hidden');
  }

  function openCampaignUpgradesModal(tab = activeUpgradesTab) {
    activeUpgradesTab = tab === 'talents' ? 'talents' : 'troops';
    renderCampaignUpgradesModal();
    document.getElementById('campaignUpgradesModal').classList.remove('hidden');
  }

  function closeCampaignUpgradesModal() {
    document.getElementById('campaignUpgradesModal').classList.add('hidden');
  }

  function renderCampaignUpgradesModal() {
    const prog = loadCampaignProgress();
    const gold = prog.warGold || 0;
    const goldEl = document.getElementById('upgModalWarGold');
    if (goldEl) goldEl.textContent = String(gold);

    const tabTroops = document.getElementById('upgTabTroops');
    const tabTalents = document.getElementById('upgTabTalents');
    if (tabTroops && tabTalents) {
      tabTroops.className = `${activeUpgradesTab === 'troops' ? 'ts-btn-blue-sm' : 'ts-paper-btn-sm'} font-game text-xs py-0.5 leading-none`;
      tabTalents.className = `${activeUpgradesTab === 'talents' ? 'ts-btn-blue-sm' : 'ts-paper-btn-sm'} font-game text-xs py-0.5 leading-none`;
    }

    const list = document.getElementById('campaignUpgradesList');
    if (!list) return;
    list.innerHTML = '';

    if (activeUpgradesTab === 'troops') {
      UNIT_ORDER.forEach((typeId) => {
        const unlocked = isCampaignUnitUnlocked(typeId, prog);
        const reqStage = getUnitUnlockStage(typeId);
        const lvl = Math.min(3, Math.max(0, Number(prog.unitUpgrades?.[typeId] || 0)));
        const maxed = lvl >= 3;
        const cost = maxed ? 0 : CAMPAIGN_UNIT_UPGRADE_COSTS[lvl];
        const canBuy = unlocked && !maxed && gold >= cost;
        const uText = tUnit(typeId);
        const bonusKey = typeId === 'curandero' ? 'upg_healer_bonus' : 'upg_troop_bonus';

        const row = document.createElement('div');
        row.className = `flex items-center justify-between gap-2 bg-[#efe2be] border-2 border-[#231d19] rounded-2xl px-2.5 py-2 text-[#2c1a0e] shadow-inner ${unlocked ? '' : 'opacity-65'}`;

        const subText = !unlocked
          ? t('upg_locked_toast', { n: reqStage })
          : maxed
            ? t(bonusKey, { pct: lvl * 10 })
            : `${lvl > 0 ? t(bonusKey, { pct: lvl * 10 }) + ' · ' : ''}${t('upg_troop_next', { pct: (lvl + 1) * 10 })}`;

        row.innerHTML = `
          <div class="flex items-center gap-2 min-w-0">
            <div class="w-11 h-11 rounded-xl bg-[#e3cba0] border-2 border-[#5e361c] flex items-center justify-center shrink-0 overflow-hidden ${unlocked ? '' : 'grayscale'}">
              ${getUnitSvg(typeId, 'blue')}
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-game text-xs font-bold text-[#2b170b] truncate">${uText.name}</span>
                <span class="font-game text-[9px] px-1.5 py-0.5 rounded-md ${maxed ? 'bg-[#d9a648] text-[#2b170b]' : 'bg-[#3a200f] text-amber-200'} shrink-0">
                  ${!unlocked ? t('upg_locked_stage', { n: reqStage }) : (maxed ? t('upg_max_badge') : t('upg_lvl_badge', { lvl }))}
                </span>
              </div>
              <div class="text-[10px] text-[#5c391d] leading-tight mt-0.5 truncate">${subText}</div>
            </div>
          </div>
          <button data-upg-unit="${typeId}" class="${maxed ? 'ts-paper-btn-sm' : (canBuy ? 'ts-btn-blue-sm' : 'ts-paper-btn-sm')} font-game text-[11px] px-2 py-0 shrink-0 leading-none inline-flex items-center gap-1 whitespace-nowrap" ${(!unlocked || maxed || !canBuy) ? 'disabled' : ''}>
            ${!unlocked ? t('upg_locked_stage', { n: reqStage }) : (maxed ? t('upg_max_badge') : `<img src="./assets/ui/icons/icon_coin.png" alt="" class="ui-icon w-3 h-3"><span>${cost}</span>`)}
          </button>
        `;

        const btn = row.querySelector('[data-upg-unit]');
        if (btn && unlocked && !maxed) {
          btn.addEventListener('click', () => {
            Sound.init();
            const res = upgradeCampaignUnit(typeId);
            if (res.ok) {
              Sound.play('win');
              showToast(t('upg_upgraded_toast', { name: uText.name, lvl: res.newLevel }));
              evaluateAchievements();
              renderCampaignUpgradesModal();
              renderCampaignMap();
            } else {
              Sound.play('invalid');
              showToast(t('upg_need_gold', { cost }));
            }
          });
        }
        list.appendChild(row);
      });
    } else {
      CAMPAIGN_TALENTS.forEach((tal) => {
        const lvl = Math.min(3, Math.max(0, Number(prog.talents?.[tal.id] || 0)));
        const maxed = lvl >= 3;
        const cost = maxed ? 0 : tal.costs[lvl];
        const canBuy = !maxed && gold >= cost;
        const tName = t(`upg_talent_${tal.id}_name`);
        const tDesc = t(`upg_talent_${tal.id}_desc`);

        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 bg-[#efe2be] border-2 border-[#231d19] rounded-2xl px-2.5 py-2 text-[#2c1a0e] shadow-inner';
        row.innerHTML = `
          <div class="flex items-center gap-2 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-[#3a200f] border-2 border-[#c88d3a] flex items-center justify-center shrink-0">
              <img src="${tal.icon}" alt="" class="ui-icon w-6 h-6">
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-game text-xs font-bold text-[#2b170b] truncate">${tName}</span>
                <span class="font-game text-[9px] px-1.5 py-0.5 rounded-md ${maxed ? 'bg-[#d9a648] text-[#2b170b]' : 'bg-[#3a200f] text-amber-200'} shrink-0">
                  ${maxed ? t('upg_max_badge') : t('upg_lvl_badge', { lvl })}
                </span>
              </div>
              <div class="text-[10px] text-[#5c391d] leading-tight mt-0.5">${tDesc}</div>
            </div>
          </div>
          <button data-upg-talent="${tal.id}" class="${maxed ? 'ts-paper-btn-sm' : (canBuy ? 'ts-btn-blue-sm' : 'ts-paper-btn-sm')} font-game text-[11px] px-2 py-0 shrink-0 leading-none inline-flex items-center gap-1 whitespace-nowrap" ${(maxed || !canBuy) ? 'disabled' : ''}>
            ${maxed ? t('upg_max_badge') : `<img src="./assets/ui/icons/icon_coin.png" alt="" class="ui-icon w-3 h-3"><span>${cost}</span>`}
          </button>
        `;

        const btn = row.querySelector('[data-upg-talent]');
        if (btn && !maxed) {
          btn.addEventListener('click', () => {
            Sound.init();
            const res = upgradeCampaignTalent(tal.id);
            if (res.ok) {
              Sound.play('win');
              showToast(t('upg_upgraded_toast', { name: tName, lvl: res.newLevel }));
              evaluateAchievements();
              renderCampaignUpgradesModal();
              renderCampaignMap();
            } else {
              Sound.play('invalid');
              showToast(t('upg_need_gold', { cost }));
            }
          });
        }
        list.appendChild(row);
      });
    }
  }

  function showPerkModal(clearedWave, rewardGold) {
    const modal = document.getElementById('perkModal');
    document.getElementById('perkModalTitle').textContent = t('perk_title', { n: clearedWave });
    document.getElementById('perkModalSub').textContent = t('perk_sub', { gold: rewardGold });

    const list = document.getElementById('perkChoicesList');
    list.innerHTML = '';
    state.defense.perkChoices.forEach((perk) => {
      const pText = tPerk(perk.id);
      const btn = document.createElement('button');
      btn.className =
        'ts-paper-btn w-full flex items-center gap-2.5 px-2 py-1 text-left text-[#2c1a0e]';
      btn.innerHTML = `
        <div class="w-10 h-10 rounded-xl bg-gradient-to-b from-[#e8bd5d] to-[#b57b24] border-2 border-[#231d19] shadow-[inset_0_1.5px_0_rgba(255,248,210,0.55),0_2px_0_rgba(35,29,25,0.4)] flex items-center justify-center shrink-0">
          <img src="${perk.iconSrc || './assets/ui/icons/spellbook.png'}" alt="" class="ui-icon w-7 h-7 drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.35)]">
        </div>
        <div class="min-w-0">
          <div class="font-game text-xs sm:text-sm text-[#2c1a0e] leading-tight">${pText.name}</div>
          <div class="text-[10.5px] text-[#5c391d] leading-snug mt-0.5">${pText.desc}</div>
        </div>
      `;
      btn.addEventListener('click', () => {
        Sound.play('spawn');
        perk.apply(state);
        if (!state.defense.appliedPerks) state.defense.appliedPerks = {};
        state.defense.appliedPerks[perk.id] = (state.defense.appliedPerks[perk.id] || 0) + 1;
        state.defense.awaitingPerk = false;
        state.defense.perkChoices = [];
        modal.classList.add('hidden');
        updateHUD();
        showToast(t('perk_applied', { icon: perk.icon, name: pText.name }));
      });
      list.appendChild(btn);
    });

    modal.classList.remove('hidden');
  }

  function bindEvents() {
    document.getElementById('closeBuildingModalBtn').addEventListener('click', closeBuildingModal);
    document.getElementById('buildingModal').addEventListener('click', (e) => {
      if (e.target.id === 'buildingModal') closeBuildingModal();
    });
    document.getElementById('campaignUpgradesBtn').addEventListener('click', () => {
      Sound.init();
      openCampaignUpgradesModal();
    });
    document.getElementById('closeUpgradesModalBtn').addEventListener('click', closeCampaignUpgradesModal);
    document.getElementById('campaignUpgradesModal').addEventListener('click', (e) => {
      if (e.target.id === 'campaignUpgradesModal') closeCampaignUpgradesModal();
    });
    document.getElementById('upgTabTroops').addEventListener('click', () => {
      Sound.init();
      openCampaignUpgradesModal('troops');
    });
    document.getElementById('upgTabTalents').addEventListener('click', () => {
      Sound.init();
      openCampaignUpgradesModal('talents');
    });
    document.getElementById('bldUpgradeBtn').addEventListener('click', () => {
      if (!activeBuildingModalId) return;
      Sound.init();
      const res = upgradeCampaignBuilding(activeBuildingModalId);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      Sound.play('win');
      closeBuildingModal();
      evaluateAchievements();
      triggerCampaignLevelUpFx(res.def.x, res.def.y, res.newLevel);
      renderCampaignMap();
    });
  }

  return {
    openBuildingModal,
    closeBuildingModal,
    openCampaignUpgradesModal,
    closeCampaignUpgradesModal,
    renderCampaignUpgradesModal,
    showPerkModal,
    bindEvents
  };
}
