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
import {
  TOWER_BASE_HP,
  TOWER_BASE_DMG,
  TOWER_BASE_RATE,
  TOWER_BASE_RANGE,
  DEFENSE_WAVES
} from './defense.js';

export function createGrassTufts() {
  const tufts = [];
  for (let i = 0; i < 42; i++) {
    tufts.push({
      x: ARENA_LEFT + Math.random() * (ARENA_RIGHT - ARENA_LEFT),
      y: ARENA_TOP + Math.random() * (ARENA_BOTTOM - ARENA_TOP),
      size: 4 + Math.random() * 5,
      hasFlower: i % 5 === 0,
      flowerColor: i % 10 === 0 ? '#fef08a' : '#f9a8d4'
    });
  }
  return tufts;
}

export function createMapDecor() {
  const tiles = [];
  for (let i = 0; i < 18; i++) {
    tiles.push({
      x: ARENA_LEFT + 18 + Math.random() * (ARENA_RIGHT - ARENA_LEFT - 36),
      y: ARENA_TOP + 24 + Math.random() * (ARENA_BOTTOM - ARENA_TOP - 48),
      w: 16 + Math.random() * 14,
      h: 10 + Math.random() * 10,
      rot: (Math.random() - 0.5) * 0.45
    });
  }
  const pebbles = [];
  for (let i = 0; i < 28; i++) {
    pebbles.push({
      x: ARENA_LEFT + 10 + Math.random() * (ARENA_RIGHT - ARENA_LEFT - 20),
      y: ARENA_TOP + 16 + Math.random() * (ARENA_BOTTOM - ARENA_TOP - 32),
      r: 1.5 + Math.random() * 2.2
    });
  }
  return { tiles, pebbles };
}

export function createInitialDefenseState() {
  return {
    wave: 1,
    maxWaves: DEFENSE_WAVES.length,
    waveTime: 0,
    spawnQueue: [],
    towerCooldown: 0,
    towerRate: TOWER_BASE_RATE,
    towerDmg: TOWER_BASE_DMG,
    towerRange: TOWER_BASE_RANGE,
    troopHpMult: 1,
    troopDmgMult: 1,
    awaitingPerk: false,
    perkChoices: []
  };
}

export function createInitialState() {
  return {
    phase: 'prep', // 'prep' | 'battle' | 'ended'
    gameMode: 'skirmish', // 'skirmish' | 'defense'
    currentMap: 'pradera',
    gameSpeed: 1,
    isPaused: false,
    multiplayer: false,
    ready: { blue: false, red: false },
    selectedUnitType: 'espadachin',
    defense: createInitialDefenseState(),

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
    animTime: 0,
    grassTufts: createGrassTufts(),
    mapDecor: createMapDecor()
  };
}

export function resetMatchState(state) {
  state.phase = 'prep';
  state.isPaused = false;
  state.ready = { blue: false, red: false };
  state.blueGold = INITIAL_GOLD;
  state.redGold = INITIAL_GOLD;
  const isDefense = state.gameMode === 'defense';
  state.banners.blue.maxHp = isDefense ? TOWER_BASE_HP : BANNER_MAX_HP;
  state.banners.blue.hp = state.banners.blue.maxHp;
  state.banners.blue.hitFlash = 0;
  state.banners.red.maxHp = BANNER_MAX_HP;
  state.banners.red.hp = state.banners.red.maxHp;
  state.banners.red.hitFlash = 0;
  state.defense = createInitialDefenseState();
  state.units = [];
  state.projectiles = [];
  state.effects = [];
  state.particles = [];
  state.floatingTexts = [];
  state.screenShake = 0;
}
