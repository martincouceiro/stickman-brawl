// =========================================================================
// IRON BANNER — TINY SWORDS | MAIN ENTRY & ORCHESTRATOR
// =========================================================================
import { UNIT_ORDER } from './core/config.js';
import { Sound } from './systems/sound.js';
import { createInitialState, resetMatchState } from './core/state.js';
import {
  spawnRedPrepArmy,
  recalculateSynergies,
  updateSimulation
} from './core/simulation.js';
import { renderGame } from './render/renderer.js';
import { preloadAllSprites, whenHomeSpritesReady } from './render/sprites.js';
import { renderHomeClash, triggerHomeClash } from './scenes/homeClash.js';
import { renderHomeScene } from './scenes/homeScene.js';
import {
  getStageDef,
  buildStageWaveQueue,
  resetCampaignProgress
} from './core/defense.js';
import {
  loadEndlessStats,
  buildEndlessWaveQueue,
  getEndlessWaveDef
} from './core/endless.js';
import { evaluateAchievements } from './core/achievements.js';
import {
  getLang,
  toggleLang,
  t,
  tWaveTitle,
  applyI18nToDom
} from './systems/i18n.js';
import { createHudController, formatStars } from './ui/hud.js';
import { createMultiplayerController } from './ui/multiplayer.js';
import { createUpgradesController } from './ui/upgrades.js';
import { createCampaignController } from './ui/campaign.js';
import { createInputController } from './ui/input.js';
import { createAchievementsController } from './ui/achievements.js';

const state = createInitialState();
const viewport = { scale: 1, offsetX: 0, offsetY: 0 };
const lastNetSfxTime = {};
const SPEED_STORAGE_KEY = 'stickman_brawl_speed_v1';

let canvas;
let ctx;
let lastTime = 0;
let snapshotAccum = 0;
let confirmCampaignReset = false;

// =========================================================================
// CONTROLLERS WIRING
// =========================================================================
const hud = createHudController({
  state,
  getMyTeam: () => mp.getMyTeam(),
  getMyGold: () => mp.getMyGold(),
  getNetRole: () => mp.net.role,
  onSelectUnit: (typeId) => input.selectUnit(typeId),
  onSelectMap: (mapKey) => {
    state.currentMap = mapKey;
    hud.syncMapSelectors(mapKey);
    resetGame();
  }
});

const mp = createMultiplayerController({
  state,
  getUnitRefund: (u) => input.getUnitRefund(u),
  renderSynergyBadges: () => hud.renderSynergyBadges(),
  buildUnitButtons: () => hud.buildUnitButtons(),
  updateUnitInspector: () => hud.updateUnitInspector(),
  updateHUD: () => hud.updateHUD(),
  showToast: (msg) => hud.showToast(msg),
  showVictoryBanner: (winner) => hud.showVictoryBanner(winner),
  syncMapSelectors: (mapKey) => hud.syncMapSelectors(mapKey),
  syncSettingsUI: () => hud.syncSettingsUI(),
  hideHomeOverlay: () => hideHomeOverlay(),
  showHomeOverlay: () => showHomeOverlay(),
  closeMenuDrawer: () => closeMenuDrawer(),
  resetGame: () => resetGame(),
  transitionScreen: (fn) => runModeTransition(fn)
});

const upgrades = createUpgradesController({
  state,
  showToast: (msg) => hud.showToast(msg),
  updateHUD: () => hud.updateHUD(),
  renderCampaignMap: () => campaign.renderCampaignMap()
});

