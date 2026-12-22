import {
  WORLD_W,
  WORLD_H,
  ARENA_LEFT,
  ARENA_RIGHT,
  ARENA_TOP,
  ARENA_BOTTOM,
  INITIAL_GOLD,
  BANNER_MAX_HP
} from './config.js';

export function createGrassTufts() {
  const tufts = [];
  for (let i = 0; i < 40; i++) {
    tufts.push({
      x: ARENA_LEFT + Math.random() * (ARENA_RIGHT - ARENA_LEFT),
      y: ARENA_TOP + Math.random() * (ARENA_BOTTOM - ARENA_TOP),
      size: 4 + Math.random() * 5
    });
  }
  return tufts;
}

export function createInitialState() {
  return {
    phase: 'prep', // 'prep' | 'battle' | 'ended'
    currentMap: 'pradera',
    gameSpeed: 1,
    isPaused: false,
    sandboxMode: false,
    multiplayer: false,
    ready: { blue: false, red: false },
    selectedUnitType: 'espadachin',

    blueGold: INITIAL_GOLD,
    redGold: INITIAL_GOLD,
    aiSpawnTimer: 2.0,

    banners: {
      red: { x: WORLD_W / 2, y: 66, hp: BANNER_MAX_HP, maxHp: BANNER_MAX_HP, hitFlash: 0 },
      blue: { x: WORLD_W / 2, y: WORLD_H - 52, hp: BANNER_MAX_HP, maxHp: BANNER_MAX_HP, hitFlash: 0 }
    },

    units: [],
    projectiles: [],
    effects: [],
    particles: [],
    floatingTexts: [],
    nextUnitId: 1,
    activeSynergies: { blue: {}, red: {} },

    pointerWorld: { x: WORLD_W / 2, y: 520, active: false },
    screenShake: 0,
    grassTufts: createGrassTufts()
  };
}

export function resetMatchState(state) {
  state.phase = 'prep';
  state.isPaused = false;
  state.ready = { blue: false, red: false };
  state.blueGold = INITIAL_GOLD;
  state.redGold = INITIAL_GOLD;
  state.banners.blue.hp = state.banners.blue.maxHp;
  state.banners.blue.hitFlash = 0;
  state.banners.red.hp = state.banners.red.maxHp;
  state.banners.red.hitFlash = 0;
  state.units = [];
  state.projectiles = [];
  state.effects = [];
  state.particles = [];
  state.floatingTexts = [];
  state.screenShake = 0;
}
