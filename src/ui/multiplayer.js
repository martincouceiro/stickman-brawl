// =========================================================================
// 1v1 MULTIPLAYER (PEERJS) CONTROLLER & MODAL UI
// =========================================================================
import {
  getMaxUnitsPerTeam,
  UNIT_TYPES,
  UNIT_ORDER
} from '../core/config.js';
import { Sound } from '../systems/sound.js';
import { isValidDeploySpot, isInsideHill } from '../core/terrain.js';
import { resetMatchState } from '../core/state.js';
import { spawnUnit, recalculateSynergies } from '../core/simulation.js';
import {
  NetworkManager,
  serializeSnapshot,
  applySnapshot
} from '../systems/network.js';
import { t } from '../systems/i18n.js';

export function createMultiplayerController(deps) {
  const {
    state,
    getUnitRefund,
    renderSynergyBadges,
    buildUnitButtons,
    updateUnitInspector,
    updateHUD,
    showToast,
    showVictoryBanner,
    syncMapSelectors,
    syncSettingsUI,
    hideHomeOverlay,
    showHomeOverlay,
    closeMenuDrawer,
    resetGame,
    transitionScreen = (fn) => fn()
  } = deps;

  let currentInviteUrl = '';
  let lastVictoryPhase = false;
  let mpOpenedFromHome = false;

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
      if (closeIcon) closeIcon.src = './assets/ui/controls/icon_close.png';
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
      const unitCap = getMaxUnitsPerTeam(state);
      const redCount = state.units.filter((u) => u.team === 'red' && u.hp > 0).length;
      if (redCount >= unitCap) {
        net.send({ type: 'toast', key: 'toast_unit_cap', vars: { n: unitCap } });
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
    // Use High ('H') error correction so the center emblem stays 100% scannable
    const qr = window.qrcode(0, 'H');
    qr.addData(url);
    qr.make();

    const n = qr.getModuleCount();
    const quiet = 2;
    const total = n + quiet * 2;

    const isFinder = (r, c) =>
      (r < 7 && c < 7) ||
      (r < 7 && c >= n - 7) ||
      (r >= n - 7 && c < 7);

    // Clear a small circular center zone for the emblem (safe under EC level H)
    const center = (n - 1) / 2;
    const badgeRadius = Math.max(2.6, n * 0.14);
    const isCenterBadge = (r, c) => Math.hypot(r - center, c - center) <= badgeRadius;

    const dots = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!qr.isDark(r, c) || isFinder(r, c) || isCenterBadge(r, c)) continue;
        const x = c + quiet + 0.5;
        const y = r + quiet + 0.5;
        dots.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="0.44"/>`);
      }
    }

    const drawFinder = (ox, oy) => {
      const x = ox + quiet;
      const y = oy + quiet;
      return `
        <rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.6" fill="none" stroke="#111111" stroke-width="1"/>
        <rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9" fill="#111111"/>
      `;
    };

    const badgePx = Math.round(164 * (badgeRadius * 2 / total));
    const iconPx = Math.max(18, Math.round(badgePx * 0.68));

    container.innerHTML = `
      <div class="relative inline-flex items-center justify-center" style="width:164px;height:164px;">
        <svg viewBox="0 0 ${total} ${total}" width="164" height="164" role="img" aria-label="QR">
          <rect width="${total}" height="${total}" rx="2.2" fill="#ffffff"/>
          <g fill="#111111">${dots.join('')}</g>
          ${drawFinder(0, 0)}
          ${drawFinder(n - 7, 0)}
          ${drawFinder(0, n - 7)}
        </svg>
        <div class="pointer-events-none absolute flex items-center justify-center rounded-full bg-white border-2 border-[#111111]/20 shadow-sm"
             style="width:${badgePx}px;height:${badgePx}px;">
          <img src="./assets/ui/icons/battle_gear.png" alt="" class="ui-icon" style="width:${iconPx}px;height:${iconPx}px;">
        </div>
      </div>
    `;
  }

  function showMpView(view) {
    document.getElementById('mpSetupView').classList.toggle('hidden', view !== 'setup');
    document.getElementById('mpHostWaitView').classList.toggle('hidden', view !== 'hostWait');
    document.getElementById('mpConnectedView').classList.toggle('hidden', view !== 'connected');
    if (view !== 'setup') {
      document.getElementById('mpErrorMsg').classList.add('hidden');
    }
  }

  function openMpModal(fromHome = false) {
    closeMenuDrawer();
    mpOpenedFromHome = Boolean(fromHome);
    const closeIcon = document.getElementById('closeMpModalIcon');
    if (closeIcon) {
      closeIcon.src = (mpOpenedFromHome && !net.connected)
        ? './assets/ui/controls/icon_back.png'
        : './assets/ui/controls/icon_close.png';
    }
    document.getElementById('mpModal').classList.remove('hidden');
    if (net.connected) showMpView('connected');
    else if (net.role === 'host') showMpView('hostWait');
    else showMpView('setup');
  }

  function isInHostWaitView() {
    const el = document.getElementById('mpHostWaitView');
    return Boolean(el && !el.classList.contains('hidden') && !net.connected);
  }

  function returnToMpSetup() {
    if (net.role !== 'local') leaveMultiplayerToSolo();
    else showMpView('setup');
  }

  function closeMpModal() {
    // If currently waiting in a created room, Back returns to the Setup view (Crear Sala / Unirse)
    if (isInHostWaitView()) {
      returnToMpSetup();
      return;
    }
    const returningHome = mpOpenedFromHome && !net.connected;
    const doClose = () => {
      document.getElementById('mpModal').classList.add('hidden');
      if (returningHome) {
        if (net.role !== 'local') leaveMultiplayerToSolo();
        mpOpenedFromHome = false;
        if (document.getElementById('homeOverlay').classList.contains('hidden')) {
          showHomeOverlay();
        }
      }
    };
    if (returningHome) {
      transitionScreen(doClose);
    } else {
      doClose();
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

  function bindEvents() {
    document.getElementById('homePlayMpBtn').addEventListener('click', () => {
      Sound.init();
      transitionScreen(() => {
        state.gameMode = 'skirmish';
        openMpModal(true);
      });
    });
    document.getElementById('mpBtn').addEventListener('click', () => openMpModal(false));
    document.getElementById('closeMpModalBtn').addEventListener('click', closeMpModal);
    document.getElementById('mpModal').addEventListener('click', (e) => {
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
    document.getElementById('leaveRoomBtn').addEventListener('click', () => {
      leaveMultiplayerToSolo();
      closeMpModal();
    });
  }

  return {
    net,
    getMyTeam,
    getMyGold,
    sendSnapshotNow,
    checkBothReadyAndStart,
    leaveMultiplayerToSolo,
    openMpModal,
    closeMpModal,
    updateMpButton,
    checkAutoJoinFromUrl,
    resetVictoryFlag: () => { lastVictoryPhase = false; },
    bindEvents
  };
}