const campaign = createCampaignController({
  state,
  showToast: (msg) => hud.showToast(msg),
  formatStars,
  syncMapSelectors: (mapKey) => hud.syncMapSelectors(mapKey),
  buildUnitButtons: () => hud.buildUnitButtons(),
  updateUnitInspector: () => hud.updateUnitInspector(),
  syncSettingsUI: () => hud.syncSettingsUI(),
  closeMenuDrawer: () => closeMenuDrawer(),
  clearUnitSelectionAndDrag: () => input.clearUnitSelectionAndDrag(),
  leaveMultiplayerToSolo: () => mp.leaveMultiplayerToSolo(),
  hideHomeOverlay: () => hideHomeOverlay(),
  showHomeOverlay: () => showHomeOverlay(),
  resetGame: () => resetGame(),
  openBuildingModal: (id) => upgrades.openBuildingModal(id),
  closeBuildingModal: () => upgrades.closeBuildingModal(),
  transitionScreen: (fn) => runModeTransition(fn)
});

const input = createInputController({
  state,
  viewport,
  getCanvas: () => canvas,
  getCtx: () => ctx,
  getMyTeam: () => mp.getMyTeam(),
  getNet: () => mp.net,
  sendSnapshotNow: () => mp.sendSnapshotNow(),
  renderSynergyBadges: () => hud.renderSynergyBadges(),
  updateHUD: () => hud.updateHUD(),
  updateUnitButtonStyles: () => hud.updateUnitButtonStyles(),
  updateUnitInspector: () => hud.updateUnitInspector(),
  showToast: (msg) => hud.showToast(msg)
});

const achievements = createAchievementsController();

