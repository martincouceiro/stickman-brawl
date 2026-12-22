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

const state = createInitialState();
const viewport = { scale: 1, offsetX: 0, offsetY: 0 };

let canvas;
let ctx;
let lastTime = 0;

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
  const blueSyn = state.activeSynergies.blue;
  const activeKeys = Object.keys(blueSyn).filter((k) => blueSyn[k]);
  if (activeKeys.length === 0) {
    bar.innerHTML =
      '<span class="text-[11px] text-amber-900/60 italic">Elige unidad abajo y toca tu zona azul para desplegar.</span>';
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

  UNIT_ORDER.forEach((typeId) => {
    const btn = document.getElementById(`btn-unit-${typeId}`);
    if (!btn) return;
    btn.classList.remove('unit-selected', 'unit-synergy-hint');

    if (typeId === state.selectedUnitType) {
      btn.classList.add('unit-selected');
    } else if (synergyPeers.includes(typeId)) {
      btn.classList.add('unit-synergy-hint');
    }

    const canAfford = state.sandboxMode || state.blueGold >= UNIT_TYPES[typeId].cost;
    btn.disabled = !canAfford || state.phase === 'ended';
  });
}

function updateHUD() {
  document.getElementById('blueGoldDisplay').textContent = state.sandboxMode
    ? '∞'
    : Math.floor(state.blueGold);
  const bCount = state.units.filter((u) => u.team === 'blue' && u.hp > 0).length;
  document.getElementById('blueCapDisplay').textContent = `${bCount}/${MAX_UNITS_PER_TEAM}`;
  document.getElementById('blueBannerHp').textContent = Math.ceil(state.banners.blue.hp);
  document.getElementById('redBannerHp').textContent = Math.ceil(state.banners.red.hp);

  const fightBtn = document.getElementById('fightBtn');
  const phaseBadge = document.getElementById('phaseBadge');
  const mapSelect = document.getElementById('mapSelect');
  const mapLegend = document.getElementById('mapLegend');

  if (state.phase === 'prep') {
    fightBtn.classList.remove('hidden');
    phaseBadge.classList.add('hidden');
    mapSelect.disabled = false;
    mapLegend.classList.remove('hidden');
  } else {
    fightBtn.classList.add('hidden');
    phaseBadge.classList.remove('hidden');
    phaseBadge.textContent = state.phase === 'battle' ? 'Combate' : 'Fin';
    mapSelect.disabled = true;
    mapLegend.classList.add('hidden');
  }

  updateUnitButtonStyles();
}

function showVictoryBanner(winner) {
  const overlay = document.getElementById('victoryOverlay');
  const title = document.getElementById('victoryTitle');
  const sub = document.getElementById('victorySubtitle');
  const icon = document.getElementById('victoryIcon');

  if (winner === 'blue') {
    icon.textContent = '🏆';
    title.textContent = '¡Victoria Azul!';
    title.className = 'font-game text-2xl text-blue-600 mb-1';
    sub.textContent = 'Has derribado el estandarte rojo.';
  } else {
    icon.textContent = '💀';
    title.textContent = '¡Derrota!';
    title.className = 'font-game text-2xl text-red-600 mb-1';
    sub.textContent = 'El ejército rojo ha destruido tu estandarte.';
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
  let team = null;
  if (isValidDeploySpot(state.currentMap, wx, wy, 'blue')) {
    team = 'blue';
  } else if (state.sandboxMode && isValidDeploySpot(state.currentMap, wx, wy, 'red')) {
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
  if (!state.sandboxMode) {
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
}

function changeMap(mapKey) {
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
  state.gameSpeed = state.gameSpeed === 1 ? 2 : 1;
  const btn = document.getElementById('speedBtn');
  btn.textContent = `${state.gameSpeed}x`;
  btn.classList.toggle('bg-amber-600', state.gameSpeed === 2);
  btn.classList.toggle('bg-slate-700', state.gameSpeed === 1);
}

function togglePause() {
  if (state.phase === 'ended') return;
  state.isPaused = !state.isPaused;
  document.getElementById('pauseBtn').textContent = state.isPaused ? '▶️' : '⏸️';
  document.getElementById('pauseOverlay').classList.toggle('hidden', !state.isPaused);
}

function toggleMute() {
  Sound.muted = !Sound.muted;
  document.getElementById('muteBtn').textContent = Sound.muted ? '🔇' : '🔊';
}

function toggleSandbox() {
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

function startBattle() {
  if (state.phase !== 'prep') return;
  Sound.init();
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
  resetMatchState(state);
  document.getElementById('pauseBtn').textContent = '⏸️';
  document.getElementById('pauseOverlay').classList.add('hidden');
  document.getElementById('victoryOverlay').classList.add('hidden');
  recalculateSynergies(state, renderSynergyBadges);
  updateHUD();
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
  return {
    x: (clientX - rect.left - viewport.offsetX) / viewport.scale,
    y: (clientY - rect.top - viewport.offsetY) / viewport.scale
  };
}

function setupEvents() {
  document.getElementById('fightBtn').addEventListener('click', startBattle);
  document.getElementById('mapSelect').addEventListener('change', (e) => changeMap(e.target.value));
  document.getElementById('sandboxBtn').addEventListener('click', toggleSandbox);
  document.getElementById('speedBtn').addEventListener('click', toggleSpeed);
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('muteBtn').addEventListener('click', toggleMute);
  document.getElementById('resetBtn').addEventListener('click', resetGame);
  document.getElementById('newBattleBtn').addEventListener('click', resetGame);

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
  onVictory: showVictoryBanner
};

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  updateSimulation(state, dt, simCallbacks);
  renderGame(ctx, canvas, viewport, state);
  requestAnimationFrame(gameLoop);
}

window.addEventListener('DOMContentLoaded', () => {
  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');
  buildUnitButtons();
  resizeCanvas();
  setupEvents();
  updateHUD();
  requestAnimationFrame(gameLoop);
});
