// =========================================================================
// ENDLESS / SURVIVAL WAVE MODE — INFINITE ESCALATING WAVES & PERSONAL BEST
// =========================================================================

const ENDLESS_STORAGE_KEY = 'stickman_brawl_endless_v1';

export const ENDLESS_START_GOLD = 16;

const ENDLESS_WAVE_THEMES = [
  { key: 'vanguard', es: 'Vanguardia', en: 'Vanguard' },
  { key: 'swarm',    es: 'Enjambre Veloz', en: 'Swift Swarm' },
  { key: 'ranged',   es: 'Lluvia de Acero', en: 'Steel Rain' },
  { key: 'shadows',  es: 'Dagas y Sombras', en: 'Daggers & Shadows' },
  { key: 'boss',     es: 'JEFE DE OLEADA', en: 'WAVE BOSS' }
];

const BOSS_TYPES = ['escudero', 'lancero', 'espadachin', 'mago'];

function safeInt(val, min, max, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export function loadEndlessStats() {
  try {
    const raw = localStorage.getItem(ENDLESS_STORAGE_KEY);
    if (!raw) return { bestWave: 0, bestWaveByMap: {}, totalRuns: 0, totalWavesCleared: 0 };
    const parsed = JSON.parse(raw);
    return {
      bestWave: safeInt(parsed.bestWave, 0, 9999, 0),
      bestWaveByMap: (parsed.bestWaveByMap && typeof parsed.bestWaveByMap === 'object') ? parsed.bestWaveByMap : {},
      totalRuns: safeInt(parsed.totalRuns, 0, 999999, 0),
      totalWavesCleared: safeInt(parsed.totalWavesCleared, 0, 999999, 0)
    };
  } catch (_) {
    return { bestWave: 0, bestWaveByMap: {}, totalRuns: 0, totalWavesCleared: 0 };
  }
}

export function recordEndlessWaveCleared(wavesCleared, mapKey = 'pradera') {
  const stats = loadEndlessStats();
  const cleared = safeInt(wavesCleared, 0, 9999, 0);
  const isNewRecord = cleared > stats.bestWave;
  if (isNewRecord) stats.bestWave = cleared;
  const prevMapBest = safeInt(stats.bestWaveByMap[mapKey], 0, 9999, 0);
  if (cleared > prevMapBest) stats.bestWaveByMap[mapKey] = cleared;
  stats.totalWavesCleared += 1;
  try {
    localStorage.setItem(ENDLESS_STORAGE_KEY, JSON.stringify(stats));
  } catch (_) {}
  return { stats, isNewRecord, bestWave: stats.bestWave };
}

export function saveEndlessRunResult(wavesCleared, mapKey = 'pradera') {
  const stats = loadEndlessStats();
  const cleared = safeInt(wavesCleared, 0, 9999, 0);
  const isNewRecord = cleared > stats.bestWave;
  if (isNewRecord) stats.bestWave = cleared;
  const prevMapBest = safeInt(stats.bestWaveByMap[mapKey], 0, 9999, 0);
  if (cleared > prevMapBest) stats.bestWaveByMap[mapKey] = cleared;
  stats.totalRuns += 1;
  try {
    localStorage.setItem(ENDLESS_STORAGE_KEY, JSON.stringify(stats));
  } catch (_) {}
  return { stats, isNewRecord, bestWave: stats.bestWave };
}

export function getEndlessEnemyScales(waveNum) {
  const w = Math.max(1, waveNum);
  return {
    hpScale: +(1.02 + (w - 1) * 0.13 + Math.floor((w - 1) / 5) * 0.12).toFixed(2),
    dmgScale: +(1.00 + (w - 1) * 0.08 + Math.floor((w - 1) / 5) * 0.06).toFixed(2)
  };
}

function summarizeSpawns(spawns) {
  const icons = {
    espadachin: '⚔️',
    escudero: '🛡️',
    lancero: '🔱',
    arquero: '🏹',
    mago: '🔮',
    asesino: '🗡️',
    curandero: '✨'
  };
  return spawns
    .map((s) => (s.isBoss ? `👑${icons[s.type] || '⚔️'}` : `${s.count}${icons[s.type] || '⚔️'}`))
    .join(' · ');
}

export function getEndlessWaveDef(waveNum, lang = 'es') {
  const w = Math.max(1, waveNum);
  const isBossWave = w % 5 === 0;
  const theme = isBossWave
    ? ENDLESS_WAVE_THEMES[4]
    : ENDLESS_WAVE_THEMES[(w - 1) % 4];

  const baseCount = Math.min(18, 5 + Math.floor(w * 1.15));
  const spawns = [];

  if (isBossWave) {
    const bossType = BOSS_TYPES[(Math.floor(w / 5) - 1) % BOSS_TYPES.length];
    spawns.push({ type: bossType, count: 1, delay: 0.3, isBoss: true });
    spawns.push({ type: 'escudero', count: Math.min(6, 2 + Math.floor(w / 5)), delay: 1.1 });
    spawns.push({ type: 'espadachin', count: Math.min(8, 3 + Math.floor(w / 3)), delay: 2.0 });
    if (w >= 10) spawns.push({ type: 'arquero', count: Math.min(5, 2 + Math.floor(w / 6)), delay: 2.8 });
    if (w >= 15) spawns.push({ type: 'mago', count: Math.min(4, 1 + Math.floor(w / 8)), delay: 3.4 });
  } else if (theme.key === 'vanguard') {
    const shields = Math.min(7, 1 + Math.floor(w / 2));
    const swords = Math.max(3, baseCount - shields);
    spawns.push({ type: 'escudero', count: shields, delay: 0.25 });
    spawns.push({ type: 'espadachin', count: swords, delay: 1.2 });
    if (w >= 3) spawns.push({ type: 'lancero', count: Math.min(6, 2 + Math.floor(w / 3)), delay: 2.1 });
  } else if (theme.key === 'swarm') {
    spawns.push({ type: 'espadachin', count: Math.min(10, 4 + Math.floor(w * 0.7)), delay: 0.2 });
    spawns.push({ type: 'asesino', count: Math.min(6, 1 + Math.floor(w / 2)), delay: 1.4 });
    if (w >= 6) spawns.push({ type: 'curandero', count: Math.min(3, 1 + Math.floor(w / 6)), delay: 2.3 });
  } else if (theme.key === 'ranged') {
    spawns.push({ type: 'escudero', count: Math.min(6, 2 + Math.floor(w / 3)), delay: 0.2 });
    spawns.push({ type: 'arquero', count: Math.min(7, 2 + Math.floor(w / 2)), delay: 1.3 });
    if (w >= 4) spawns.push({ type: 'mago', count: Math.min(4, 1 + Math.floor(w / 5)), delay: 2.2 });
  } else {
    spawns.push({ type: 'lancero', count: Math.min(7, 2 + Math.floor(w / 2)), delay: 0.25 });
    spawns.push({ type: 'asesino', count: Math.min(6, 2 + Math.floor(w / 3)), delay: 1.4 });
    if (w >= 5) spawns.push({ type: 'curandero', count: Math.min(3, 1 + Math.floor(w / 6)), delay: 2.2 });
  }

  const reward = isBossWave
    ? 9 + Math.min(7, Math.floor(w / 5))
    : 6 + Math.min(6, Math.floor(w / 3));

  return {
    wave: w,
    isBossWave,
    title: lang === 'en' ? theme.en : theme.es,
    preview: summarizeSpawns(spawns),
    reward,
    spawns
  };
}

export function buildEndlessWaveQueue(waveNum) {
  const def = getEndlessWaveDef(waveNum);
  const queue = [];
  let seq = 0;
  for (const grp of def.spawns) {
    for (let i = 0; i < grp.count; i++) {
      queue.push({
        type: grp.type,
        isBoss: Boolean(grp.isBoss),
        spawnAt: grp.delay + i * (grp.isBoss ? 0.5 : 0.42),
        laneIdx: seq++
      });
    }
  }
  queue.sort((a, b) => a.spawnAt - b.spawnAt);
  return { waveDef: def, queue };
}