function updateHomeEndlessBadge() {
  const badge = document.getElementById('homeEndlessBestBadge');
  if (!badge) return;
  const stats = loadEndlessStats();
  if (stats.bestWave > 0) {
    badge.textContent = t('endless_best_short', { n: stats.bestWave });
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

// =========================================================================
// HOME OVERLAY, MENU DRAWER & SETTINGS
// =========================================================================
let isModeTransitioning = false;
function runModeTransition(onSwap) {
  const curtain = document.getElementById('modeTransitionCurtain');
  if (!curtain) {
    onSwap();
    return;
  }
  if (isModeTransitioning) return;
  isModeTransitioning = true;
  curtain.classList.remove('opening', 'active');
  curtain.classList.add('running');
  // Force reflow so the iris starts fully open before closing
  void curtain.offsetWidth;
  curtain.classList.add('active');
  setTimeout(() => {
    try {
      onSwap();
    } finally {
      setTimeout(() => {
        curtain.classList.add('opening');
        requestAnimationFrame(() => {
          curtain.classList.remove('active');
          setTimeout(() => {
            curtain.classList.remove('running', 'opening');
            isModeTransitioning = false;
          }, 350);
        });
      }, 55);
    }
  }, 310);
}

function showHomeOverlay() {
  closeMenuDrawer();
  input.clearUnitSelectionAndDrag();
  if (state.multiplayer) {
    mp.leaveMultiplayerToSolo();
    hud.showToast(t('mp_toast_left'));
  }
  state.isPaused = false;
  document.getElementById('pauseOverlay').classList.add('hidden');
  hud.syncSettingsUI();
  Sound.setMusicMood('calm');
  document.getElementById('victoryOverlay').classList.add('hidden');
  document.getElementById('perkModal').classList.add('hidden');
  document.getElementById('campaignOverlay').classList.add('hidden');
  document.getElementById('unitInfoPopover').classList.add('hidden');
  document.getElementById('fightBtn').classList.add('hidden');
  campaign.updateHomeStarsBadge();
  updateHomeEndlessBadge();
  achievements.updateHomeAchievementsBadge();
  state.gameMode = 'skirmish';
  resetMatchState(state);
  document.getElementById('gameCabinet').classList.add('in-menu');
  document.getElementById('homeOverlay').classList.remove('hidden');
  input.resizeCanvas();
}

function hideHomeOverlay() {
  document.getElementById('homeOverlay').classList.add('hidden');
  document.getElementById('gameCabinet').classList.remove('in-menu');
  input.resizeCanvas();
}

function openMenuDrawer() {
  document.getElementById('unitInfoPopover').classList.add('hidden');
  document.getElementById('menuDrawer').classList.remove('hidden');
}

function closeMenuDrawer() {
  document.getElementById('menuDrawer').classList.add('hidden');
}

function loadSavedSpeed() {
  try {
    const v = Number(localStorage.getItem(SPEED_STORAGE_KEY));
    return v === 2 ? 2 : 1;
  } catch (_) {
    return 1;
  }
}

function handleToggleLanguage() {
  Sound.init();
  toggleLang();
  confirmCampaignReset = false;
  applyI18nToDom();
  hud.syncSettingsUI();
  hud.syncMapSelectors(state.currentMap);
  hud.buildUnitButtons();
  hud.updateUnitInspector();
  hud.renderSynergyBadges();
  mp.updateMpButton();
  hud.updateHUD();
  const campOverlay = document.getElementById('campaignOverlay');
  if (campOverlay && !campOverlay.classList.contains('hidden')) {
    campaign.renderCampaignMap();
  }
}

function openHomeSettings() {
  confirmCampaignReset = false;
  const resetLabel = document.getElementById('homeResetCampaignLabel');
  if (resetLabel) resetLabel.textContent = t('settings_reset_campaign');
  hud.syncSettingsUI();
  document.getElementById('homeSettingsModal').classList.remove('hidden');
}

function closeHomeSettings() {
  confirmCampaignReset = false;
  document.getElementById('homeSettingsModal').classList.add('hidden');
}

function toggleSpeed() {
  if (mp.net.role === 'guest') return;
  state.gameSpeed = state.gameSpeed === 1 ? 2 : 1;
  try {
    localStorage.setItem(SPEED_STORAGE_KEY, String(state.gameSpeed));
  } catch (_) {}
  hud.syncSettingsUI();
  mp.sendSnapshotNow();
}

function togglePause() {
  if (mp.net.role === 'guest' || state.phase === 'ended') return;
  state.isPaused = !state.isPaused;
  const pauseBtn = document.getElementById('pauseBtn');
  if (pauseBtn) {
    pauseBtn.textContent = state.isPaused ? t('drawer_resume') : t('drawer_pause');
    pauseBtn.className = `${state.isPaused ? 'ts-btn-red-sm' : 'ts-paper-btn-sm'} font-game text-xs py-0.5 leading-none`;
  }
  document.getElementById('pauseOverlay').classList.toggle('hidden', !state.isPaused);
  mp.sendSnapshotNow();
}

function toggleMute() {
  Sound.setMuted(!Sound.muted);
  hud.syncSettingsUI();
}

function toggleMusic() {
  Sound.toggleMusic();
  hud.syncSettingsUI();
}

// =========================================================================
// MATCH LIFECYCLE
// =========================================================================
function changeMap(mapKey) {
  const allowEndlessMap = state.gameMode === 'defense' && state.defense?.isEndless && state.defense.wave === 1;
  if (mp.net.role === 'guest' || (state.gameMode === 'defense' && !allowEndlessMap)) return;
  if (state.phase !== 'prep') {
    hud.syncMapSelectors(state.currentMap);
    hud.showToast(t('toast_change_map_prep'));
    return;
  }
  state.currentMap = mapKey;
  hud.syncMapSelectors(mapKey);
  resetGame();
}

function startBattleOrReady() {
  if (state.phase !== 'prep') return;
  if (state.gameMode === 'defense' && state.defense.awaitingPerk) return;
  Sound.init();
  input.clearUnitSelectionAndDrag();
  document.getElementById('unitInfoPopover').classList.add('hidden');

  if (state.gameMode === 'defense' && state.defense?.isEndless) {
    const { waveDef, queue } = buildEndlessWaveQueue(state.defense.wave);
    state.defense.waveTime = 0;
    state.defense.spawnQueue = queue;
    state.phase = 'battle';
    recalculateSynergies(state, hud.renderSynergyBadges);
    hud.updateHUD();
    const localizedDef = getEndlessWaveDef(state.defense.wave, getLang());
    hud.showToast(t('toast_wave_start', { w: state.defense.wave, title: localizedDef.title || waveDef.title }));
    return;
  }

  if (state.gameMode === 'defense') {
    const stage = getStageDef(state.defense.stageId);
    state.defense.waveTime = 0;
    state.defense.spawnQueue = buildStageWaveQueue(stage.id, state.defense.wave, state.defense.challengeMode);
    state.phase = 'battle';
    recalculateSynergies(state, hud.renderSynergyBadges);
    hud.updateHUD();
    const waveIdx = Math.min(state.defense.wave - 1, stage.waves.length - 1);
    hud.showToast(t('toast_wave_start', { w: state.defense.wave, title: tWaveTitle(stage, waveIdx) }));
    return;
  }

  if (state.multiplayer) {
    if (mp.net.role === 'guest') {
      mp.net.send({ type: 'ready' });
      return;
    }
    const blueCount = state.units.filter((u) => u.team === 'blue').length;
    if (blueCount === 0) {
      hud.showToast(t('toast_deploy_blue'));
      return;
    }
    state.ready.blue = !state.ready.blue;
    mp.checkBothReadyAndStart();
    hud.updateHUD();
    mp.sendSnapshotNow();
    return;
  }

  const blueCount = state.units.filter((u) => u.team === 'blue').length;
  if (blueCount === 0) {
    hud.showToast(t('toast_deploy_blue'));
    return;
  }
  const redCount = state.units.filter((u) => u.team === 'red').length;
  if (redCount === 0) {
    spawnRedPrepArmy(state);
  }
  state.phase = 'battle';
  state.aiSpawnTimer = 2.2;
  recalculateSynergies(state, hud.renderSynergyBadges);
  hud.updateHUD();
  hud.showToast(t('toast_charge'));
}

function resetGame() {
  input.clearUnitSelectionAndDrag();
  if (mp.net.role === 'guest') {
    if (state.phase !== 'ended') return;
    mp.net.send({ type: 'rematch' });
    hud.showToast(t('mp_toast_rematch'));
    return;
  }
  resetMatchState(state);
  mp.resetVictoryFlag();
  document.getElementById('pauseOverlay').classList.add('hidden');
  hud.syncSettingsUI();
  document.getElementById('victoryOverlay').classList.add('hidden');
  document.getElementById('perkModal').classList.add('hidden');
  recalculateSynergies(state, hud.renderSynergyBadges);
  hud.updateHUD();
  mp.sendSnapshotNow();
}

// =========================================================================
// EVENT BINDINGS
// =========================================================================
function bindLogoInteraction() {
  const logoSword = document.getElementById('homeLogoSword');
  const clashStage = document.getElementById('homeClashStage');
  if (!logoSword) return;

  let lastLogoTriggerAt = 0;
  const LOGO_COOLDOWN_MS = 1100;
  const triggerLogoShine = () => {
    const now = performance.now();
    if (now - lastLogoTriggerAt < LOGO_COOLDOWN_MS) return;
    lastLogoTriggerAt = now;
    Sound.init();
    Sound.play('gold');
    triggerHomeClash(true);
    logoSword.classList.remove('ts-logo-pop');
    void logoSword.offsetWidth;
    logoSword.classList.add('ts-logo-pop');
    logoSword.querySelectorAll('.ts-logo-spark').forEach((n) => n.remove());
    for (let i = 0; i < 8; i++) {
      const sp = document.createElement('span');
      sp.className = 'ts-logo-spark';
      const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
      const dist = 34 + Math.random() * 26;
      sp.style.left = `${25 + Math.random() * 55}%`;
      sp.style.top = `${35 + Math.random() * 30}%`;
      sp.style.setProperty('--dx', `${Math.round(Math.cos(ang) * dist)}px`);
      sp.style.setProperty('--dy', `${Math.round(Math.sin(ang) * dist)}px`);
      logoSword.appendChild(sp);
      setTimeout(() => sp.remove(), 560);
    }
    clearTimeout(logoSword._t);
    logoSword._t = setTimeout(() => logoSword.classList.remove('ts-logo-pop'), 560);
  };

  logoSword.addEventListener('click', triggerLogoShine);
  logoSword.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerLogoShine();
    }
  });
  if (clashStage) {
    clashStage.addEventListener('click', triggerLogoShine);
    clashStage.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerLogoShine();
      }
    });
  }
}

