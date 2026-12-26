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
  getStageDef,
  getKingdomBonuses
} from './defense.js';
import { ENDLESS_START_GOLD, loadEndlessStats } from './endless.js';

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

/**
 * @param {number} [stageId]
 * @param {import('./types.js').ChallengeMode} [challengeMode]
 * @returns {import('./types.js').DefenseState}
 */
export function createInitialDefenseState(stageId = 1, challengeMode = 'normal') {
  const isEndless = challengeMode === 'endless';
  const stage = getStageDef(stageId);
  const kb = isEndless ? null : getKingdomBonuses();
  const mode = isEndless ? 'endless' : (challengeMode === 'heroic' || challengeMode === 'iron' ? challengeMode : 'normal');
  return {
    stageId: stage.id,
    challengeMode: mode,
    isEndless,
    wave: 1,
    maxWaves: isEndless ? 0 : (mode === 'iron' ? 1 : stage.waves.length),
    wavesCleared: 0,
    runKills: 0,
    isNewRecord: false,
    bestWave: isEndless ? loadEndlessStats().bestWave : 0,
    waveTime: 0,
    spawnQueue: [],
    towerCooldown: 0,
    towerRate: TOWER_BASE_RATE,
    towerDmg: isEndless ? TOWER_BASE_DMG : Math.round(TOWER_BASE_DMG * kb.towerDmgMult),
    towerRange: TOWER_BASE_RANGE,
    troopHpMult: 1,
    troopDmgMult: 1,
    meleeHpMult: isEndless ? 1 : kb.meleeHpMult,
    archerDmgMult: isEndless ? 1 : kb.archerDmgMult,
    magicHealMult: isEndless ? 1 : kb.magicHealMult,
    unitMults: isEndless ? {} : kb.unitMults,
    earnedStars: 0,
    earnedWarGold: 0,
    unlockedUnit: null,
    awaitingPerk: false,
    perkChoices: [],
    appliedPerks: {}
  };
}

/**
 * @returns {import('./types.js').GameState}
 */
export function createInitialState() {
  return {
    phase: 'prep', // 'prep' | 'battle' | 'ended'
    gameMode: 'skirmish', // 'skirmish' | 'defense'
    difficulty: 'normal', // 'easy' | 'normal' | 'hard' (Skirmish & Endless)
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
    aiNextUnit: null,
    battleTime: 0,
    suddenDeathNotified: false,
    bannerCooldowns: { blue: 0, red: 0 },

    banners: {
      red: { x: WORLD_W / 2, y: 66, hp: BANNER_MAX_HP, maxHp: BANNER_MAX_HP, hitFlash: 0 },
      blue: { x: WORLD_W / 2, y: WORLD_H - 66, hp: BANNER_MAX_HP, maxHp: BANNER_MAX_HP, hitFlash: 0 }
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

/**
 * @param {import('./types.js').GameState} state
 */
export function resetMatchState(state) {
  state.phase = 'prep';
  state.isPaused = false;
  state.ready = { blue: false, red: false };
  const isDefense = state.gameMode === 'defense';
  const isEndless = isDefense && Boolean(state.defense?.isEndless || state.defense?.challengeMode === 'endless');
  const stage = isDefense && !isEndless ? getStageDef(state.defense?.stageId || 1) : null;
  const challengeMode = isEndless ? 'endless' : (isDefense ? (state.defense?.challengeMode || 'normal') : 'normal');
  const kb = isDefense && !isEndless ? getKingdomBonuses() : null;
  const modeGoldBonus = challengeMode === 'iron' ? 10 : (challengeMode === 'heroic' ? 4 : 0);
  const diff = state.difficulty || 'normal';
  const endlessGold = diff === 'easy' ? ENDLESS_START_GOLD + 2 : (diff === 'hard' ? ENDLESS_START_GOLD - 2 : ENDLESS_START_GOLD);
  state.blueGold = isEndless
    ? endlessGold
    : (isDefense ? stage.startGold + kb.startGoldBonus + modeGoldBonus : INITIAL_GOLD);
  state.redGold = INITIAL_GOLD;
  state.banners.blue.maxHp = isEndless
    ? TOWER_BASE_HP
    : (isDefense ? (challengeMode === 'heroic' ? 1 : TOWER_BASE_HP + kb.towerHpBonus) : BANNER_MAX_HP);
  state.banners.blue.hp = state.banners.blue.maxHp;
  state.banners.blue.hitFlash = 0;
  state.banners.red.maxHp = BANNER_MAX_HP;
  state.banners.red.hp = state.banners.red.maxHp;
  state.banners.red.hitFlash = 0;
  state.defense = createInitialDefenseState(stage ? stage.id : 1, challengeMode);
  if (isDefense && !isEndless && stage) {
    state.currentMap = stage.map;
  }
  state.units = [];
  state.projectiles = [];
  state.effects = [];
  state.particles = [];
  state.floatingTexts = [];
  state.activeSynergies = { blue: {}, red: {} };
  state.screenShake = 0;
  state.battleTime = 0;
  state.suddenDeathNotified = false;
  state.bannerCooldowns = { blue: 0, red: 0 };
  state.aiNextUnit = null;
}
