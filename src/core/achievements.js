// =========================================================================
// ACHIEVEMENTS ("LOGROS") SYSTEM — PERSISTENCE, TRACKING & UNLOCK EVENTS
// =========================================================================
import { loadCampaignProgress, getTotalCampaignStars } from './defense.js';
import { loadEndlessStats } from './endless.js';

const ACHIEVEMENTS_STORAGE_KEY = 'stickman_brawl_achievements_v1';

export const ACHIEVEMENT_DEFS = [
  { id: 'first_blood',      iconSrc: './assets/ui/icons/crossed_swords.png',  goal: 1,    stat: 'totalWins' },
  { id: 'veteran_10',       iconSrc: './assets/ui/icons/icon_sword.png',      goal: 10,   stat: 'totalWins' },
  { id: 'warlord_25',       iconSrc: './assets/ui/icons/enchanted_sword.png', goal: 25,   stat: 'totalWins' },
  { id: 'slayer_100',       iconSrc: './assets/ui/icons/skull.png',           goal: 100,  stat: 'totalKills' },
  { id: 'slayer_500',       iconSrc: './assets/ui/icons/flaming_skull.png',   goal: 500,  stat: 'totalKills' },
  { id: 'slayer_2000',      iconSrc: './assets/ui/icons/raining_arrows.png',  goal: 2000, stat: 'totalKills' },
  { id: 'campaign_act1',    iconSrc: './assets/ui/icons/sunrise.png',         goal: 1,    check: (ctx) => Number(ctx.camp.stars?.[4] || 0) > 0 },
  { id: 'campaign_act2',    iconSrc: './assets/ui/icons/old_map.png',         goal: 1,    check: (ctx) => Number(ctx.camp.stars?.[10] || 0) > 0 },
  { id: 'campaign_act3',    iconSrc: './assets/ui/icons/moon.png',            goal: 1,    check: (ctx) => Number(ctx.camp.stars?.[16] || 0) > 0 },
  { id: 'campaign_act4',    iconSrc: './assets/ui/icons/iron_helm.png',       goal: 1,    check: (ctx) => Number(ctx.camp.stars?.[22] || 0) > 0 },
  { id: 'secret_boss',      iconSrc: './assets/ui/icons/battle_gear.png',     goal: 1,    check: (ctx) => Number(ctx.camp.stars?.[24] || 0) > 0 },
  { id: 'stars_30',         iconSrc: './assets/ui/icons/crown_medal.png',     goal: 30,   value: (ctx) => ctx.totalStars },
  { id: 'stars_60',         iconSrc: './assets/ui/icons/gold_stack.png',      goal: 60,   value: (ctx) => ctx.totalStars },
  { id: 'flawless_6',       iconSrc: './assets/ui/icons/guard_shield.png',    goal: 6,    value: (ctx) => Object.values(ctx.camp.stars || {}).filter((s) => Number(s) >= 3).length },
  { id: 'heroic_clear',     iconSrc: './assets/ui/icons/royal_shield.png',    goal: 1,    check: (ctx) => Object.values(ctx.camp.heroic || {}).some(Boolean) },
  { id: 'iron_clear',       iconSrc: './assets/ui/icons/iron_shackles.png',   goal: 1,    check: (ctx) => Object.values(ctx.camp.iron || {}).some(Boolean) },
  { id: 'master_architect', iconSrc: './assets/ui/icons/icon_hammer.png',     goal: 5,    value: (ctx) => Object.values(ctx.camp.buildings || {}).reduce((sum, v) => sum + Number(v || 0), 0) },
  { id: 'blacksmith_max',   iconSrc: './assets/ui/icons/anvil.png',           goal: 1,    check: (ctx) => Object.values(ctx.camp.unitUpgrades || {}).some((lvl) => Number(lvl) >= 3) },
  { id: 'royal_patron',     iconSrc: './assets/ui/icons/treasure_chest.png',  goal: 3,    value: (ctx) => Object.values(ctx.camp.talents || {}).reduce((sum, v) => sum + Number(v || 0), 0) },
  { id: 'endless_5',        iconSrc: './assets/ui/icons/hourglass.png',       goal: 5,    value: (ctx) => ctx.endless.bestWave },
  { id: 'endless_10',       iconSrc: './assets/ui/icons/plate_armor.png',     goal: 10,   value: (ctx) => ctx.endless.bestWave },
  { id: 'endless_20',       iconSrc: './assets/ui/icons/fire_ring.png',       goal: 20,   value: (ctx) => ctx.endless.bestWave },
  { id: 'endless_30',       iconSrc: './assets/ui/icons/war_horn.png',        goal: 30,   value: (ctx) => ctx.endless.bestWave },
  { id: 'synergy_master',   iconSrc: './assets/ui/icons/spellbook.png',       goal: 3,    stat: 'maxSynergies' },
  { id: 'sheep_bomber',     iconSrc: './assets/ui/icons/bomb.png',            goal: 1,    stat: 'sheepExplosions' }
];