function setupEvents() {
  // Delegated controller event bindings
  mp.bindEvents();
  upgrades.bindEvents();
  campaign.bindEvents();
  achievements.bindEvents();
  input.bindCanvasEvents();
  bindLogoInteraction();

  // Pre-match War-Table battlefield modal (over live arena preview)
  function enterModeWithMapPicker(mode) {
    runModeTransition(() => {
      if (state.multiplayer) mp.leaveMultiplayerToSolo();
      if (mode === 'endless') {
        state.gameMode = 'defense';
        state.defense.isEndless = true;
        state.defense.challengeMode = 'endless';
      } else {
        state.gameMode = 'skirmish';
        state.defense.isEndless = false;
      }
      hideHomeOverlay();
      hud.buildUnitButtons();
      hud.updateUnitInspector();
      resetGame();
      hud.openMapPicker();
    });
  }

  function cancelMapPickerToHome() {
    runModeTransition(() => {
      hud.closeMapPicker(true);
      showHomeOverlay();
    });
  }

  document.querySelectorAll('.skirmish-diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      Sound.init();
      state.difficulty = btn.dataset.diff || 'normal';
      hud.syncDifficultyButtons();
      resetGame();
    });
  });

  document.getElementById('skirmishMapBackBtn')?.addEventListener('click', () => {
    Sound.init();
    cancelMapPickerToHome();
  });
  document.getElementById('skirmishMapConfirmBtn')?.addEventListener('click', () => {
    Sound.init();
    hud.closeMapPicker();
  });
  document.getElementById('skirmishMapModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'skirmishMapModal') cancelMapPickerToHome();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const m = document.getElementById('skirmishMapModal');
      if (m && !m.classList.contains('hidden')) cancelMapPickerToHome();
    }
  });

  document.getElementById('homePlayEndlessBtn')?.addEventListener('click', () => {
    Sound.init();
    enterModeWithMapPicker('endless');
  });

  document.getElementById('homePlayAiBtn').addEventListener('click', () => {
    Sound.init();
    enterModeWithMapPicker('skirmish');
  });

  // Home settings modal
  document.getElementById('homeSettingsBtn').addEventListener('click', openHomeSettings);
  document.getElementById('closeHomeSettingsBtn').addEventListener('click', closeHomeSettings);
  document.getElementById('homeSettingsModal').addEventListener('click', (e) => {
    if (e.target.id === 'homeSettingsModal') closeHomeSettings();
  });
  document.getElementById('homeCreditsBtn')?.addEventListener('click', () => {
    Sound.init();
    document.getElementById('creditsModal')?.classList.remove('hidden');
  });
  document.getElementById('closeCreditsModalBtn')?.addEventListener('click', () => {
    document.getElementById('creditsModal')?.classList.add('hidden');
  });
  document.getElementById('creditsModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'creditsModal') e.currentTarget.classList.add('hidden');
  });
  document.getElementById('homeLangToggle').addEventListener('click', handleToggleLanguage);
  document.getElementById('drawerLangBtn').addEventListener('click', handleToggleLanguage);
  document.getElementById('homeMuteToggle').addEventListener('click', toggleMute);
  document.getElementById('homeMusicToggle').addEventListener('click', toggleMusic);
  document.getElementById('homeSpeedToggle').addEventListener('click', toggleSpeed);
  document.getElementById('homeResetCampaignBtn').addEventListener('click', () => {
    const label = document.getElementById('homeResetCampaignLabel');
    if (!confirmCampaignReset) {
      confirmCampaignReset = true;
      if (label) label.textContent = t('settings_reset_confirm');
      return;
    }
    resetCampaignProgress();
    confirmCampaignReset = false;
    if (label) label.textContent = t('settings_reset_campaign');
    campaign.updateHomeStarsBadge();
  updateHomeEndlessBadge();
  achievements.updateHomeAchievementsBadge();
    hud.syncSettingsUI();
    hud.showToast(t('settings_reset_done'));
  });

  // HUD & Drawer buttons
  document.getElementById('arenaBackBtn').addEventListener('click', () => {
    runModeTransition(() => {
      if (state.gameMode === 'defense' && !state.defense?.isEndless) {
        campaign.openCampaignMap();
      } else {
        showHomeOverlay();
      }
    });
  });
  document.getElementById('fightBtn').addEventListener('click', startBattleOrReady);
  document.getElementById('menuBtn').addEventListener('click', openMenuDrawer);
  document.getElementById('closeMenuBtn').addEventListener('click', closeMenuDrawer);
  document.getElementById('menuDrawer').addEventListener('click', (e) => {
    if (e.target.id === 'menuDrawer') closeMenuDrawer();
  });

  document.querySelectorAll('.drawer-map-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      changeMap(btn.dataset.map);
    });
  });
  document.getElementById('speedBtn').addEventListener('click', toggleSpeed);
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('muteBtn').addEventListener('click', toggleMute);
  document.getElementById('musicBtn').addEventListener('click', toggleMusic);
  document.getElementById('resetBtn').addEventListener('click', () => {
    resetGame();
    closeMenuDrawer();
  });
  document.getElementById('homeMenuBtn').addEventListener('click', () => runModeTransition(showHomeOverlay));
  document.getElementById('newBattleBtn').addEventListener('click', resetGame);
  document.getElementById('victoryHomeBtn').addEventListener('click', () => runModeTransition(showHomeOverlay));

  // Mobile unit info popover
  document.getElementById('mobileInfoBtn').addEventListener('click', () => {
    hud.updateUnitInspector();
    document.getElementById('unitInfoPopover').classList.toggle('hidden');
  });
  document.getElementById('closeUnitInfoBtn').addEventListener('click', () => {
    document.getElementById('unitInfoPopover').classList.add('hidden');
  });

  // Desktop keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    const isVisible = (id) => !document.getElementById(id).classList.contains('hidden');

    if (e.key === 'Escape') {
      closeMenuDrawer();
      mp.closeMpModal();
      upgrades.closeBuildingModal();
      upgrades.closeCampaignUpgradesModal();
      closeHomeSettings();
      document.getElementById('unitInfoPopover').classList.add('hidden');
      return;
    }
    if (
      isVisible('homeOverlay') ||
      isVisible('homeSettingsModal') ||
      isVisible('mpModal') ||
      isVisible('campaignOverlay') ||
      isVisible('perkModal') ||
      isVisible('victoryOverlay') ||
      isVisible('menuDrawer')
    ) {
      return;
    }

    if (e.key >= '1' && e.key <= '7') {
      const idx = Number(e.key) - 1;
      if (UNIT_ORDER[idx]) input.selectUnit(UNIT_ORDER[idx]);
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (state.phase === 'prep') startBattleOrReady();
    } else if (e.key.toLowerCase() === 'p') {
      togglePause();
    } else if (e.key.toLowerCase() === 'r') {
      resetGame();
    } else if (e.key.toLowerCase() === 'm') {
      toggleMute();
    }
  });

  // First-gesture audio unlock (mobile/iOS)
  const unlockAudioOnce = () => {
    Sound.init();
    window.removeEventListener('pointerdown', unlockAudioOnce);
    window.removeEventListener('keydown', unlockAudioOnce);
  };
  window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
  window.addEventListener('keydown', unlockAudioOnce, { passive: true });
}

