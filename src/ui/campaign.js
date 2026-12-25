// =========================================================================
// CAMPAIGN MAP OVERLAY, ACT TABS, STAGE SELECTION & STAGE LAUNCH
// =========================================================================
import { MAPS } from '../core/config.js';
import { Sound } from '../systems/sound.js';
import { resetMatchState } from '../core/state.js';
import {
  CAMPAIGN_ACTS,
  CAMPAIGN_STAGES,
  CAMPAIGN_BUILDINGS,
  getStageDef,
  getStagesByAct,
  loadCampaignProgress,
  getMaxCampaignStars,
  getTotalCampaignStars,
  getAvailableStars,
  isStageUnlocked,
  isActUnlocked,
  isChallengeUnlocked,
  isBuildingPlotUnlocked,
  isCampaignUnitUnlocked,
  hasAffordableCampaignUpgrade,
  getKingdomBonuses,
  unlockAllCampaignProgress
} from '../core/defense.js';
import { renderCampaignBackdrop, handleCampaignMapClick } from '../scenes/campaignMap.js';
import { getLang, t, tMap, tBuilding, tStageName } from '../systems/i18n.js';

function getCampaignStageNodeHtml(st, unlocked, stars) {
  if (st.isBossStage && !st.isSideStage) {
    const bossSrc = (st.id === 22 || stars <= 0) ? './assets/buildings/black_castle.png' : './assets/buildings/blue_castle.png';
    return `<img src="${bossSrc}" alt="Nivel ${st.id}" class="drop-shadow-[0_4px_4px_rgba(0,0,0,0.45)] ${unlocked ? '' : 'grayscale brightness-75 opacity-75'}" style="width:60px;height:auto;image-rendering:pixelated;">`;
  }
  if (st.isSideStage) {
    return `<img src="./assets/buildings/red_tower.png" alt="Nivel ${st.id}" class="drop-shadow-[0_4px_4px_rgba(0,0,0,0.45)] ${unlocked ? '' : 'grayscale brightness-75 opacity-75'}" style="width:28px;height:auto;image-rendering:pixelated;">`;
  }
  const enemyTower = st.act === 4 ? './assets/buildings/black_tower.png' : './assets/buildings/red_tower.png';
  const towerSrc = stars > 0 ? './assets/buildings/blue_tower.png' : enemyTower;
  return `<img src="${towerSrc}" alt="Nivel ${st.id}" class="drop-shadow-[0_4px_4px_rgba(0,0,0,0.45)] ${unlocked ? '' : 'grayscale brightness-75 opacity-75'}" style="width:28px;height:auto;image-rendering:pixelated;">`;
}

