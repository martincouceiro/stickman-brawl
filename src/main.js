import {
  WORLD_W,
  WORLD_H,
  MAX_UNITS_PER_TEAM,
  MAPS,
  UNIT_TYPES,
  UNIT_ORDER,
  SYNERGY_INFO
} from './config.js';
import { Sound } from './sound.js';
import { isValidDeploySpot } from './terrain.js';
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

const state = createInitialState();
const viewport = { scale: 1, offsetX: 0, offsetY: 0 };

let canvas;
let ctx;
let lastTime = 0;
let snapshotAccum = 0;
let currentInviteUrl = '';
let lastVictoryPhase = false;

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
    state.sandboxMode = false;
    document.getElementById('sandboxBtn').classList.replace('bg-purple-600', 'bg-slate-700');
    document.getElementById('sandboxHint').classList.add('hidden');

    if (role === 'host') {
      resetMatchState(state);
      recalculateSynergies(state, renderSynergyBadges);
      sendSnapshotNow();
    }

    const teamLabel = role === 'host' ? '🔵 Equipo Azul (Anfitrión)' : '🔴 Equipo Rojo (Invitado)';
    document.getElementById('mpConnectedInfo').textContent = `Sala ${code} · ${teamLabel}`;
    showMpView('connected');
    updateMpButton();
    updateHUD();
    showToast(`🌐 Conectado a sala ${code}`);
  },

  onMessage(msg) {
    if (!msg || !msg.type) return;

    if (net.role === 'host') {
      handleHostIncoming(msg);
    } else if (net.role === 'guest') {
      handleGuestIncoming(msg);
    }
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
    errEl.textContent = message;
    errEl.classList.remove('hidden');
    showMpView('setup');
    updateMpButton();
  }
});

function getMyTeam() {
  return net.myTeam; // 'blue' in local/host, 'red' in guest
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
    const def = UNIT_TYPES[unitType];
    if (!def) return;
    if (!isValidDeploySpot(state.currentMap, x, y, 'red')) {
      net.send({ type: 'toast', text: 'Zona de despliegue no válida' });
      return;
    }
    const redCount = state.units.filter((u) => u.team === 'red' && u.hp > 0).length;
    if (redCount >= MAX_UNITS_PER_TEAM) {
      net.send({ type: 'toast', text: `Límite de ${MAX_UNITS_PER_TEAM} unidades alcanzado` });
      return;
    }
    if (state.redGold < def.cost) {
      net.send({ type: 'toast', text: '¡No tienes suficiente oro!' });
      return;
    }
    state.redGold -= def.cost;
    spawnUnit(state, unitType, 'red', x, y);
    recalculateSynergies(state, renderSynergyBadges);
    net.send({ type: 'sfx', sound: 'spawn' });
    updateHUD();
    sendSnapshotNow();
  } else if (msg.type === 'ready') {
    if (state.phase !== 'prep') return;
    const redCount = state.units.filter((u) => u.team === 'red').length;
    if (redCount === 0) {
      net.send({ type: 'toast', text: '¡Despliega al menos una unidad antes!' });
      return;
    }
    state.ready.red = !state.ready.red;
    checkBothReadyAndStart();
    updateHUD();
    sendSnapshotNow();
  } else if (msg.type === 'rematch') {
    resetGame();
  }
}

function handleGuestIncoming(msg) {
  if (msg.type === 'snapshot') {
    const prevMap = state.currentMap;
    applySnapshot(state, msg.data);

    if (prevMap !== state.currentMap) {
      document.getElementById('mapSelect').value = state.currentMap;
      document.getElementById('mapLegend').textContent = MAPS[state.currentMap].legend;
    }

    document.getElementById('pauseOverlay').classList.toggle('hidden', !state.isPaused);
    document.getElementById('speedBtn').textContent = `${state.gameSpeed}x`;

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
    showToast(msg.text);
  }
}

function checkBothReadyAndStart() {
  if (state.phase !== 'prep') return;
  if (state.ready.blue && state.ready.red) {
    state.phase = 'battle';
    recalculateSynergies(state, renderSynergyBadges);
    updateHUD();
    showToast('⚔️ ¡Ambos listos! ¡A la carga!');
    net.send({ type: 'toast', text: '⚔️ ¡Ambos listos! ¡A la carga!' });
    sendSnapshotNow();
  }
}