// =========================================================================
// MAIN LOOP & BOOTSTRAP
// =========================================================================
const simCallbacks = {
  onHudChange: () => hud.updateHUD(),
  onSynergiesChange: () => hud.renderSynergyBadges(),
  onWaveCleared: (clearedWave, rewardGold) => {
    upgrades.showPerkModal(clearedWave, rewardGold);
  },
  onVictory: (winner) => {
    hud.showVictoryBanner(winner);
    mp.sendSnapshotNow();
  },
  onSound: (soundType) => {
    if (mp.net.role === 'host' && mp.net.connected) {
      const now = performance.now();
      if (lastNetSfxTime[soundType] && (now - lastNetSfxTime[soundType]) < 60) return;
      lastNetSfxTime[soundType] = now;
      mp.net.send({ type: 'sfx', sound: soundType });
    }
  }
};

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  if (document.hidden) {
    requestAnimationFrame(gameLoop);
    return;
  }

  const campaignOverlay = document.getElementById('campaignOverlay');
  const inCampaign = campaignOverlay && !campaignOverlay.classList.contains('hidden');
  const homeOverlay = document.getElementById('homeOverlay');
  const inHome = homeOverlay && !homeOverlay.classList.contains('hidden');

  if (mp.net.role !== 'guest') {
    if (!inCampaign && !inHome) {
      updateSimulation(state, dt, simCallbacks);
    }

    if (mp.net.role === 'host' && mp.net.connected) {
      snapshotAccum += dt;
      if (snapshotAccum >= 0.05) {
        snapshotAccum = 0;
        mp.sendSnapshotNow();
      }
    }
  } else {
    state.animTime = (state.animTime || 0) + dt;
    for (let i = state.effects.length - 1; i >= 0; i--) {
      if (state.effects[i].type === 'invalidX') {
        state.effects[i].life -= dt;
        if (state.effects[i].life <= 0) state.effects.splice(i, 1);
      }
    }
  }

  if (inCampaign) {
    campaign.renderFrame(timestamp / 1000);
  } else if (inHome) {
    renderHomeScene(ctx, canvas, timestamp / 1000, dt);
    renderHomeClash(document.getElementById('homeClashCanvas'), timestamp / 1000, dt);
  } else {
    renderGame(ctx, canvas, viewport, state, {
      viewerTeam: mp.getMyTeam(),
      isMultiplayer: state.multiplayer,
      dragPreview: input.getDragPreview()
    });
  }

  requestAnimationFrame(gameLoop);
}

window.addEventListener('DOMContentLoaded', () => {
  state.gameSpeed = loadSavedSpeed();
  preloadAllSprites();
  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');
  applyI18nToDom();
  hud.buildUnitButtons();
  hud.updateUnitInspector();
  hud.renderSynergyBadges();
  input.resizeCanvas();
  setupEvents();
  hud.syncMapSelectors(state.currentMap);
  mp.updateMpButton();
  hud.updateHUD();
  hud.syncSettingsUI();
  campaign.updateHomeStarsBadge();
  evaluateAchievements();
  updateHomeEndlessBadge();
  achievements.updateHomeAchievementsBadge();
  mp.checkAutoJoinFromUrl();
  requestAnimationFrame(gameLoop);

  Promise.all([
    whenHomeSpritesReady(1400),
    new Promise((resolve) => setTimeout(resolve, 1050))
  ]).then(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const curtain = document.getElementById('bootCurtain');
        const homeEl = document.getElementById('homeOverlay');
        if (curtain) {
          curtain.classList.add('is-ready');
          setTimeout(() => curtain.classList.add('hidden'), 420);
        }
        if (homeEl) homeEl.classList.remove('home-booting');
      });
    });
  });
});
