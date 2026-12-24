import {
  WORLD_W,
  WORLD_H,
  MAX_UNITS_PER_TEAM,
  MAPS,
  UNIT_TYPES,
  UNIT_ORDER,
  SYNERGY_INFO,
  DEFENSE_SLOTS
} from './config.js';
import { Sound } from './sound.js';
import { isValidDeploySpot, isInsideHill } from './terrain.js';
import { createInitialState, resetMatchState } from './state.js';
import {
  spawnUnit,
  spawnRedPrepArmy,
  recalculateSynergies,
  updateSimulation
} from './simulation.js';
import { renderGame } from './renderer.js';
import {
  NetworkManager,
  serializeSnapshot,
  applySnapshot
} from './network.js';
import { getUnitSvg } from './icons.js';
import { preloadAllSprites } from './sprites.js';
import { renderHomeClash, triggerHomeClash } from './homeClash.js';
import { renderHomeScene } from './homeScene.js';
import {
  CAMPAIGN_STAGES,
  CAMPAIGN_BUILDINGS,
  getStageDef,
  buildStageWaveQueue,
  loadCampaignProgress,
  getTotalCampaignStars,
  getAvailableStars,
  isBuildingPlotUnlocked,
  upgradeCampaignBuilding,
  getKingdomBonuses,
  resetCampaignProgress
} from './defense.js';
import { renderCampaignBackdrop, triggerCampaignLevelUpFx } from './campaignMap.js';
import {
  getLang,
  toggleLang,
  t,
  tMap,
  tUnit,
  tSynergy,
  tPerk,
  tBuilding,
  tStageName,
  tWaveTitle,
  tWavePreview,
  applyI18nToDom
} from './i18n.js';

const state = createInitialState();
let campaignUnlockedCache = 1;
let activeBuildingModalId = null;
let cachedCanvasRect = null;
const lastNetSfxTime = {};
const viewport = { scale: 1, offsetX: 0, offsetY: 0 };

let canvas;
let ctx;
let lastTime = 0;
let snapshotAccum = 0;
let currentInviteUrl = '';
let lastVictoryPhase = false;
let selectedCampaignStageId = 1;

// =========================================================================
// RED MULTIJUGADOR (PEERJS)
// =========================================================================
const net = new NetworkManager({
  onRoomCreated(code, inviteUrl) {
    currentInviteUrl = inviteUrl;
    document.getElementById('roomCodeDisplay').textContent = code;
    renderQrCode(inviteUrl);
    showMpView('hostWait');
    updateMpButton();
  },

  onPeerConnected(role, code) {
    state.multiplayer = true;
    state.gameMode = 'skirmish';
    mpOpenedFromHome = false;
    const closeIcon = document.getElementById('closeMpModalIcon');
    if (closeIcon) closeIcon.src = './assets/ui/icon_close.png';
    document.getElementById('campaignOverlay').classList.add('hidden');
    document.getElementById('perkModal').classList.add('hidden');
    hideHomeOverlay();

    if (role === 'host') {
      resetMatchState(state);
      recalculateSynergies(state, renderSynergyBadges);
      sendSnapshotNow();
    }

    const teamLabel = role === 'host' ? t('mp_team_blue') : t('mp_team_red');
    document.getElementById('mpConnectedInfo').textContent = t('mp_connected_info', { code, team: teamLabel });
    showMpView('connected');
    buildUnitButtons();
    updateUnitInspector();
    updateMpButton();
    updateHUD();
    showToast(t('mp_toast_connected', { code }));
  },

  onMessage(msg) {
    if (!msg || !msg.type) return;
    if (net.role === 'host') handleHostIncoming(msg);
    else if (net.role === 'guest') handleGuestIncoming(msg);
  },

  onPeerLeft(reason) {
    showToast(reason);
    leaveMultiplayerToSolo();
  },

  onDisconnected(reason) {
    if (reason) showToast(reason);
    leaveMultiplayerToSolo();
  },

  onError(message) {
    const errEl = document.getElementById('mpErrorMsg');
    const errText = document.getElementById('mpErrorText');
    if (errText) errText.textContent = message;
    else errEl.textContent = message;
    errEl.classList.remove('hidden');
    showMpView('setup');
    updateMpButton();
  }
});

function getMyTeam() {
  return net.myTeam;
}

function getMyGold() {
  return getMyTeam() === 'red' ? state.redGold : state.blueGold;
}

function sendSnapshotNow() {
  if (net.role === 'host' && net.connected) {
    net.send({ type: 'snapshot', data: serializeSnapshot(state) });
  }
}

function handleHostIncoming(msg) {
  if (msg.type === 'deploy') {
    if (state.phase === 'ended' || state.isPaused) return;
    const { unitType, x, y } = msg;
    if (!UNIT_ORDER.includes(unitType)) return;
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const def = UNIT_TYPES[unitType];
    if (!def) return;
    if (!isValidDeploySpot(state.currentMap, x, y, 'red')) {
      net.send({ type: 'toast', key: 'toast_invalid_deploy' });
      return;
    }
    const redCount = state.units.filter((u) => u.team === 'red' && u.hp > 0).length;
    if (redCount >= MAX_UNITS_PER_TEAM) {
      net.send({ type: 'toast', key: 'toast_unit_cap', vars: { n: MAX_UNITS_PER_TEAM } });
      return;
    }
    if (state.redGold < def.cost) {
      net.send({ type: 'toast', key: 'toast_no_gold' });
      return;
    }
    state.redGold -= def.cost;
    spawnUnit(state, unitType, 'red', x, y);
    recalculateSynergies(state, renderSynergyBadges);
    net.send({ type: 'sfx', sound: 'spawn' });
    updateHUD();
    sendSnapshotNow();
  } else if (msg.type === 'move') {
    if (state.phase !== 'prep' || state.isPaused) return;
    const { unitId, x, y } = msg;
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const u = state.units.find((unit) => unit.id === unitId && unit.team === 'red' && unit.hp > 0);
    if (!u) return;
    if (!isValidDeploySpot(state.currentMap, x, y, 'red')) return;
    u.x = x;
    u.y = y;
    u.homeX = x;
    u.homeY = y;
    u.onHill = isInsideHill(state.currentMap, x, y);
    net.send({ type: 'sfx', sound: 'spawn' });
    sendSnapshotNow();
  } else if (msg.type === 'delete') {
    if (state.phase !== 'prep' || state.isPaused) return;
    const idx = state.units.findIndex((unit) => unit.id === msg.unitId && unit.team === 'red' && unit.hp > 0);
    if (idx < 0) return;
    const u = state.units[idx];
    const refund = getUnitRefund(u);
    state.units.splice(idx, 1);
    state.redGold += refund;
    recalculateSynergies(state, renderSynergyBadges);
    net.send({ type: 'sfx', sound: 'gold' });
    updateHUD();
    sendSnapshotNow();
  } else if (msg.type === 'ready') {
    if (state.phase !== 'prep') return;
    const redCount = state.units.filter((u) => u.team === 'red').length;
    if (redCount === 0) {
      net.send({ type: 'toast', key: 'toast_deploy_first' });
      return;
    }
    state.ready.red = !state.ready.red;
    checkBothReadyAndStart();
    updateHUD();
    sendSnapshotNow();
  } else if (msg.type === 'rematch') {
    if (state.phase === 'ended') {
      resetGame();
    }
  }
}

function handleGuestIncoming(msg) {
  if (msg.type === 'snapshot') {
    const prevMap = state.currentMap;
    applySnapshot(state, msg.data);

    if (prevMap !== state.currentMap) {
      syncMapSelectors(state.currentMap);
    }

    document.getElementById('pauseOverlay').classList.toggle('hidden', !state.isPaused);
    syncSettingsUI();

    if (state.phase === 'ended' && !lastVictoryPhase) {
      lastVictoryPhase = true;
      const winner = state.banners.red.hp <= 0 ? 'blue' : 'red';
      Sound.play(winner === getMyTeam() ? 'win' : 'lose');
      showVictoryBanner(winner);
    } else if (state.phase !== 'ended' && lastVictoryPhase) {
      lastVictoryPhase = false;
      document.getElementById('victoryOverlay').classList.add('hidden');
    }

    renderSynergyBadges();
    updateHUD();
  } else if (msg.type === 'sfx') {
    Sound.play(msg.sound);
  } else if (msg.type === 'toast') {
    showToast(msg.key ? t(msg.key, msg.vars) : msg.text);
  }
}