export function createCampaignController(deps) {
  const {
    state,
    showToast,
    formatStars,
    syncMapSelectors,
    buildUnitButtons,
    updateUnitInspector,
    syncSettingsUI,
    closeMenuDrawer,
    clearUnitSelectionAndDrag,
    leaveMultiplayerToSolo,
    hideHomeOverlay,
    showHomeOverlay,
    resetGame,
    openBuildingModal,
    closeBuildingModal,
    transitionScreen
  } = deps;
  const runScreen = typeof transitionScreen === 'function' ? transitionScreen : (fn) => fn();

  let campaignProgCache = loadCampaignProgress();
  let activeCampaignActId = 1;
  let selectedCampaignStageId = 1;
  let selectedChallengeMode = 'normal';

  function updateHomeStarsBadge() {
    const totalStars = getTotalCampaignStars();
    const badge = document.getElementById('homeBestWaveBadge');
    if (totalStars > 0) {
      badge.textContent = `★ ${totalStars}/${getMaxCampaignStars()}`;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function renderCampaignMap() {
    const prog = loadCampaignProgress();
    campaignProgCache = prog;
    const totalStars = getTotalCampaignStars();
    const availStars = getAvailableStars();
    document.getElementById('campaignTotalStars').textContent = `${totalStars}/${getMaxCampaignStars()} ★`;
    document.getElementById('campaignAvailStars').textContent = `${availStars} ★`;
    const warGoldEl = document.getElementById('campaignWarGoldDisplay');
    if (warGoldEl) warGoldEl.textContent = String(prog.warGold || 0);
    const upgDot = document.getElementById('campaignUpgradesDot');
    if (upgDot) upgDot.classList.toggle('hidden', !hasAffordableCampaignUpgrade(prog));

    // Render tabs for the 4 Acts
    const tabsEl = document.getElementById('campaignActTabs');
    if (tabsEl) {
      tabsEl.innerHTML = '';
      CAMPAIGN_ACTS.forEach((act) => {
        const unlocked = isActUnlocked(act.id, prog);
        const isActive = act.id === activeCampaignActId;
        const btn = document.createElement('button');
        btn.className = `${isActive ? 'ts-btn-blue-sm' : 'ts-paper-btn-sm'} font-game text-[10px] py-0 leading-none truncate ${unlocked ? '' : 'opacity-55'}`;
        btn.textContent = t(`act_short_${act.id}`);
        btn.addEventListener('click', () => {
          Sound.init();
          if (!unlocked) {
            Sound.play('invalid');
            showToast(t('act_locked_toast'));
            return;
          }
          activeCampaignActId = act.id;
          const actStages = getStagesByAct(act.id);
          const firstUnlocked = actStages.find((s) => isStageUnlocked(s, prog) && !prog.stars?.[s.id]) || actStages[0];
          if (firstUnlocked) selectedCampaignStageId = firstUnlocked.id;
          selectedChallengeMode = 'normal';
          renderCampaignMap();
        });
        tabsEl.appendChild(btn);
      });
    }

    const actStages = getStagesByAct(activeCampaignActId);
    if (!actStages.some((s) => s.id === selectedCampaignStageId) || !isStageUnlocked(selectedCampaignStageId, prog)) {
      const fallback = actStages.find((s) => isStageUnlocked(s, prog)) || actStages[0];
      if (fallback) selectedCampaignStageId = fallback.id;
    }

    // 1. Render animated Tiny Swords archipelago backdrop for the active Act
    const campaignCanvas = document.getElementById('campaignCanvas');
    const campaignFgCanvas = document.getElementById('campaignFgCanvas');
    const campaignSpeechLayer = document.getElementById('campaignSpeechLayer');
    renderCampaignBackdrop(campaignCanvas, prog, performance.now() / 1000, activeCampaignActId, campaignFgCanvas, campaignSpeechLayer);

    // 2. Render clickable stage nodes and building plots for the active Act
    const layer = document.getElementById('campaignNodesLayer');
    layer.innerHTML = '';

    // 2a. Buildable plots in this Act
    CAMPAIGN_BUILDINGS.filter((bld) => bld.act === activeCampaignActId).forEach((bld) => {
      const unlocked = isBuildingPlotUnlocked(bld, prog);
      const lvl = Math.min(3, Math.max(0, Number(prog.buildings[bld.id] || 0)));
      const nextCost = lvl < 3 ? bld.costs[lvl] : null;
      const canUpgrade = unlocked && nextCost !== null && availStars >= nextCost;

      const btn = document.createElement('button');
      btn.style.left = `${bld.x}%`;
      btn.style.top = `${bld.y}%`;
      btn.style.transform = 'translate(-50%, -50%)';
      btn.disabled = !unlocked;
      btn.className = `absolute flex flex-col items-center transition-transform z-10 ${
        unlocked ? 'cursor-pointer hover:scale-105' : 'opacity-65 cursor-not-allowed'
      }`;

      const lvlPrefix = getLang() === 'en' ? 'Lv.' : 'Nv.';
      const buildWord = getLang() === 'en' ? 'Build' : 'Construir';
      const bText = tBuilding(bld.id);

      if (!unlocked) {
        btn.innerHTML = `
          <div class="w-9 h-9 rounded-xl bg-[#2b170b]/80 border-2 border-dashed border-[#c88d3a]/60 flex items-center justify-center shadow">
            <img src="./assets/ui/icons/icon_hammer.png" alt="" class="ui-icon w-4 h-4 grayscale opacity-55">
          </div>
          <div class="mt-0.5 px-1.5 py-0.5 rounded-full bg-[#2b170b]/85 border border-[#c88d3a]/40 text-[8.5px] leading-none text-amber-100/80 font-game whitespace-nowrap">
            ${lvlPrefix}${bld.unlockAfterStage}
          </div>
        `;
      } else if (lvl === 0) {
        btn.innerHTML = `
          <div class="relative w-10 h-10 rounded-xl bg-[#efe2be]/95 border-2 border-dashed border-[#5e361c] flex items-center justify-center shadow-md ${canUpgrade ? 'campaign-node-current' : ''}">
            <img src="./assets/ui/icons/icon_hammer.png" alt="${buildWord}" class="ui-icon w-6 h-6">
            ${canUpgrade ? `<span class="absolute -top-1.5 -right-1.5 font-game text-[9px] px-1.5 py-0.5 rounded-full bg-[#2f6f7e] text-[#fdf6e3] border border-[#1e1b18] leading-none">${nextCost}★</span>` : ''}
          </div>
          <div class="mt-0.5 px-1.5 py-0.5 rounded-full bg-[#3b200e]/90 border border-[#c88d3a]/70 text-[8.5px] leading-none text-amber-200 font-game whitespace-nowrap shadow">
            ${buildWord}
          </div>
        `;
      } else {
        btn.style.width = '54px';
        btn.style.height = '54px';
        btn.className = 'absolute flex flex-col items-center justify-end transition-transform z-10 cursor-pointer hover:scale-105';
        btn.title = bText.name;
        const starMark = lvl >= 3 ? '★' : `${lvlPrefix}${lvl}`;
        btn.innerHTML = `
          <div class="campaign-signpost font-game ${canUpgrade ? 'campaign-node-current' : ''}">
            ${canUpgrade
              ? `<img src="./assets/ui/icons/icon_hammer.png" alt="" class="ui-icon w-3 h-3"><span>${nextCost}★</span>`
              : `<span style="color:#b45309;">${starMark}</span><span>${bText.name.split(' ')[0].toUpperCase()}</span>`}
          </div>
        `;
      }

      if (unlocked) {
        btn.addEventListener('click', () => {
          Sound.init();
          openBuildingModal(bld.id);
        });
      }
      layer.appendChild(btn);
    });

    // 2b. The 6 stage nodes of the Act (4 main path + 2 side branches)
    actStages.forEach((st) => {
      const unlocked = isStageUnlocked(st, prog);
      const stars = Number(prog.stars?.[st.id] || 0);
      const hasHeroic = Boolean(prog.heroic?.[st.id]);
      const hasIron = Boolean(prog.iron?.[st.id]);
      const isCurrent = unlocked && stars === 0 && !st.isSideStage;
      const isSelected = st.id === selectedCampaignStageId;
      const nodeVisual = getCampaignStageNodeHtml(st, unlocked, stars);

      const btn = document.createElement('button');
      btn.style.left = `${st.x}%`;
      btn.style.top = `${st.y}%`;
      btn.style.transform = 'translate(-50%, -50%)';
      btn.disabled = !unlocked;
      btn.className = `absolute flex flex-col items-center transition-transform ${
        unlocked ? 'cursor-pointer hover:scale-105' : 'opacity-75 cursor-not-allowed'
      } ${isSelected ? 'campaign-node-selected z-20' : 'z-10'}`;

      const badgeBg = !unlocked
        ? 'bg-[#3b3733] text-[#c7bfb4] border-[#1e1b18]'
        : st.isSideStage
          ? 'bg-[#2f6f7e] text-[#fdf6e3] border-[#1e1b18]'
          : stars > 0
            ? 'bg-[#2f6f7e] text-[#fdf6e3] border-[#1e1b18]'
            : st.isBossStage
              ? 'bg-[#8f2424] text-[#fef08a] border-[#1e1b18]'
              : 'bg-[#d9a648] text-[#2c1a0e] border-[#231d19]';

      const extraMark = (hasHeroic ? 'H' : '') + (hasIron ? 'I' : '');
      btn.innerHTML = `
        <div class="relative flex items-center justify-center ${isCurrent ? 'campaign-node-current rounded-full' : ''}">
          ${nodeVisual}
          <span class="absolute -top-1 -right-2 font-game text-[10px] px-1.5 py-0.5 rounded-full border-2 leading-none shadow inline-flex items-center gap-0.5 ${badgeBg}">
            ${st.isBossStage ? '<img src="./assets/ui/icons/icon_sword.png" alt="" class="ui-icon w-2.5 h-2.5">' : ''}${st.id}
          </span>
        </div>
        <div class="mt-0.5 px-1.5 py-0.5 rounded-full bg-[#2b170b]/90 border border-[#c88d3a]/75 text-[9px] leading-none text-amber-200 font-game whitespace-nowrap shadow">
          ${unlocked
            ? (stars > 0 ? `${formatStars(stars)}${extraMark ? ` · ${extraMark}` : ''}` : (isCurrent ? t('campaign_next_badge') : (st.isSideStage ? t('campaign_side_badge', { n: st.id }) : t('campaign_level', { n: st.id }))))
            : t('campaign_level', { n: st.id })}
        </div>
      `;

      if (unlocked) {
        btn.addEventListener('click', () => {
          Sound.init();
          selectedCampaignStageId = st.id;
          if (!isChallengeUnlocked(st.id, prog)) selectedChallengeMode = 'normal';
          renderCampaignMap();
        });
      }
      layer.appendChild(btn);
    });

    // 3. Update bottom card for selected stage + Normal / Heroic / Iron modes
    const sel = getStageDef(selectedCampaignStageId);
    const selStars = Number(prog.stars?.[sel.id] || 0);
    const canChallenge = isChallengeUnlocked(sel.id, prog);
    if (!canChallenge) selectedChallengeMode = 'normal';

    const kb = getKingdomBonuses();
    const goldLabel = kb.startGoldBonus > 0
      ? `${sel.startGold + kb.startGoldBonus}🪙 (+${kb.startGoldBonus})`
      : t('campaign_gold_init', { n: sel.startGold });

    const badgeEl = document.getElementById('stageCardBadge');
    badgeEl.textContent = sel.isBossStage
      ? t('campaign_boss_level', { n: sel.id })
      : (sel.isSideStage ? t('campaign_side_badge', { n: sel.id }) : t('campaign_level', { n: sel.id }));
    badgeEl.className = `font-game text-[10px] px-1.5 py-0.5 rounded-md text-white shrink-0 ${
      sel.isBossStage ? 'bg-[#8f2424]' : (sel.isSideStage ? 'bg-[#2f6f7e]' : 'bg-[#8c5a32]')
    }`;

    const stageMapEl = document.getElementById('stageCardMap');
    stageMapEl.innerHTML = `<span class="inline-flex items-center gap-1"><img src="${MAPS[sel.map].icon}" alt="" class="ui-icon w-3.5 h-3.5 shrink-0"><span>${tMap(sel.map).name}</span></span>`;
    document.getElementById('stageCardTitle').textContent = tStageName(sel);
    document.getElementById('stageCardMeta').textContent = selectedChallengeMode === 'heroic'
      ? t('mode_heroic_meta')
      : selectedChallengeMode === 'iron'
        ? t('mode_iron_meta')
        : t('campaign_waves_meta', { waves: sel.waves.length, gold: goldLabel, stars: formatStars(selStars) });

    const modeNormalBtn = document.getElementById('stageModeNormal');
    const modeHeroicBtn = document.getElementById('stageModeHeroic');
    const modeIronBtn = document.getElementById('stageModeIron');
    if (modeNormalBtn && modeHeroicBtn && modeIronBtn) {
      modeNormalBtn.textContent = `${t('mode_normal')}${selStars > 0 ? ' ✓' : ''}`;
      modeHeroicBtn.textContent = `${t('mode_heroic')}${prog.heroic?.[sel.id] ? ' ✓' : ''}`;
      modeIronBtn.textContent = `${t('mode_iron')}${prog.iron?.[sel.id] ? ' ✓' : ''}`;
      modeHeroicBtn.disabled = !canChallenge;
      modeIronBtn.disabled = !canChallenge;
      modeNormalBtn.className = `ts-diff-pill font-game text-[10px] leading-none ${selectedChallengeMode === 'normal' ? 'ts-diff-blue' : 'ts-diff-idle'}`;
      modeHeroicBtn.className = `ts-diff-pill font-game text-[10px] leading-none ${selectedChallengeMode === 'heroic' ? 'ts-diff-gold' : 'ts-diff-idle'}`;
      modeIronBtn.className = `ts-diff-pill font-game text-[10px] leading-none ${selectedChallengeMode === 'iron' ? 'ts-diff-iron' : 'ts-diff-idle'}`;
    }
  }

  function openCampaignMap() {
    closeMenuDrawer();
    clearUnitSelectionAndDrag();
    if (state.multiplayer) {
      leaveMultiplayerToSolo();
      showToast(t('mp_toast_left'));
    }
    resetMatchState(state);
    state.isPaused = false;
    document.getElementById('pauseOverlay').classList.add('hidden');
    syncSettingsUI();
    Sound.setMusicMood('calm');
    document.getElementById('victoryOverlay').classList.add('hidden');
    document.getElementById('perkModal').classList.add('hidden');
    document.getElementById('unitInfoPopover').classList.add('hidden');
    document.getElementById('homeOverlay').classList.add('hidden');
    document.getElementById('fightBtn').classList.add('hidden');
    document.getElementById('gameCabinet').classList.add('in-menu');
    const prog = loadCampaignProgress();
    campaignProgCache = prog;
    const highestAct = [...CAMPAIGN_ACTS].reverse().find((a) => isActUnlocked(a.id, prog)) || CAMPAIGN_ACTS[0];
    activeCampaignActId = highestAct.id;
    const actStages = getStagesByAct(activeCampaignActId);
    const nextStage = actStages.find((s) => isStageUnlocked(s, prog) && !prog.stars?.[s.id] && !s.isSideStage)
      || actStages.find((s) => isStageUnlocked(s, prog))
      || actStages[0];
    selectedCampaignStageId = nextStage ? nextStage.id : 1;
    selectedChallengeMode = 'normal';
    document.getElementById('campaignOverlay').classList.remove('hidden');
    renderCampaignMap();
  }

  function startCampaignStage(stageId, challengeMode = 'normal') {
    if (state.multiplayer) leaveMultiplayerToSolo();
    const stage = getStageDef(stageId);
    const mode = (challengeMode === 'heroic' || challengeMode === 'iron') ? challengeMode : 'normal';
    state.gameMode = 'defense';
    state.defense.isEndless = false;
    state.defense.stageId = stage.id;
    state.defense.challengeMode = mode;
    state.currentMap = stage.map;
    syncMapSelectors(stage.map);
    if (!isCampaignUnitUnlocked(state.selectedUnitType) || (mode === 'iron' && state.selectedUnitType === 'mago')) {
      state.selectedUnitType = 'espadachin';
    }
    document.getElementById('campaignOverlay').classList.add('hidden');
    document.getElementById('campaignUpgradesModal').classList.add('hidden');
    hideHomeOverlay();
    resetGame();
    buildUnitButtons();
    updateUnitInspector();
    showToast(t('toast_stage_start', { id: stage.id, name: tStageName(stage) }));
  }

  function renderFrame(timeSec) {
    renderCampaignBackdrop(
      document.getElementById('campaignCanvas'),
      campaignProgCache,
      timeSec,
      activeCampaignActId,
      document.getElementById('campaignFgCanvas'),
      document.getElementById('campaignSpeechLayer')
    );
  }

  function bindEvents() {
    document.getElementById('homePlayDefenseBtn').addEventListener('click', () => {
      Sound.init();
      runScreen(() => openCampaignMap());
    });
    document.getElementById('campaignBackBtn').addEventListener('click', () => {
      Sound.init();
      runScreen(() => {
        closeBuildingModal();
        showHomeOverlay();
      });
    });
    document.getElementById('stageModeNormal').addEventListener('click', () => {
      Sound.init();
      selectedChallengeMode = 'normal';
      renderCampaignMap();
    });
    document.getElementById('stageModeHeroic').addEventListener('click', () => {
      Sound.init();
      if (!isChallengeUnlocked(selectedCampaignStageId)) return;
      selectedChallengeMode = 'heroic';
      renderCampaignMap();
    });
    document.getElementById('stageModeIron').addEventListener('click', () => {
      Sound.init();
      if (!isChallengeUnlocked(selectedCampaignStageId)) return;
      selectedChallengeMode = 'iron';
      renderCampaignMap();
    });
    document.getElementById('playSelectedStageBtn').addEventListener('click', () => {
      Sound.init();
      runScreen(() => startCampaignStage(selectedCampaignStageId, selectedChallengeMode));
    });
    document.getElementById('nextStageBtn').addEventListener('click', () => {
      Sound.init();
      const nextId = Math.min(CAMPAIGN_STAGES.length, state.defense.stageId + 1);
      startCampaignStage(nextId, 'normal');
    });
    document.getElementById('victoryCampaignBtn').addEventListener('click', () => {
      Sound.init();
      openCampaignMap();
    });
    document.getElementById('drawerCampaignBtn').addEventListener('click', () => {
      Sound.init();
      openCampaignMap();
    });

    const homeDevUnlockBtn = document.getElementById('homeDevUnlockBtn');
    if (homeDevUnlockBtn) {
      homeDevUnlockBtn.addEventListener('click', () => {
        Sound.init();
        Sound.play('victory');
        unlockAllCampaignProgress();
        updateHomeStarsBadge();
        showToast('🔓 DEV: 4 Actos, 24 niveles, edificios y mejoras desbloqueados');
      });
    }

    const campaignBoard = document.getElementById('campaignBoard');
    if (campaignBoard) {
      campaignBoard.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        if (handleCampaignMapClick(campaignBoard, activeCampaignActId, e.clientX, e.clientY)) {
          Sound.init();
          Sound.play('click');
        }
      });
    }
  }

  return {
    updateHomeStarsBadge,
    renderCampaignMap,
    openCampaignMap,
    startCampaignStage,
    renderFrame,
    bindEvents
  };
}