const listeners = new Set();

export function onAchievementUnlocked(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function defaultData() {
  return {
    unlocked: {},
    stats: {
      totalWins: 0,
      totalKills: 0,
      maxSynergies: 0,
      sheepExplosions: 0
    }
  };
}

export function loadAchievementsData() {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return defaultData();
    const parsed = JSON.parse(raw);
    const def = defaultData();
    return {
      unlocked: (parsed.unlocked && typeof parsed.unlocked === 'object') ? parsed.unlocked : {},
      stats: { ...def.stats, ...(parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {}) }
    };
  } catch (_) {
    return defaultData();
  }
}

function saveAchievementsData(data) {
  try {
    localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(data));
  } catch (_) {}
}

function buildContext(data) {
  return {
    stats: data.stats,
    camp: loadCampaignProgress(),
    totalStars: getTotalCampaignStars(),
    endless: loadEndlessStats()
  };
}

export function getAchievementProgress(def, ctx) {
  if (def.check) return def.check(ctx) ? def.goal : 0;
  if (def.value) return Math.min(def.goal, Math.max(0, Number(def.value(ctx) || 0)));
  if (def.stat) return Math.min(def.goal, Math.max(0, Number(ctx.stats[def.stat] || 0)));
  return 0;
}

export function evaluateAchievements() {
  const data = loadAchievementsData();
  const ctx = buildContext(data);
  const newlyUnlocked = [];

  for (const def of ACHIEVEMENT_DEFS) {
    if (data.unlocked[def.id]) continue;
    const progress = getAchievementProgress(def, ctx);
    if (progress >= def.goal) {
      data.unlocked[def.id] = Date.now();
      newlyUnlocked.push(def);
    }
  }

  if (newlyUnlocked.length > 0) {
    saveAchievementsData(data);
    for (const def of newlyUnlocked) {
      listeners.forEach((fn) => {
        try { fn(def); } catch (_) {}
      });
    }
  }
  return newlyUnlocked;
}

export function recordStatIncrement(statKey, amount = 1) {
  if (!amount || amount <= 0) return [];
  const data = loadAchievementsData();
  data.stats[statKey] = (Number(data.stats[statKey]) || 0) + amount;
  saveAchievementsData(data);
  return evaluateAchievements();
}

export function recordStatMax(statKey, value) {
  const data = loadAchievementsData();
  const prev = Number(data.stats[statKey]) || 0;
  if (value > prev) {
    data.stats[statKey] = value;
    saveAchievementsData(data);
    return evaluateAchievements();
  }
  return [];
}

export function getAchievementsSummary() {
  const data = loadAchievementsData();
  const ctx = buildContext(data);
  const items = ACHIEVEMENT_DEFS.map((def) => {
    const unlockedAt = data.unlocked[def.id] || 0;
    const progress = unlockedAt ? def.goal : getAchievementProgress(def, ctx);
    return {
      ...def,
      unlocked: Boolean(unlockedAt),
      unlockedAt,
      progress
    };
  });
  const unlockedCount = items.filter((i) => i.unlocked).length;
  return { items, unlockedCount, total: items.length, stats: data.stats };
}