function leaveMultiplayerToSolo() {
  net.disconnect(true);
  state.multiplayer = false;
  lastVictoryPhase = false;
  showMpView('setup');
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

function openMpModal() {
  document.getElementById('mpModal').classList.remove('hidden');
  if (net.connected) showMpView('connected');
  else if (net.role === 'host') showMpView('hostWait');
  else showMpView('setup');
}

function closeMpModal() {
  document.getElementById('mpModal').classList.add('hidden');
}

function updateMpButton() {
  const btn = document.getElementById('mpBtn');
  if (net.connected) {
    btn.textContent = `🟢 ${net.roomCode}`;
    btn.className = 'btn-game text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-600 text-white border border-emerald-400 shrink-0';
  } else if (net.role === 'host') {
    btn.textContent = `⏳ ${net.roomCode}`;
    btn.className = 'btn-game text-[11px] font-bold px-2 py-0.5 rounded-lg bg-amber-600 text-white border border-amber-400 shrink-0';
  } else {
    btn.textContent = '🌐 1v1';
    btn.className = 'btn-game text-[11px] font-bold px-2 py-0.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400 shrink-0';
  }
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
  if (activeKeys.length === 0) {
    bar.innerHTML =
      '<span class="text-[11px] text-amber-900/60 italic">Elige unidad abajo y toca tu zona inferior para desplegar.</span>';
    return;
  }
  bar.innerHTML = activeKeys
    .map((k) => {
      const info = SYNERGY_INFO[k];
      return `<span class="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm ${info.color}">✨ ${info.name}: ${info.desc}</span>`;
    })
    .join('');
}

function updateUnitButtonStyles() {
  const selDef = UNIT_TYPES[state.selectedUnitType];
  const synergyPeers = selDef ? selDef.synergiesWith : [];
  const gold = getMyGold();

  UNIT_ORDER.forEach((typeId) => {
    const btn = document.getElementById(`btn-unit-${typeId}`);
    if (!btn) return;
    btn.classList.remove('unit-selected', 'unit-synergy-hint');

    if (typeId === state.selectedUnitType) {
      btn.classList.add('unit-selected');
    } else if (synergyPeers.includes(typeId)) {
      btn.classList.add('unit-synergy-hint');
    }

    const canAfford = (!state.multiplayer && state.sandboxMode) || gold >= UNIT_TYPES[typeId].cost;
    btn.disabled = !canAfford || state.phase === 'ended';
  });
}

function updateHUD() {
  const myTeam = getMyTeam();
  const isGuest = net.role === 'guest';
  const myGold = getMyGold();

  document.getElementById('myGoldDisplay').textContent =
    !state.multiplayer && state.sandboxMode ? '∞' : Math.floor(myGold);
  document.getElementById('myTeamDot').textContent = myTeam === 'red' ? '🔴' : '🔵';

  const myCount = state.units.filter((u) => u.team === myTeam && u.hp > 0).length;
  const capEl = document.getElementById('myCapDisplay');
  capEl.textContent = `${myCount}/${MAX_UNITS_PER_TEAM}`;
  capEl.className = `font-game text-xs leading-none ${myTeam === 'red' ? 'text-rose-300' : 'text-sky-300'}`;

  document.getElementById('blueBannerHp').textContent = Math.ceil(state.banners.blue.hp);
  document.getElementById('redBannerHp').textContent = Math.ceil(state.banners.red.hp);

  const fightBtn = document.getElementById('fightBtn');
  const phaseBadge = document.getElementById('phaseBadge');
  const mapSelect = document.getElementById('mapSelect');
  const mapLegend = document.getElementById('mapLegend');
  const sandboxBtn = document.getElementById('sandboxBtn');
  const speedBtn = document.getElementById('speedBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const resetBtn = document.getElementById('resetBtn');
  const mpStatusBanner = document.getElementById('mpStatusBanner');

  sandboxBtn.disabled = state.multiplayer;
  speedBtn.disabled = isGuest;
  pauseBtn.disabled = isGuest;
  resetBtn.disabled = isGuest;

  if (state.phase === 'prep') {
    fightBtn.classList.remove('hidden');
    phaseBadge.classList.add('hidden');
    mapSelect.disabled = isGuest;
    mapLegend.classList.remove('hidden');

    if (state.multiplayer) {
      const amIReady = state.ready[myTeam];
      const isRivalReady = state.ready[myTeam === 'blue' ? 'red' : 'blue'];
      fightBtn.textContent = amIReady ? '⏳ Listo ✓' : '✅ ¡Listo!';
      mpStatusBanner.classList.remove('hidden');
      mpStatusBanner.textContent = isRivalReady
        ? '🌐 Rival listo · Pulsa ✅ ¡Listo! para empezar'
        : '🌐 1v1 · Preparación a ciegas (tus tropas están ocultas)';
    } else {
      fightBtn.textContent = '⚔️ ¡PELEAR!';
      mpStatusBanner.classList.add('hidden');
    }
  } else {
    fightBtn.classList.add('hidden');
    phaseBadge.classList.remove('hidden');
    phaseBadge.textContent = state.phase === 'battle' ? 'Combate' : 'Fin';
    mapSelect.disabled = true;
    mapLegend.classList.add('hidden');
    mpStatusBanner.classList.add('hidden');
  }

  updateUnitButtonStyles();
}

function showVictoryBanner(winner) {
  const overlay = document.getElementById('victoryOverlay');
  const title = document.getElementById('victoryTitle');
  const sub = document.getElementById('victorySubtitle');
  const icon = document.getElementById('victoryIcon');
  const iWon = winner === getMyTeam();

  if (iWon) {
    icon.textContent = '🏆';
    title.textContent = winner === 'blue' ? '¡Victoria Azul!' : '¡Victoria Roja!';
    title.className = `font-game text-2xl mb-1 ${winner === 'blue' ? 'text-blue-600' : 'text-red-600'}`;
    sub.textContent = 'Has derribado el estandarte rival.';
  } else {
    icon.textContent = '💀';
    title.textContent = '¡Derrota!';
    title.className = 'font-game text-2xl text-red-600 mb-1';
    sub.textContent = 'El rival ha destruido tu estandarte.';
  }
  overlay.classList.remove('hidden');
}

function buildUnitButtons() {
  const container = document.getElementById('unitButtons');
  container.innerHTML = '';
  UNIT_ORDER.forEach((typeId) => {
    const u = UNIT_TYPES[typeId];
    const btn = document.createElement('button');
    btn.id = `btn-unit-${typeId}`;
    btn.addEventListener('click', () => selectUnit(typeId));
    btn.className =
      'btn-game shrink-0 flex flex-col items-center justify-between bg-[#3b3836] hover:bg-[#4a4643] border-2 border-[#5c5652] rounded-xl px-2 py-1 min-w-[64px] sm:min-w-[76px] text-white';
    btn.innerHTML = `
      <div class="flex items-center justify-between w-full gap-1">
        <span class="text-sm sm:text-base leading-none">${u.icon}</span>
        <span class="font-game text-[10px] px-1 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 leading-none">${u.cost}🪙</span>
      </div>
      <span class="font-game text-[10px] sm:text-[11px] leading-tight mt-0.5">${u.name}</span>
      <span class="text-[8px] text-slate-300 leading-none mt-0.5">${u.desc}</span>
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
  state.selectedUnitType = typeId;
  updateUnitButtonStyles();
}

function tryDeployAt(wx, wy) {
  const myTeam = getMyTeam();

  // Si es Invitado en 1v1, enviar orden al Anfitrión
  if (net.role === 'guest') {
    if (!isValidDeploySpot(state.currentMap, wx, wy, 'red')) {
      state.effects.push({ type: 'invalidX', x: wx, y: wy, life: 0.45, maxLife: 0.45 });
      Sound.play('invalid');
      return;
    }
    const def = UNIT_TYPES[state.selectedUnitType];
    if (state.redGold < def.cost) {
      showToast('¡No tienes suficiente oro!');
      return;
    }
    net.send({ type: 'deploy', unitType: state.selectedUnitType, x: wx, y: wy });
    return;
  }

  // Modo Local o Anfitrión (Azul)
  let team = null;
  if (isValidDeploySpot(state.currentMap, wx, wy, myTeam)) {
    team = myTeam;
  } else if (!state.multiplayer && state.sandboxMode && isValidDeploySpot(state.currentMap, wx, wy, 'red')) {
    team = 'red';
  } else {
    state.effects.push({ type: 'invalidX', x: wx, y: wy, life: 0.45, maxLife: 0.45 });
    Sound.play('invalid');
    return;
  }

  const teamCount = state.units.filter((u) => u.team === team && u.hp > 0).length;
  if (teamCount >= MAX_UNITS_PER_TEAM) {
    showToast(`Límite de ${MAX_UNITS_PER_TEAM} unidades alcanzado`);
    return;
  }

  const def = UNIT_TYPES[state.selectedUnitType];
  if (state.multiplayer || !state.sandboxMode) {
    if (state.blueGold < def.cost) {
      showToast('¡No tienes suficiente oro!');
      return;
    }
    state.blueGold -= def.cost;
  }

  spawnUnit(state, state.selectedUnitType, team, wx, wy);
  Sound.play('spawn');
  recalculateSynergies(state, renderSynergyBadges);
  updateHUD();
  sendSnapshotNow();
}

function changeMap(mapKey) {
  if (net.role === 'guest') return;
  if (state.phase !== 'prep') {
    document.getElementById('mapSelect').value = state.currentMap;
    showToast('Cambia de mapa en fase de Preparación');
    return;
  }
  state.currentMap = mapKey;
  document.getElementById('mapLegend').textContent = MAPS[state.currentMap].legend;
  resetGame();
}

function toggleSpeed() {
  if (net.role === 'guest') return;
  state.gameSpeed = state.gameSpeed === 1 ? 2 : 1;
  const btn = document.getElementById('speedBtn');
  btn.textContent = `${state.gameSpeed}x`;
  btn.classList.toggle('bg-amber-600', state.gameSpeed === 2);
  btn.classList.toggle('bg-slate-700', state.gameSpeed === 1);
  sendSnapshotNow();
}

function togglePause() {
  if (net.role === 'guest' || state.phase === 'ended') return;
  state.isPaused = !state.isPaused;
  document.getElementById('pauseBtn').textContent = state.isPaused ? '▶️' : '⏸️';
  document.getElementById('pauseOverlay').classList.toggle('hidden', !state.isPaused);
  sendSnapshotNow();
}

function toggleMute() {
  Sound.muted = !Sound.muted;
  document.getElementById('muteBtn').textContent = Sound.muted ? '🔇' : '🔊';
}

function toggleSandbox() {
  if (state.multiplayer) return;
  state.sandboxMode = !state.sandboxMode;
  const btn = document.getElementById('sandboxBtn');
  const hint = document.getElementById('sandboxHint');
  if (state.sandboxMode) {
    btn.classList.replace('bg-slate-700', 'bg-purple-600');
    hint.classList.remove('hidden');
    showToast('Modo Pruebas ON: Oro infinito');
  } else {
    btn.classList.replace('bg-purple-600', 'bg-slate-700');
    hint.classList.add('hidden');
  }
  updateHUD();
}

function startBattleOrReady() {
  if (state.phase !== 'prep') return;
  Sound.init();

  if (state.multiplayer) {
    if (net.role === 'guest') {
      net.send({ type: 'ready' });
      return;
    }
    const blueCount = state.units.filter((u) => u.team === 'blue').length;
    if (blueCount === 0) {
      showToast('¡Despliega al menos una unidad azul abajo!');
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
    showToast('¡Despliega al menos una unidad azul abajo!');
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
  showToast('⚔️ ¡A la carga!');
}

function resetGame() {
  if (net.role === 'guest') {
    net.send({ type: 'rematch' });
    showToast('Solicitando nueva batalla...');
    return;
  }
  resetMatchState(state);
  lastVictoryPhase = false;
  document.getElementById('pauseBtn').textContent = '⏸️';
  document.getElementById('pauseOverlay').classList.add('hidden');
  document.getElementById('victoryOverlay').classList.add('hidden');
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
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const scaleX = rect.width / WORLD_W;
  const scaleY = rect.height / WORLD_H;
  viewport.scale = Math.min(scaleX, scaleY);
  viewport.offsetX = (rect.width - WORLD_W * viewport.scale) / 2;
  viewport.offsetY = (rect.height - WORLD_H * viewport.scale) / 2;
}

function clientToWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const sx = (clientX - rect.left - viewport.offsetX) / viewport.scale;
  const sy = (clientY - rect.top - viewport.offsetY) / viewport.scale;
  // Si somos Invitado (Rojo), la cámara está girada 180°, así que invertimos al mundo real
  if (getMyTeam() === 'red') {
    return { x: WORLD_W - sx, y: WORLD_H - sy };
  }
  return { x: sx, y: sy };
}

function setupEvents() {
  document.getElementById('fightBtn').addEventListener('click', startBattleOrReady);
  document.getElementById('mapSelect').addEventListener('change', (e) => changeMap(e.target.value));
  document.getElementById('sandboxBtn').addEventListener('click', toggleSandbox);
  document.getElementById('speedBtn').addEventListener('click', toggleSpeed);
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('muteBtn').addEventListener('click', toggleMute);
  document.getElementById('resetBtn').addEventListener('click', resetGame);
  document.getElementById('newBattleBtn').addEventListener('click', resetGame);

  // Modal Multijugador 1v1
  document.getElementById('mpBtn').addEventListener('click', openMpModal);
  document.getElementById('closeMpModalBtn').addEventListener('click', closeMpModal);
  document.getElementById('playMpBtn').addEventListener('click', closeMpModal);
  document.getElementById('createRoomBtn').addEventListener('click', () => {
    Sound.init();
    net.createRoom();
  });
  document.getElementById('joinRoomBtn').addEventListener('click', () => {
    Sound.init();
    const code = document.getElementById('joinCodeInput').value;
    net.joinRoom(code);
  });
  document.getElementById('joinCodeInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      Sound.init();
      net.joinRoom(e.target.value);
    }
  });
  document.getElementById('copyInviteBtn').addEventListener('click', async () => {
    if (!currentInviteUrl) return;
    try {
      await navigator.clipboard.writeText(currentInviteUrl);
      showToast('📋 Enlace copiado');
    } catch (_) {
      showToast(`Código: ${net.roomCode}`);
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

  canvas.addEventListener('pointermove', (e) => {
    const pt = clientToWorld(e.clientX, e.clientY);
    state.pointerWorld.x = pt.x;
    state.pointerWorld.y = pt.y;
    state.pointerWorld.active = true;
  });

  canvas.addEventListener('pointerleave', () => {
    state.pointerWorld.active = false;
  });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    Sound.init();
    if (state.phase === 'ended' || state.isPaused) return;

    const pt = clientToWorld(e.clientX, e.clientY);
    state.pointerWorld.x = pt.x;
    state.pointerWorld.y = pt.y;
    state.pointerWorld.active = true;

    tryDeployAt(pt.x, pt.y);
  });

  window.addEventListener('resize', resizeCanvas);
}

// =========================================================================
// BUCLE PRINCIPAL
// =========================================================================
const simCallbacks = {
  onHudChange: updateHUD,
  onSynergiesChange: renderSynergyBadges,
  onVictory: (winner) => {
    showVictoryBanner(winner);
    sendSnapshotNow();
  },
  onSound: (soundType) => {
    if (net.role === 'host' && net.connected) {
      net.send({ type: 'sfx', sound: soundType });
    }
  }
};

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  // Solo el Anfitrión (o modo Solo) ejecuta la simulación
  if (net.role !== 'guest') {
    updateSimulation(state, dt, simCallbacks);

    if (net.role === 'host' && net.connected) {
      snapshotAccum += dt;
      if (snapshotAccum >= 0.05) {
        snapshotAccum = 0;
        sendSnapshotNow();
      }
    }
  }

  renderGame(ctx, canvas, viewport, state, {
    viewerTeam: getMyTeam(),
    isMultiplayer: state.multiplayer
  });

  requestAnimationFrame(gameLoop);
}

function checkAutoJoinFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const room = params.get('room');
  if (room && room.trim().length === 4) {
    const cleanCode = room.trim().toUpperCase();
    document.getElementById('joinCodeInput').value = cleanCode;
    openMpModal();
    net.joinRoom(cleanCode);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');
  buildUnitButtons();
  resizeCanvas();
  setupEvents();
  updateHUD();
  checkAutoJoinFromUrl();
  requestAnimationFrame(gameLoop);
});