function checkBothReadyAndStart() {
  if (state.phase !== 'prep') return;
  if (state.ready.blue && state.ready.red) {
    state.phase = 'battle';
    recalculateSynergies(state, renderSynergyBadges);
    updateHUD();
    showToast(t('mp_toast_both_ready'));
    net.send({ type: 'toast', text: t('mp_toast_both_ready') });
    sendSnapshotNow();
  }
}

function leaveMultiplayerToSolo() {
  net.disconnect(true);
  state.multiplayer = false;
  lastVictoryPhase = false;
  showMpView('setup');
  buildUnitButtons();
  updateUnitInspector();
  updateMpButton();
  resetGame();
}

function renderQrCode(url) {
  const container = document.getElementById('qrContainer');
  container.innerHTML = '';
  if (typeof window.qrcode === 'undefined') {
    container.innerHTML = '<span class="text-xs text-slate-400">QR no disponible sin conexión</span>';
    return;
  }
  const qr = window.qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  container.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2 });
  const svg = container.querySelector('svg');
  if (svg) {
    svg.style.width = '148px';
    svg.style.height = '148px';
  }
}

function showMpView(view) {
  document.getElementById('mpSetupView').classList.toggle('hidden', view !== 'setup');
  document.getElementById('mpHostWaitView').classList.toggle('hidden', view !== 'hostWait');
  document.getElementById('mpConnectedView').classList.toggle('hidden', view !== 'connected');
  if (view !== 'setup') {
    document.getElementById('mpErrorMsg').classList.add('hidden');
  }
}

let mpOpenedFromHome = false;

function openMpModal(fromHome = false) {
  closeMenuDrawer();
  mpOpenedFromHome = Boolean(fromHome);
  const closeIcon = document.getElementById('closeMpModalIcon');
  if (closeIcon) {
    closeIcon.src = (mpOpenedFromHome && !net.connected)
      ? './assets/ui/icon_back.png'
      : './assets/ui/icon_close.png';
  }
  document.getElementById('mpModal').classList.remove('hidden');
  if (net.connected) showMpView('connected');
  else if (net.role === 'host') showMpView('hostWait');
  else showMpView('setup');
}

function closeMpModal() {
  document.getElementById('mpModal').classList.add('hidden');
  if (mpOpenedFromHome && !net.connected) {
    if (net.role !== 'local') leaveMultiplayerToSolo();
    mpOpenedFromHome = false;
    if (document.getElementById('homeOverlay').classList.contains('hidden')) {
      showHomeOverlay();
    }
  }
}

function updateMpButton() {
  const btn = document.getElementById('mpBtn');
  const pill = document.getElementById('mpHeaderPill');
  if (net.connected) {
    btn.textContent = t('drawer_mp_connected', { code: net.roomCode });
    btn.className = 'ts-btn-blue-sm font-game text-xs py-0.5 px-2 w-full flex items-center justify-center gap-1.5';
    pill.textContent = `1v1 · ${net.roomCode}`;
    pill.classList.remove('hidden');
  } else if (net.role === 'host') {
    btn.textContent = t('drawer_mp_waiting', { code: net.roomCode });
    btn.className = 'ts-paper-btn-sm font-game text-xs py-0.5 px-2 w-full flex items-center justify-center gap-1.5';
    pill.classList.add('hidden');
  } else {
    btn.innerHTML = `<img src="./assets/buildings/blue_castle.png" alt="" class="ui-icon w-4 h-4"><span>${t('drawer_mp')}</span>`;
    btn.className = 'ts-btn-blue-sm font-game text-xs py-0.5 px-2 w-full flex items-center justify-center gap-1.5';
    pill.classList.add('hidden');
  }
}

// =========================================================================
// HOME SCREEN, MENU DRAWER & UNIT INSPECTOR
// =========================================================================
function showHomeOverlay() {
  closeMenuDrawer();
  clearUnitSelectionAndDrag();
  if (state.multiplayer) {
    leaveMultiplayerToSolo();
    showToast(t('mp_toast_left'));
  }
  state.isPaused = false;
  document.getElementById('pauseOverlay').classList.add('hidden');
  syncSettingsUI();
  Sound.setMusicMood('calm');
  document.getElementById('victoryOverlay').classList.add('hidden');
  document.getElementById('perkModal').classList.add('hidden');
  document.getElementById('campaignOverlay').classList.add('hidden');
  document.getElementById('unitInfoPopover').classList.add('hidden');
  document.getElementById('fightBtn').classList.add('hidden');
  updateHomeStarsBadge();
  state.gameMode = 'skirmish';
  resetMatchState(state);
  document.getElementById('gameCabinet').classList.add('in-menu');
  document.getElementById('homeOverlay').classList.remove('hidden');
  resizeCanvas();
}

function updateHomeStarsBadge() {
  const totalStars = getTotalCampaignStars();
  const badge = document.getElementById('homeBestWaveBadge');
  if (totalStars > 0) {
    badge.textContent = `⭐ ${totalStars}/${CAMPAIGN_STAGES.length * 3}`;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function formatStars(count) {
  return '⭐'.repeat(count) + '☆'.repeat(Math.max(0, 3 - count));
}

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
    btn.textContent = t('bld_btn_max');
    btn.disabled = true;
  } else {
    const cost = def.costs[lvl];
    nextEl.textContent = bText.bonusLabels[lvl];
    btn.textContent = lvl === 0
      ? t('bld_btn_build', { cost })
      : t('bld_btn_upgrade', { lvl: lvl + 1, cost });
    btn.disabled = avail < cost;
    if (avail < cost) {
      btn.textContent = t('bld_btn_need_stars', { avail, cost });
    }
  }

  document.getElementById('buildingModal').classList.remove('hidden');
}

function closeBuildingModal() {
  activeBuildingModalId = null;
  document.getElementById('buildingModal').classList.add('hidden');
}

function getCampaignBannerSvg(variant) {
  // Banderín medieval estilo Kingdom Rush / Tiny Swords (contorno grueso #181425)
  const palette = variant === 'blue'
    ? { main: '#2563eb', dark: '#1d4ed8', light: '#60a5fa', trim: '#fbbf24' }
    : variant === 'red'
      ? { main: '#dc2626', dark: '#991b1b', light: '#f87171', trim: '#fbbf24' }
      : { main: '#64748b', dark: '#475569', light: '#94a3b8', trim: '#cbd5e1' };

  return `<svg viewBox="0 0 44 52" class="w-10 h-12 drop-shadow-[0_4px_4px_rgba(0,0,0,0.45)]" aria-hidden="true">
    <ellipse cx="14" cy="48" rx="8" ry="3" fill="rgba(0,0,0,0.28)"/>
    <rect x="11" y="8" width="5" height="40" rx="2" fill="#8b5a2b" stroke="#181425" stroke-width="2.6"/>
    <circle cx="13.5" cy="6.5" r="4.2" fill="${palette.trim}" stroke="#181425" stroke-width="2.4"/>
    <path d="M16 11 L40 14 L34 23 L40 32 L16 34 Z" fill="${palette.main}" stroke="#181425" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M16 25 L36 27 L40 32 L16 34 Z" fill="${palette.dark}"/>
    <path d="M17 13 L37 15.5 L35 18.5 L17 16.5 Z" fill="${palette.light}" opacity="0.65"/>
    <path d="M22 17 L29 18 L29 24 C29 27 25.5 28.5 25.5 28.5 C25.5 28.5 22 27 22 24 Z" fill="${palette.trim}" stroke="#181425" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`;
}

function renderCampaignMap() {
  const prog = loadCampaignProgress();
  campaignUnlockedCache = prog.unlockedStage;
  const totalStars = getTotalCampaignStars();
  const availStars = getAvailableStars();
  document.getElementById('campaignTotalStars').textContent = `${totalStars}/${CAMPAIGN_STAGES.length * 3}`;
  document.getElementById('campaignAvailStars').textContent = `${availStars}⭐`;

  // Asegurar que el nivel seleccionado esté desbloqueado
  if (selectedCampaignStageId > prog.unlockedStage) {
    selectedCampaignStageId = prog.unlockedStage;
  }

  // 1. Renderizar fondo animado del archipiélago Tiny Swords en el Canvas
  const campaignCanvas = document.getElementById('campaignCanvas');
  renderCampaignBackdrop(campaignCanvas, prog.unlockedStage, performance.now() / 1000);

  // 2. Renderizar los 10 nodos clicables + las 5 parcelas de edificios
  const layer = document.getElementById('campaignNodesLayer');
  layer.innerHTML = '';

  // 2a. Parcelas construibles (1 fija por isla)
  CAMPAIGN_BUILDINGS.forEach((bld) => {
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
      unlocked ? 'cursor-pointer hover:scale-105' : 'opacity-60 cursor-not-allowed'
    }`;

    const lvlPrefix = getLang() === 'en' ? 'Lv.' : 'Nv.';
    const buildWord = getLang() === 'en' ? 'Build' : 'Construir';
    const bText = tBuilding(bld.id);

    if (!unlocked) {
      btn.innerHTML = `
        <div class="w-9 h-9 rounded-xl bg-[#2b170b]/75 border-2 border-dashed border-[#c88d3a]/60 flex items-center justify-center text-xs text-amber-200/80 shadow">
          🔒
        </div>
        <div class="mt-0.5 px-1.5 py-0.5 rounded-full bg-[#2b170b]/80 text-[8.5px] leading-none text-amber-100/80 font-game whitespace-nowrap">
          ${lvlPrefix}${bld.unlockAfterStage}
        </div>
      `;
    } else if (lvl === 0) {
      btn.innerHTML = `
        <div class="relative w-10 h-10 rounded-xl bg-[#f4e6c4]/95 border-2 border-dashed border-[#7a4b2a] flex items-center justify-center shadow-md ${canUpgrade ? 'campaign-node-current' : ''}">
          <img src="./assets/ui/icon_hammer.png" alt="${buildWord}" class="ui-icon w-6 h-6">
          ${canUpgrade ? `<span class="absolute -top-1.5 -right-1.5 font-game text-[9px] px-1 py-0.5 rounded-full bg-emerald-600 text-white border border-emerald-950 leading-none">${nextCost}⭐</span>` : ''}
        </div>
        <div class="mt-0.5 px-1.5 py-0.5 rounded-full bg-[#3b200e]/90 border border-[#c88d3a]/70 text-[8.5px] leading-none text-amber-200 font-game whitespace-nowrap shadow">
          ${buildWord}
        </div>
      `;
    } else {
      const spriteSrc = bld.sprites[Math.min(lvl - 1, bld.sprites.length - 1)];
      btn.innerHTML = `
        <div class="relative flex items-center justify-center ${canUpgrade ? 'campaign-node-current rounded-full' : ''}">
          <img src="${spriteSrc}" alt="${bText.name}" class="w-11 h-12 object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.45)]" style="image-rendering: pixelated;">
          <span class="absolute -top-1 -right-2 font-game text-[9px] px-1.5 py-0.5 rounded-full border-2 leading-none shadow ${
            lvl >= 3 ? 'bg-amber-400 text-[#2c1a0e] border-amber-950' : 'bg-emerald-600 text-white border-emerald-950'
          }">
            ${lvl >= 3 ? '★MAX' : `${lvlPrefix}${lvl}`}
          </span>
        </div>
        <div class="mt-0.5 px-1.5 py-0.5 rounded-full bg-[#2b170b]/85 border border-emerald-400/60 text-[8.5px] leading-none text-emerald-200 font-game whitespace-nowrap shadow">
          ${canUpgrade ? `⬆️ ${nextCost}⭐` : `${bld.icon} ${bText.name.split(' ')[0]}`}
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

  CAMPAIGN_STAGES.forEach((st) => {
    const unlocked = st.id <= prog.unlockedStage;
    const stars = Number(prog.stars[st.id] || 0);
    const isCurrent = st.id === prog.unlockedStage;
    const isSelected = st.id === selectedCampaignStageId;

    let nodeVisual = '';
    if (!unlocked) {
      nodeVisual = `<div class="relative flex items-center justify-center opacity-80">
        ${getCampaignBannerSvg('locked')}
        <span class="absolute bottom-1 right-0 text-xs drop-shadow">🔒</span>
      </div>`;
    } else if (st.isBossStage) {
      const bossSrc = stars > 0 ? './assets/buildings/blue_castle.png' : './assets/buildings/black_castle.png';
      nodeVisual = `<img src="${bossSrc}" alt="Nivel ${st.id}" class="w-14 h-12 object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.45)]" style="image-rendering: pixelated;">`;
    } else {
      nodeVisual = getCampaignBannerSvg(stars > 0 ? 'blue' : 'red');
    }

    const btn = document.createElement('button');
    btn.style.left = `${st.x}%`;
    btn.style.top = `${st.y}%`;
    btn.style.transform = 'translate(-50%, -50%)';
    btn.disabled = !unlocked;
    btn.className = `absolute flex flex-col items-center transition-transform ${
      unlocked ? 'cursor-pointer hover:scale-105' : 'opacity-70 cursor-not-allowed'
    } ${isSelected ? 'campaign-node-selected z-20' : 'z-10'}`;

    const badgeBg = !unlocked
      ? 'bg-slate-700 text-slate-300 border-slate-900'
      : stars > 0
        ? 'bg-blue-600 text-white border-blue-950'
        : st.isBossStage
          ? 'bg-rose-700 text-amber-200 border-rose-950'
          : 'bg-amber-500 text-[#2c1a0e] border-amber-950';

    const stName = tStageName(st);
    btn.innerHTML = `
      <div class="relative flex items-center justify-center ${isCurrent ? 'campaign-node-current rounded-full' : ''}">
        ${nodeVisual}
        <span class="absolute -top-1 -right-2 font-game text-[10px] px-1.5 py-0.5 rounded-full border-2 leading-none shadow ${badgeBg}">
          ${st.isBossStage ? '👑' : ''}${st.id}
        </span>
      </div>
      <div class="mt-0.5 px-1.5 py-0.5 rounded-full bg-[#2b170b]/85 border border-[#c88d3a]/70 text-[9px] leading-none text-amber-200 font-game whitespace-nowrap shadow">
        ${unlocked ? (stars > 0 ? formatStars(stars) : (isCurrent ? t('campaign_next_badge') : stName.split(':')[0])) : t('campaign_level', { n: st.id })}
      </div>
    `;

    if (unlocked) {
      btn.addEventListener('click', () => {
        Sound.init();
        selectedCampaignStageId = st.id;
        renderCampaignMap();
      });
    }
    layer.appendChild(btn);
  });

  // 3. Actualizar tarjeta inferior del nivel seleccionado
  const sel = getStageDef(selectedCampaignStageId);
  const selStars = Number(prog.stars[sel.id] || 0);
  const kb = getKingdomBonuses();
  const goldLabel = kb.startGoldBonus > 0
    ? `${sel.startGold + kb.startGoldBonus}🪙 (+${kb.startGoldBonus})`
    : t('campaign_gold_init', { n: sel.startGold });
  document.getElementById('stageCardBadge').textContent = sel.isBossStage
    ? t('campaign_boss_level', { n: sel.id })
    : t('campaign_level', { n: sel.id });
  const stageMapEl = document.getElementById('stageCardMap');
  stageMapEl.innerHTML = `<span class="inline-flex items-center gap-1"><img src="${MAPS[sel.map].icon}" alt="" class="ui-icon w-3.5 h-3.5 shrink-0"><span>${tMap(sel.map).name}</span></span>`;
  document.getElementById('stageCardTitle').textContent = tStageName(sel);
  document.getElementById('stageCardMeta').textContent =
    t('campaign_waves_meta', { waves: sel.waves.length, gold: goldLabel, stars: formatStars(selStars) });
}

function openCampaignMap() {
  closeMenuDrawer();
  clearUnitSelectionAndDrag();
  if (state.multiplayer) {
    leaveMultiplayerToSolo();
    showToast(t('mp_toast_left'));
  }
  // Detener cualquier batalla en curso para que no siga simulando detrás del mapa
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
  selectedCampaignStageId = Math.min(prog.unlockedStage, CAMPAIGN_STAGES.length);
  document.getElementById('campaignOverlay').classList.remove('hidden');
  renderCampaignMap();

  // Desplazar el mapa suavemente hacia el nivel actual
  const scrollEl = document.getElementById('campaignScroll');
  const stage = getStageDef(selectedCampaignStageId);
  requestAnimationFrame(() => {
    const targetY = (stage.y / 100) * 940 - scrollEl.clientHeight / 2;
    scrollEl.scrollTop = Math.max(0, targetY);
  });
}

function startCampaignStage(stageId) {
  if (state.multiplayer) leaveMultiplayerToSolo();
  const stage = getStageDef(stageId);
  state.gameMode = 'defense';
  state.defense.stageId = stage.id;
  state.currentMap = stage.map;
  syncMapSelectors(stage.map);
  document.getElementById('campaignOverlay').classList.add('hidden');
  hideHomeOverlay();
  resetGame();
  showToast(t('toast_stage_start', { id: stage.id, name: tStageName(stage) }));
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
      <span class="text-2xl leading-none shrink-0">${perk.icon}</span>
      <div class="min-w-0">
        <div class="font-game text-xs sm:text-sm text-[#2c1a0e] leading-tight">${pText.name}</div>
        <div class="text-[10.5px] text-[#5c391d] leading-snug mt-0.5">${pText.desc}</div>
      </div>
    `;
    btn.addEventListener('click', () => {
      Sound.play('spawn');
      perk.apply(state);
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

function hideHomeOverlay() {
  document.getElementById('homeOverlay').classList.add('hidden');
  document.getElementById('gameCabinet').classList.remove('in-menu');
  resizeCanvas();
}

function openMenuDrawer() {
  document.getElementById('unitInfoPopover').classList.add('hidden');
  document.getElementById('menuDrawer').classList.remove('hidden');
}

function closeMenuDrawer() {
  document.getElementById('menuDrawer').classList.add('hidden');
}

function renderMapLegendHtml(mapKey) {
  const m = MAPS[mapKey] || MAPS.pradera;
  return `<img src="${m.icon}" alt="" class="ui-icon w-4 h-4 shrink-0"><span class="truncate">${tMap(mapKey).legend}</span>`;
}

function syncMapSelectors(mapKey) {
  document.getElementById('mapLegend').innerHTML = renderMapLegendHtml(mapKey);
  const skirmishDesc = document.getElementById('skirmishMapDesc');
  if (skirmishDesc) {
    skirmishDesc.textContent = tMap(mapKey).legend;
  }
  document.querySelectorAll('.skirmish-map-pill, .drawer-map-pill').forEach((btn) => {
    btn.classList.toggle('map-pill-active', btn.dataset.map === mapKey);
  });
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
  const costHtml = `${def.cost}<img src="./assets/ui/icon_coin.png" alt="" class="ui-icon w-3.5 h-3.5">`;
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

// =========================================================================
// UI / HUD HELPERS
// =========================================================================
function showToast(msg) {
  const el = document.getElementById('toastMsg');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add('hidden'), 1700);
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

  // Actualizar lista completa de sinergias en el panel lateral PC (estilo pergamino)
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
  const isGuest = net.role === 'guest';
  const myGold = getMyGold();

  document.getElementById('myGoldDisplay').textContent = Math.floor(myGold);
  document.getElementById('myTeamDot').className = myTeam === 'red' ? 'team-pip-red' : 'team-pip-blue';

  const myCount = state.units.filter((u) => u.team === myTeam && u.hp > 0).length;
  const capEl = document.getElementById('myCapDisplay');
  capEl.textContent = `${myCount}/${MAX_UNITS_PER_TEAM}`;
  capEl.className = `font-game text-xs leading-none ${myTeam === 'red' ? 'text-rose-300' : 'text-sky-300'}`;

  const blueHp = Math.ceil(state.banners.blue.hp);
  const redHp = Math.ceil(state.banners.red.hp);
  const isDefense = state.gameMode === 'defense';

  document.getElementById('skirmishHudCenter').classList.toggle('hidden', isDefense);
  document.getElementById('defenseHudCenter').classList.toggle('hidden', !isDefense);

  if (isDefense) {
    document.getElementById('defenseWaveNum').textContent = `${state.defense.wave}/${state.defense.maxWaves}`;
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
  const drawerMapBtns = document.querySelectorAll('.drawer-map-pill');
  const mapLegend = document.getElementById('mapLegend');
  const skirmishMapBar = document.getElementById('skirmishMapBar');
  const speedBtn = document.getElementById('speedBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const resetBtn = document.getElementById('resetBtn');
  const mpStatusBanner = document.getElementById('mpStatusBanner');

  speedBtn.disabled = isGuest;
  pauseBtn.disabled = isGuest;
  resetBtn.disabled = isGuest;

  const mapSelectGroup = document.getElementById('mapSelectGroup');
  const drawerCampaignBtn = document.getElementById('drawerCampaignBtn');
  if (mapSelectGroup) mapSelectGroup.classList.toggle('hidden', isDefense);
  if (drawerCampaignBtn) drawerCampaignBtn.classList.toggle('hidden', !isDefense);

  const inHomeOverlay = !document.getElementById('homeOverlay').classList.contains('hidden');
  const inCampOverlay = !document.getElementById('campaignOverlay').classList.contains('hidden');

  if (state.phase === 'prep') {
    fightBtn.classList.toggle('hidden', inHomeOverlay || inCampOverlay);
    phaseBadge.classList.add('hidden');
    drawerMapBtns.forEach((b) => { b.disabled = isGuest || isDefense; });

    const showSkirmishPicker = !isDefense && !isGuest;
    if (skirmishMapBar) skirmishMapBar.classList.toggle('hidden', !showSkirmishPicker);
    mapLegend.classList.toggle('hidden', showSkirmishPicker);

    const compact = window.innerWidth < 380;
    if (isDefense) {
      const stage = getStageDef(state.defense.stageId);
      const waveIdx = Math.min(state.defense.wave - 1, stage.waves.length - 1);
      fightBtn.innerHTML = `<img src="./assets/ui/icon_shield.png" alt="" class="ui-icon w-4 h-4"><span>${compact ? t('wave_btn_compact', { n: state.defense.wave }) : t('wave_btn', { n: state.defense.wave })}</span>`;
      mapLegend.innerHTML = `<img src="${MAPS[state.currentMap].icon}" alt="" class="ui-icon w-4 h-4 shrink-0"><span class="truncate">${t('map_legend_defense', { id: stage.id, w: state.defense.wave, max: stage.waves.length, title: tWaveTitle(stage, waveIdx), preview: tWavePreview(stage, waveIdx) })}</span>`;
      mpStatusBanner.classList.add('hidden');
    } else if (state.multiplayer) {
      const amIReady = state.ready[myTeam];
      const isRivalReady = state.ready[myTeam === 'blue' ? 'red' : 'blue'];
      fightBtn.innerHTML = `<img src="./assets/ui/icon_play.png" alt="" class="ui-icon w-4 h-4"><span>${amIReady ? t('ready_done_btn') : t('ready_btn')}</span>`;
      mapLegend.innerHTML = renderMapLegendHtml(state.currentMap);
      mpStatusBanner.classList.remove('hidden');
      const mpStatusBannerText = document.getElementById('mpStatusBannerText');
      const statusText = isRivalReady
        ? t('mp_banner_rival_ready')
        : t('mp_banner_blind');
      if (mpStatusBannerText) mpStatusBannerText.textContent = statusText;
      else mpStatusBanner.textContent = statusText;
    } else {
      fightBtn.innerHTML = `<img src="./assets/ui/icon_sword.png" alt="" class="ui-icon w-4 h-4"><span>${compact ? t('fight_btn_compact') : t('fight_btn')}</span>`;
      mapLegend.innerHTML = renderMapLegendHtml(state.currentMap);
      mpStatusBanner.classList.add('hidden');
    }
  } else {
    fightBtn.classList.add('hidden');
    phaseBadge.classList.remove('hidden');
    phaseBadge.textContent =
      state.phase === 'battle'
        ? isDefense ? t('phase_wave', { n: state.defense.wave }) : t('phase_combat')
        : t('phase_end');
    drawerMapBtns.forEach((b) => { b.disabled = true; });
    if (skirmishMapBar) skirmishMapBar.classList.add('hidden');
    mapLegend.classList.add('hidden');
    mpStatusBanner.classList.add('hidden');
  }

  updateUnitButtonStyles();
  const inHome = !document.getElementById('homeOverlay').classList.contains('hidden');
  const inCamp = !document.getElementById('campaignOverlay').classList.contains('hidden');
  Sound.setMusicMood(!inHome && !inCamp && state.phase === 'battle' ? 'battle' : 'calm');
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

  starsEl.classList.add('hidden');
  nextBtn.classList.add('hidden');
  campBtn.classList.add('hidden');
  title.className = 'font-game text-base sm:text-lg text-[#fdf6e3] leading-none tracking-wide drop-shadow-[0_2px_0_rgba(18,24,33,0.9)] whitespace-nowrap -mt-1';

  if (state.gameMode === 'defense') {
    const stage = getStageDef(state.defense.stageId);
    const stageName = tStageName(stage);
    campBtn.classList.remove('hidden');
    if (iWon) {
      setVictorySprite('./assets/buildings/blue_tower.png');
      setRibbon('ts-ribbon-yellow');
      starsEl.textContent = formatStars(state.defense.earnedStars || 1);
      starsEl.classList.remove('hidden');
      title.textContent = t('victory_stage_cleared', { n: stage.id });
      sub.textContent = t('victory_stage_sub', { name: stageName, pct: Math.round((state.banners.blue.hp / state.banners.blue.maxHp) * 100) });
      if (stage.id < CAMPAIGN_STAGES.length) {
        nextBtn.innerHTML = `<img src="./assets/ui/icon_play.png" alt="" class="ui-icon w-4 h-4"><span>${t('victory_next_stage_num', { n: stage.id + 1 }).replace('➡️ ', '')}</span>`;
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

  UNIT_ORDER.forEach((typeId, index) => {
    const u = UNIT_TYPES[typeId];
    const btn = document.createElement('button');
    btn.id = `btn-unit-${typeId}`;
    btn.addEventListener('click', () => selectUnit(typeId));
    btn.className =
      'unit-card shrink-0 flex flex-col items-center justify-between rounded-2xl px-1 pt-1 pb-1 min-w-[58px] flex-1 max-w-[74px]';
    const uText = tUnit(typeId);
    btn.innerHTML = `
      <span class="hidden lg:inline-block absolute top-1 left-1.5 text-[9px] font-mono text-[#7a4b2a] font-bold leading-none">${index + 1}</span>
      <span class="absolute top-0.5 right-0.5 z-10 font-game text-[9px] px-1 py-0.5 rounded-md bg-amber-500/30 text-amber-950 border border-amber-800/40 leading-none flex items-center gap-0.5">${u.cost}<img src="./assets/ui/icon_coin.png" alt="" class="ui-icon w-2.5 h-2.5"></span>
      <div class="mt-3 flex items-center justify-center pointer-events-none">${getUnitSvg(typeId, team)}</div>
      <span class="font-game text-[9.5px] leading-tight mt-0.5 truncate w-full text-center text-[#2c1a0e]">${uText.name}</span>
      <span class="text-[8px] text-[#6e4526] font-medium leading-none truncate w-full text-center">${uText.shortDesc}</span>
    `;
    container.appendChild(btn);
  });
  updateUnitButtonStyles();
}

// =========================================================================
// ACCIONES DEL JUGADOR
// =========================================================================
function selectUnit(typeId) {
  Sound.init();
  const wasAlreadySelected = state.selectedUnitType === typeId;
  state.selectedUnitType = typeId;
  updateUnitButtonStyles();
  updateUnitInspector();

  // En móvil/tablet, volver a tocar la tropa ya seleccionada abre o cierra su ficha
  if (wasAlreadySelected && window.innerWidth < 1024) {
    document.getElementById('unitInfoPopover').classList.toggle('hidden');
  }
}

let dragState = null;
let selectedDeployedUnitId = null;

function getDefenseSlots() {
  return DEFENSE_SLOTS[state.currentMap] || DEFENSE_SLOTS.pradera;
}

function findNearestDefenseSlot(wx, wy, maxRadius = 42) {
  const slots = getDefenseSlots();
  let best = null;
  let bestDist = maxRadius;
  for (const s of slots) {
    const d = Math.hypot(wx - s.x, wy - s.y);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

function findUnitOnDefenseSlot(slot, excludeUnitId = null) {
  if (!slot) return null;
  return state.units.find(
    (u) =>
      u.team === 'blue' &&
      u.hp > 0 &&
      u.id !== excludeUnitId &&
      (u.slotId === slot.id || Math.hypot(u.x - slot.x, u.y - slot.y) < 16)
  ) || null;
}

function getUnitRefund(u) {
  const def = UNIT_TYPES[u.type];
  if (!def) return 0;
  if (state.gameMode === 'defense' && u.maxHp > 0 && u.hp < u.maxHp) {
    return Math.max(1, Math.round(def.cost * (u.hp / u.maxHp)));
  }
  return def.cost;
}

function findOwnUnitAt(wx, wy) {
  const myTeam = getMyTeam();
  let best = null;
  let bestDist = 24;
  for (const u of state.units) {
    if (u.team !== myTeam || u.hp <= 0) continue;
    const d = Math.hypot(u.x - wx, (u.y - 10) - wy);
    if (d < bestDist) {
      bestDist = d;
      best = u;
    }
  }
  return best;
}

function clearUnitSelectionAndDrag() {
  dragState = null;
  selectedDeployedUnitId = null;
  const bar = document.getElementById('unitActionBar');
  if (bar) bar.classList.add('hidden');
  const trash = document.getElementById('dragTrashZone');
  if (trash) {
    trash.classList.add('hidden');
    trash.classList.remove('scale-110', 'bg-rose-500');
  }
  const fightBtn = document.getElementById('fightBtn');
  if (fightBtn) fightBtn.classList.remove('opacity-0', 'pointer-events-none');
}

function showUnitActionBar(u) {
  const def = UNIT_TYPES[u.type];
  if (!def) return;
  selectedDeployedUnitId = u.id;
  document.getElementById('unitActionName').textContent = tUnit(u.type).name;
  document.getElementById('unitActionRefund').textContent = `+${getUnitRefund(u)}`;
  document.getElementById('unitActionBar').classList.remove('hidden');
  const fightBtn = document.getElementById('fightBtn');
  if (fightBtn) fightBtn.classList.add('opacity-0', 'pointer-events-none');
}

function moveDeployedUnit(unitId, x, y, targetSlot = null) {
  if (state.phase !== 'prep') return;
  if (net.role === 'guest') {
    net.sendMove(unitId, x, y);
    return;
  }
  const myTeam = getMyTeam();
  const u = state.units.find((unit) => unit.id === unitId && unit.team === myTeam && unit.hp > 0);
  if (!u) return;

  // En Defiende la Torre: encajar en casilla táctica (o intercambiar si está ocupada)
  if (state.gameMode === 'defense' && targetSlot) {
    const occupant = findUnitOnDefenseSlot(targetSlot, u.id);
    if (occupant) {
      const oldX = u.homeX ?? u.x;
      const oldY = u.homeY ?? u.y;
      const oldSlotId = u.slotId || null;
      occupant.x = oldX;
      occupant.y = oldY;
      occupant.homeX = oldX;
      occupant.homeY = oldY;
      occupant.slotId = oldSlotId;
      occupant.onHill = isInsideHill(state.currentMap, oldX, oldY);
    }
    u.x = targetSlot.x;
    u.y = targetSlot.y;
    u.homeX = targetSlot.x;
    u.homeY = targetSlot.y;
    u.slotId = targetSlot.id;
    u.onHill = isInsideHill(state.currentMap, targetSlot.x, targetSlot.y);
    Sound.play('spawn');
    return;
  }

  u.x = x;
  u.y = y;
  u.homeX = x;
  u.homeY = y;
  u.onHill = isInsideHill(state.currentMap, x, y);
  Sound.play('spawn');
  sendSnapshotNow();
}

function deleteDeployedUnit(unitId) {
  if (state.phase !== 'prep') return;
  if (net.role === 'guest') {
    net.sendDelete(unitId);
    return;
  }
  const myTeam = getMyTeam();
  const idx = state.units.findIndex((unit) => unit.id === unitId && unit.team === myTeam && unit.hp > 0);
  if (idx < 0) return;
  const u = state.units[idx];
  const refund = getUnitRefund(u);
  state.units.splice(idx, 1);
  if (myTeam === 'blue') state.blueGold += refund;
  else state.redGold += refund;
  Sound.play('gold');
  recalculateSynergies(state, renderSynergyBadges);
  updateHUD();
  sendSnapshotNow();
}

function tryDeployAt(wx, wy) {
  const myTeam = getMyTeam();

  if (net.role === 'guest') {
    if (!isValidDeploySpot(state.currentMap, wx, wy, 'red')) {
      state.effects.push({ type: 'invalidX', x: wx, y: wy, life: 0.45, maxLife: 0.45 });
      Sound.play('invalid');
      return;
    }
    const def = UNIT_TYPES[state.selectedUnitType];
    if (state.redGold < def.cost) {
      showToast(t('toast_no_gold'));
      return;
    }
    net.send({ type: 'deploy', unitType: state.selectedUnitType, x: wx, y: wy });
    return;
  }

  let deployX = wx;
  let deployY = wy;
  let assignedSlot = null;
  if (state.gameMode === 'defense') {
    assignedSlot = findNearestDefenseSlot(wx, wy, 44);
    if (!assignedSlot) {
      state.effects.push({ type: 'invalidX', x: wx, y: wy, life: 0.45, maxLife: 0.45 });
      Sound.play('invalid');
      showToast(t('toast_tap_free_pad'));
      return;
    }
    const existing = findUnitOnDefenseSlot(assignedSlot);
    if (existing) {
      state.effects.push({ type: 'invalidX', x: assignedSlot.x, y: assignedSlot.y, life: 0.45, maxLife: 0.45 });
      Sound.play('invalid');
      showToast(state.phase === 'prep' ? t('toast_pad_occupied_prep') : t('toast_pad_occupied_battle'));
      return;
    }
    deployX = assignedSlot.x;
    deployY = assignedSlot.y;
  } else if (!isValidDeploySpot(state.currentMap, wx, wy, myTeam)) {
    state.effects.push({ type: 'invalidX', x: wx, y: wy, life: 0.45, maxLife: 0.45 });
    Sound.play('invalid');
    return;
  }

  const teamCount = state.units.filter((u) => u.team === myTeam && u.hp > 0).length;
  if (teamCount >= MAX_UNITS_PER_TEAM) {
    showToast(t('toast_unit_cap', { n: MAX_UNITS_PER_TEAM }));
    return;
  }

  const def = UNIT_TYPES[state.selectedUnitType];
  if (state.blueGold < def.cost) {
    showToast(t('toast_no_gold'));
    return;
  }
  state.blueGold -= def.cost;

  const spawned = spawnUnit(state, state.selectedUnitType, myTeam, deployX, deployY);
  if (assignedSlot && spawned) {
    spawned.slotId = assignedSlot.id;
  }
  Sound.play('spawn');
  recalculateSynergies(state, renderSynergyBadges);
  updateHUD();
  sendSnapshotNow();
}

function changeMap(mapKey) {
  if (net.role === 'guest' || state.gameMode === 'defense') return;
  if (state.phase !== 'prep') {
    syncMapSelectors(state.currentMap);
    showToast(t('toast_change_map_prep'));
    return;
  }
  state.currentMap = mapKey;
  syncMapSelectors(mapKey);
  resetGame();
}

const SPEED_STORAGE_KEY = 'stickman_brawl_speed_v1';
let confirmCampaignReset = false;

function loadSavedSpeed() {
  try {
    const v = Number(localStorage.getItem(SPEED_STORAGE_KEY));
    return v === 2 ? 2 : 1;
  } catch (_) {
    return 1;
  }
}

function getLangFlagSvg(lang) {
  if (lang === 'en') {
    // Bandera UK (Union Jack pixel-clean en SVG para que se vea igual en Windows/macOS/móvil)
    return `<svg viewBox="0 0 24 16" class="w-5 h-3.5 rounded-[3px] border border-[#1e1b18] shrink-0" aria-hidden="true">
      <rect width="24" height="16" fill="#1e3a8a"/>
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#ffffff" stroke-width="3.2"/>
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#dc2626" stroke-width="1.5"/>
      <path d="M12 0 V16 M0 8 H24" stroke="#ffffff" stroke-width="5"/>
      <path d="M12 0 V16 M0 8 H24" stroke="#dc2626" stroke-width="2.8"/>
    </svg>`;
  }
  // Bandera España
  return `<svg viewBox="0 0 24 16" class="w-5 h-3.5 rounded-[3px] border border-[#1e1b18] shrink-0" aria-hidden="true">
    <rect width="24" height="4" y="0" fill="#c81e1e"/>
    <rect width="24" height="8" y="4" fill="#facc15"/>
    <rect width="24" height="4" y="12" fill="#c81e1e"/>
    <rect x="6" y="6" width="3" height="4" rx="0.5" fill="#b45309"/>
  </svg>`;
}

function syncSettingsUI() {
  // In-game drawer buttons (Tiny Swords 9-slice)
  const speedBtn = document.getElementById('speedBtn');
  if (speedBtn) {
    const fast = state.gameSpeed === 2;
    speedBtn.innerHTML = `<img src="./assets/ui/icon_play.png" alt="" class="ui-icon w-3.5 h-3.5"><span>${state.gameSpeed}x</span>`;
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

  // Home settings modal controls (Tiny Swords 9-slice)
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
    starsEl.textContent = `${getTotalCampaignStars()}/${CAMPAIGN_STAGES.length * 3} ★`;
  }
}

function handleToggleLanguage() {
  Sound.init();
  toggleLang();
  confirmCampaignReset = false;
  applyI18nToDom();
  syncSettingsUI();
  syncMapSelectors(state.currentMap);
  buildUnitButtons();
  updateUnitInspector();
  renderSynergyBadges();
  updateMpButton();
  updateHUD();
  const campOverlay = document.getElementById('campaignOverlay');
  if (campOverlay && !campOverlay.classList.contains('hidden')) {
    renderCampaignMap();
  }
}

function openHomeSettings() {
  confirmCampaignReset = false;
  const resetLabel = document.getElementById('homeResetCampaignLabel');
  if (resetLabel) resetLabel.textContent = t('settings_reset_campaign');
  syncSettingsUI();
  document.getElementById('homeSettingsModal').classList.remove('hidden');
}

function closeHomeSettings() {
  confirmCampaignReset = false;
  document.getElementById('homeSettingsModal').classList.add('hidden');
}

function toggleSpeed() {
  if (net.role === 'guest') return;
  state.gameSpeed = state.gameSpeed === 1 ? 2 : 1;
  try {
    localStorage.setItem(SPEED_STORAGE_KEY, String(state.gameSpeed));
  } catch (_) {}
  syncSettingsUI();
  sendSnapshotNow();
}

function togglePause() {
  if (net.role === 'guest' || state.phase === 'ended') return;
  state.isPaused = !state.isPaused;
  const pauseBtn = document.getElementById('pauseBtn');
  if (pauseBtn) {
    pauseBtn.textContent = state.isPaused ? t('drawer_resume') : t('drawer_pause');
    pauseBtn.className = `${state.isPaused ? 'ts-btn-red-sm' : 'ts-paper-btn-sm'} font-game text-xs py-0.5 leading-none`;
  }
  document.getElementById('pauseOverlay').classList.toggle('hidden', !state.isPaused);
  sendSnapshotNow();
}

function updateMusicButton() {
  const btn = document.getElementById('musicBtn');
  if (!btn) return;
  const active = Sound.musicEnabled;
  btn.className = `${active ? 'ts-btn-blue-sm' : 'ts-btn-red-sm'} font-game text-xs py-0.5 flex items-center justify-center gap-1 leading-none`;
  btn.innerHTML = `<span class="inline-flex items-center justify-center gap-1"><img src="./assets/ui/icon_music.png" alt="" class="ui-icon w-3.5 h-3.5 ${active ? '' : 'opacity-50 grayscale'}"><span>${active ? t('drawer_music') : t('state_off')}</span></span>`;
}

function toggleMute() {
  Sound.setMuted(!Sound.muted);
  syncSettingsUI();
}

function toggleMusic() {
  Sound.toggleMusic();
  syncSettingsUI();
}

function startBattleOrReady() {
  if (state.phase !== 'prep') return;
  if (state.gameMode === 'defense' && state.defense.awaitingPerk) return;
  Sound.init();
  clearUnitSelectionAndDrag();
  document.getElementById('unitInfoPopover').classList.add('hidden');

  if (state.gameMode === 'defense') {
    const stage = getStageDef(state.defense.stageId);
    state.defense.waveTime = 0;
    state.defense.spawnQueue = buildStageWaveQueue(stage.id, state.defense.wave);
    state.phase = 'battle';
    recalculateSynergies(state, renderSynergyBadges);
    updateHUD();
    const waveIdx = Math.min(state.defense.wave - 1, stage.waves.length - 1);
    showToast(t('toast_wave_start', { w: state.defense.wave, title: tWaveTitle(stage, waveIdx) }));
    return;
  }

  if (state.multiplayer) {
    if (net.role === 'guest') {
      net.send({ type: 'ready' });
      return;
    }
    const blueCount = state.units.filter((u) => u.team === 'blue').length;
    if (blueCount === 0) {
      showToast(t('toast_deploy_blue'));
      return;
    }
    state.ready.blue = !state.ready.blue;
    checkBothReadyAndStart();
    updateHUD();
    sendSnapshotNow();
    return;
  }

  const blueCount = state.units.filter((u) => u.team === 'blue').length;
  if (blueCount === 0) {
    showToast(t('toast_deploy_blue'));
    return;
  }
  const redCount = state.units.filter((u) => u.team === 'red').length;
  if (redCount === 0) {
    spawnRedPrepArmy(state);
  }
  state.phase = 'battle';
  state.aiSpawnTimer = 2.2;
  recalculateSynergies(state, renderSynergyBadges);
  updateHUD();
  showToast(t('toast_charge'));
}

function resetGame() {
  clearUnitSelectionAndDrag();
  if (net.role === 'guest') {
    if (state.phase !== 'ended') return;
    net.send({ type: 'rematch' });
    showToast(t('mp_toast_rematch'));
    return;
  }
  resetMatchState(state);
  lastVictoryPhase = false;
  document.getElementById('pauseOverlay').classList.add('hidden');
  syncSettingsUI();
  document.getElementById('victoryOverlay').classList.add('hidden');
  document.getElementById('perkModal').classList.add('hidden');
  recalculateSynergies(state, renderSynergyBadges);
  updateHUD();
  sendSnapshotNow();
}

// =========================================================================
// CANVAS, VIEWPORT Y EVENTOS
// =========================================================================
function resizeCanvas() {
  const container = document.getElementById('arenaContainer');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = container.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const scaleX = rect.width / WORLD_W;
  const scaleY = rect.height / WORLD_H;
  viewport.width = rect.width;
  viewport.height = rect.height;
  viewport.dpr = dpr;
  viewport.scale = Math.min(scaleX, scaleY);
  viewport.offsetX = (rect.width - WORLD_W * viewport.scale) / 2;
  viewport.offsetY = (rect.height - WORLD_H * viewport.scale) / 2;
  cachedCanvasRect = canvas.getBoundingClientRect();
}

function clientToWorld(clientX, clientY) {
  const rect = cachedCanvasRect || canvas.getBoundingClientRect();
  const scale = viewport.scale || 1;
  const sx = (clientX - rect.left - viewport.offsetX) / scale;
  const sy = (clientY - rect.top - viewport.offsetY) / scale;
  if (getMyTeam() === 'red') {
    return { x: WORLD_W - sx, y: WORLD_H - sy };
  }
  return { x: sx, y: sy };
}

function setupEvents() {
  // Selector de mapa rápido en Escaramuza (fase de preparación)
  document.querySelectorAll('.skirmish-map-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      Sound.init();
      changeMap(btn.dataset.map);
    });
  });

  document.getElementById('homePlayDefenseBtn').addEventListener('click', () => {
    Sound.init();
    openCampaignMap();
  });

  document.getElementById('campaignBackBtn').addEventListener('click', () => {
    Sound.init();
    closeBuildingModal();
    showHomeOverlay();
  });

  document.getElementById('closeBuildingModalBtn').addEventListener('click', closeBuildingModal);
  document.getElementById('buildingModal').addEventListener('click', (e) => {
    if (e.target.id === 'buildingModal') closeBuildingModal();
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
    triggerCampaignLevelUpFx(res.def.x, res.def.y, res.newLevel);
    renderCampaignMap();
  });

  document.getElementById('playSelectedStageBtn').addEventListener('click', () => {
    Sound.init();
    startCampaignStage(selectedCampaignStageId);
  });

  document.getElementById('nextStageBtn').addEventListener('click', () => {
    Sound.init();
    const nextId = Math.min(CAMPAIGN_STAGES.length, state.defense.stageId + 1);
    startCampaignStage(nextId);
  });

  document.getElementById('victoryCampaignBtn').addEventListener('click', () => {
    Sound.init();
    openCampaignMap();
  });

  document.getElementById('drawerCampaignBtn').addEventListener('click', () => {
    Sound.init();
    openCampaignMap();
  });

  document.getElementById('homePlayAiBtn').addEventListener('click', () => {
    Sound.init();
    if (state.multiplayer) leaveMultiplayerToSolo();
    state.gameMode = 'skirmish';
    hideHomeOverlay();
    resetGame();
  });

  document.getElementById('homePlayMpBtn').addEventListener('click', () => {
    Sound.init();
    state.gameMode = 'skirmish';
    openMpModal(true);
  });

  // Animación interactiva al pulsar el logo de la espada o la escena de duelo (brillo + choque + chispas + sonido)
  const logoSword = document.getElementById('homeLogoSword');
  const clashStage = document.getElementById('homeClashStage');
  if (logoSword) {
    const triggerLogoShine = () => {
      Sound.init();
      Sound.play('gold');
      triggerHomeClash(true);
      logoSword.classList.remove('ts-logo-pop');
      void logoSword.offsetWidth;
      logoSword.classList.add('ts-logo-pop');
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

  // Ajustes en pantalla principal
  document.getElementById('homeSettingsBtn').addEventListener('click', openHomeSettings);
  document.getElementById('closeHomeSettingsBtn').addEventListener('click', closeHomeSettings);
  document.getElementById('homeSettingsModal').addEventListener('click', (e) => {
    if (e.target.id === 'homeSettingsModal') closeHomeSettings();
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
    updateHomeStarsBadge();
    syncSettingsUI();
    showToast(t('settings_reset_done'));
  });

  // HUD & Menú de ajustes
  document.getElementById('arenaBackBtn').addEventListener('click', () => {
    if (state.gameMode === 'defense') {
      openCampaignMap();
    } else {
      showHomeOverlay();
    }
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
  document.getElementById('homeMenuBtn').addEventListener('click', showHomeOverlay);
  document.getElementById('newBattleBtn').addEventListener('click', resetGame);
  document.getElementById('victoryHomeBtn').addEventListener('click', showHomeOverlay);

  // Popover de ficha de unidad (móvil)
  document.getElementById('mobileInfoBtn').addEventListener('click', () => {
    updateUnitInspector();
    document.getElementById('unitInfoPopover').classList.toggle('hidden');
  });
  document.getElementById('closeUnitInfoBtn').addEventListener('click', () => {
    document.getElementById('unitInfoPopover').classList.add('hidden');
  });

  // Modal Multijugador 1v1
  document.getElementById('mpBtn').addEventListener('click', () => openMpModal(false));
  document.getElementById('closeMpModalBtn').addEventListener('click', closeMpModal);
  document.getElementById('mpModal').addEventListener('click', (e) => {
    // Si se abrió desde Inicio y no está conectado, no permitir cerrar clicando fuera hacia la arena
    if (e.target.id === 'mpModal' && (!mpOpenedFromHome || net.connected)) {
      closeMpModal();
    }
  });
  document.getElementById('playMpBtn').addEventListener('click', closeMpModal);
  document.getElementById('createRoomBtn').addEventListener('click', () => {
    Sound.init();
    state.gameMode = 'skirmish';
    net.createRoom();
  });
  document.getElementById('joinRoomBtn').addEventListener('click', () => {
    Sound.init();
    state.gameMode = 'skirmish';
    const code = document.getElementById('joinCodeInput').value;
    net.joinRoom(code);
  });
  document.getElementById('joinCodeInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      Sound.init();
      state.gameMode = 'skirmish';
      net.joinRoom(e.target.value);
    }
  });
  document.getElementById('copyInviteBtn').addEventListener('click', async () => {
    if (!currentInviteUrl) return;
    try {
      await navigator.clipboard.writeText(currentInviteUrl);
      showToast(t('mp_toast_copied'));
    } catch (_) {
      showToast(t('mp_toast_code', { code: net.roomCode }));
    }
  });
  document.getElementById('cancelHostBtn').addEventListener('click', () => {
    leaveMultiplayerToSolo();
    closeMpModal();
  });
  document.getElementById('leaveRoomBtn').addEventListener('click', () => {
    leaveMultiplayerToSolo();
    closeMpModal();
  });

  // Atajos de teclado para PC
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    const isVisible = (id) => !document.getElementById(id).classList.contains('hidden');

    if (e.key === 'Escape') {
      closeMenuDrawer();
      closeMpModal();
      closeBuildingModal();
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
      if (UNIT_ORDER[idx]) selectUnit(UNIT_ORDER[idx]);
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

  // Desbloqueo global de audio al primer gesto (móvil/iOS)
  const unlockAudioOnce = () => {
    Sound.init();
    window.removeEventListener('pointerdown', unlockAudioOnce);
    window.removeEventListener('keydown', unlockAudioOnce);
  };
  window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
  window.addEventListener('keydown', unlockAudioOnce, { passive: true });

  // Barra rápida de acción sobre tropa (mover / quitar)
  document.getElementById('unitActionDeleteBtn').addEventListener('click', () => {
    if (selectedDeployedUnitId !== null) {
      deleteDeployedUnit(selectedDeployedUnitId);
      clearUnitSelectionAndDrag();
    }
  });
  document.getElementById('unitActionCloseBtn').addEventListener('click', clearUnitSelectionAndDrag);

  // Eventos táctiles y de ratón sobre el Canvas (desplegar, arrastrar para mover, quitar)
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('pointermove', (e) => {
    const pt = clientToWorld(e.clientX, e.clientY);
    state.pointerWorld.x = pt.x;
    state.pointerWorld.y = pt.y;
    state.pointerWorld.active = true;

    if (dragState && state.phase === 'prep') {
      const distPx = Math.hypot(e.clientX - dragState.startClientX, e.clientY - dragState.startClientY);
      if (!dragState.moved && distPx > 7) {
        dragState.moved = true;
        document.getElementById('unitActionBar').classList.add('hidden');
        const fightBtn = document.getElementById('fightBtn');
        if (fightBtn) fightBtn.classList.add('opacity-0', 'pointer-events-none');
        const u = state.units.find((unit) => unit.id === dragState.unitId);
        if (u) {
          document.getElementById('dragTrashLabel').textContent = t('drag_trash', { n: getUnitRefund(u) });
          document.getElementById('dragTrashZone').classList.remove('hidden');
        }
      }
      if (dragState.moved) {
        dragState.curX = pt.x;
        dragState.curY = pt.y;
        const rect = cachedCanvasRect || canvas.getBoundingClientRect();
        dragState.overTrash = (rect.bottom - e.clientY) < 62;
        if (state.gameMode === 'defense' && !dragState.overTrash) {
          const snapSlot = findNearestDefenseSlot(pt.x, pt.y, 48);
          dragState.targetSlot = snapSlot;
          dragState.targetSlotId = snapSlot ? snapSlot.id : null;
          dragState.valid = Boolean(snapSlot);
          if (snapSlot) {
            dragState.curX = snapSlot.x;
            dragState.curY = snapSlot.y;
          }
        } else {
          dragState.targetSlot = null;
          dragState.targetSlotId = null;
          dragState.valid = !dragState.overTrash && isValidDeploySpot(state.currentMap, pt.x, pt.y, getMyTeam());
        }
        const trashEl = document.getElementById('dragTrashZone');
        trashEl.classList.toggle('scale-110', dragState.overTrash);
        trashEl.classList.toggle('bg-rose-500', dragState.overTrash);
      }
    }
  });

  canvas.addEventListener('pointerleave', () => {
    state.pointerWorld.active = false;
  });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Sound.init();
    cachedCanvasRect = canvas.getBoundingClientRect();
    document.getElementById('unitInfoPopover').classList.add('hidden');
    if (state.phase === 'ended' || state.isPaused) return;

    const pt = clientToWorld(e.clientX, e.clientY);
    state.pointerWorld.x = pt.x;
    state.pointerWorld.y = pt.y;
    state.pointerWorld.active = true;

    if (state.phase === 'prep') {
      const ownUnit = findOwnUnitAt(pt.x, pt.y);
      if (ownUnit) {
        // Clic derecho en PC: quitar y reembolsar al instante
        if (e.button === 2) {
          deleteDeployedUnit(ownUnit.id);
          clearUnitSelectionAndDrag();
          return;
        }
        // Iniciar arrastre o toque rápido sobre tropa propia
        dragState = {
          unitId: ownUnit.id,
          origX: ownUnit.x,
          origY: ownUnit.y,
          curX: ownUnit.x,
          curY: ownUnit.y,
          startClientX: e.clientX,
          startClientY: e.clientY,
          moved: false,
          valid: true,
          overTrash: false
        };
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        return;
      }
      clearUnitSelectionAndDrag();
    }

    if (e.button === 2) return;
    tryDeployAt(pt.x, pt.y);
  });

  const finishDrag = (e) => {
    if (!dragState) return;
    const ds = dragState;
    dragState = null;
    const trashEl = document.getElementById('dragTrashZone');
    trashEl.classList.add('hidden');
    trashEl.classList.remove('scale-110', 'bg-rose-500');
    try { if (e && e.pointerId !== undefined) canvas.releasePointerCapture(e.pointerId); } catch (_) {}

    if (state.phase !== 'prep') {
      clearUnitSelectionAndDrag();
      return;
    }

    if (ds.moved) {
      const fightBtn = document.getElementById('fightBtn');
      if (fightBtn) fightBtn.classList.remove('opacity-0', 'pointer-events-none');
      if (ds.overTrash) {
        deleteDeployedUnit(ds.unitId);
      } else if (ds.valid) {
        moveDeployedUnit(ds.unitId, ds.curX, ds.curY, ds.targetSlot || null);
      } else {
        showToast(state.gameMode === 'defense' ? t('toast_drop_pad') : t('toast_invalid_move'));
      }
    } else {
      // Toque corto sobre una tropa propia: mostrar barra rápida para quitarla
      const u = state.units.find((unit) => unit.id === ds.unitId && unit.team === getMyTeam() && unit.hp > 0);
      if (u) showUnitActionBar(u);
    }
  };
  canvas.addEventListener('pointerup', finishDrag);
  canvas.addEventListener('pointercancel', finishDrag);

  window.addEventListener('resize', resizeCanvas);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resizeCanvas);
  }
}

// =========================================================================
// BUCLE PRINCIPAL
// =========================================================================
const simCallbacks = {
  onHudChange: updateHUD,
  onSynergiesChange: renderSynergyBadges,
  onWaveCleared: (clearedWave, rewardGold) => {
    showPerkModal(clearedWave, rewardGold);
  },
  onVictory: (winner) => {
    showVictoryBanner(winner);
    sendSnapshotNow();
  },
  onSound: (soundType) => {
    if (net.role === 'host' && net.connected) {
      const now = performance.now();
      if (lastNetSfxTime[soundType] && (now - lastNetSfxTime[soundType]) < 60) return;
      lastNetSfxTime[soundType] = now;
      net.send({ type: 'sfx', sound: soundType });
    }
  }
};

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  // Ahorrar CPU y batería cuando la pestaña está en segundo plano
  if (document.hidden) {
    requestAnimationFrame(gameLoop);
    return;
  }

  const campaignOverlay = document.getElementById('campaignOverlay');
  const inCampaign = campaignOverlay && !campaignOverlay.classList.contains('hidden');
  const homeOverlay = document.getElementById('homeOverlay');
  const inHome = homeOverlay && !homeOverlay.classList.contains('hidden');

  if (net.role !== 'guest') {
    if (!inCampaign && !inHome) {
      updateSimulation(state, dt, simCallbacks);
    }

    if (net.role === 'host' && net.connected) {
      snapshotAccum += dt;
      if (snapshotAccum >= 0.05) {
        snapshotAccum = 0;
        sendSnapshotNow();
      }
    }
  } else {
    state.animTime = (state.animTime || 0) + dt;
    // Expirar marcas locales invalidX del invitado
    for (let i = state.effects.length - 1; i >= 0; i--) {
      if (state.effects[i].type === 'invalidX') {
        state.effects[i].life -= dt;
        if (state.effects[i].life <= 0) state.effects.splice(i, 1);
      }
    }
  }

  if (inCampaign) {
    renderCampaignBackdrop(
      document.getElementById('campaignCanvas'),
      campaignUnlockedCache,
      timestamp / 1000
    );
  } else if (inHome) {
    renderHomeScene(ctx, canvas, timestamp / 1000, dt);
    renderHomeClash(document.getElementById('homeClashCanvas'), timestamp / 1000, dt);
  } else {
    renderGame(ctx, canvas, viewport, state, {
      viewerTeam: getMyTeam(),
      isMultiplayer: state.multiplayer,
      dragPreview: dragState && dragState.moved ? {
        unitId: dragState.unitId,
        x: dragState.curX,
        y: dragState.curY,
        valid: dragState.valid,
        overTrash: dragState.overTrash,
        targetSlotId: dragState.targetSlotId || null
      } : null
    });
  }

  requestAnimationFrame(gameLoop);
}

function checkAutoJoinFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const room = params.get('room');
  if (room && room.trim().length === 4) {
    const cleanCode = room.trim().toUpperCase();
    document.getElementById('joinCodeInput').value = cleanCode;
    openMpModal(true);
    net.joinRoom(cleanCode);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  state.gameSpeed = loadSavedSpeed();
  preloadAllSprites();
  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');
  applyI18nToDom();
  buildUnitButtons();
  updateUnitInspector();
  renderSynergyBadges();
  resizeCanvas();
  setupEvents();
  syncMapSelectors(state.currentMap);
  updateMpButton();
  updateHUD();
  syncSettingsUI();
  updateHomeStarsBadge();
  checkAutoJoinFromUrl();
  requestAnimationFrame(gameLoop);
});
