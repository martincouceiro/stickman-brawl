import {
  ARENA_LEFT,
  ARENA_RIGHT,
  ARENA_TOP,
  ARENA_BOTTOM,
  WORLD_W,
  WORLD_H,
  RIVER_TOP,
  RIVER_BOTTOM,
  BRIDGES,
  HILL,
  getMapDef
} from './config.js';
import { SKIRMISH_MAP_DECOR } from './skirmishMapsData.js';

export function isOnElevatedMask(mapKey, x, y, gameMode = 'skirmish') {
  if (gameMode === 'defense') return false;
  const eMasks = SKIRMISH_MAP_DECOR[mapKey]?.elevatedMasks;
  if (!Array.isArray(eMasks) || !eMasks.length) return false;
  for (const em of eMasks) {
    if (!Array.isArray(em) || !em.length) continue;
    const rows = em.length;
    const cols = em[0]?.length || 9;
    const c = Math.max(0, Math.min(cols - 1, Math.floor((x / WORLD_W) * cols)));
    const r = Math.max(0, Math.min(rows - 1, Math.floor((y / WORLD_H) * rows)));
    if (em[r]?.[c] === '1') return true;
  }
  return false;
}

export function isInsideHill(mapKey, x, y) {
  return (
    mapKey === 'colina' &&
    x >= HILL.xMin && x <= HILL.xMax &&
    y >= HILL.yMin && y <= HILL.yMax
  );
}

export function hasHighGround(mapKey, x, y, gameMode = 'skirmish') {
  return isInsideHill(mapKey, x, y) || isOnElevatedMask(mapKey, x, y, gameMode);
}

export function isInsideRamp(mapKey, x, y) {
  if (mapKey !== 'colina') return false;
  return HILL.ramps.some(
    (r) => x >= r.xMin && x <= r.xMax && y >= r.yMin && y <= r.yMax
  );
}

export function getActiveTrees(mapKey, gameMode = 'skirmish') {
  if (gameMode === 'defense') return [];
  const trees = SKIRMISH_MAP_DECOR[mapKey]?.trees;
  if (!Array.isArray(trees) || !trees.length) return [];
  const tw = WORLD_W / 9;
  const th = WORLD_H / 14;
  return trees.map((tr) => ({
    x: tr.c * tw,
    y: tr.r * th,
    r: 28 * (tr.scale || 0.94),
    trunkR: 13 * (tr.scale || 0.94)
  }));
}

export function isUnderTree(mapKey, x, y, gameMode = 'skirmish') {
  const trees = getActiveTrees(mapKey, gameMode);
  return trees.some((tr) => Math.hypot(x - tr.x, y - tr.y) <= tr.r);
}

export function getActiveRocks(mapKey, gameMode = 'skirmish') {
  if (gameMode !== 'defense') {
    const customRocks = SKIRMISH_MAP_DECOR[mapKey]?.rocks;
    if (Array.isArray(customRocks)) {
      const tw = WORLD_W / 9;
      const th = WORLD_H / 14;
      return customRocks.map((rk) => ({
        x: rk.c * tw,
        y: rk.r * th,
        r: Math.round(13 * (rk.scale || 1))
      }));
    }
  }
  return getMapDef(mapKey, gameMode).rocks;
}

export function isInsideBush(mapKey, x, y, gameMode = 'skirmish') {
  if (gameMode !== 'defense') {
    const customBushes = SKIRMISH_MAP_DECOR[mapKey]?.bushes;
    if (Array.isArray(customBushes)) {
      const tw = WORLD_W / 9;
      const th = WORLD_H / 14;
      return customBushes.some((b) => Math.hypot(x - b.c * tw, y - b.r * th) <= 22 * (b.scale || 1));
    }
  }
  const bushes = getMapDef(mapKey, gameMode).bushes;
  return bushes.some((b) => Math.hypot(x - b.x, y - b.y) <= b.r);
}

export function isInsideMud(mapKey, x, y, gameMode = 'skirmish') {
  const muds = getMapDef(mapKey, gameMode).muds;
  return muds.some((m) => {
    const dx = (x - m.x) / m.rx;
    const dy = (y - m.y) / m.ry;
    return dx * dx + dy * dy <= 1;
  });
}

export function isInsideLake(mapKey, x, y, pad = 0, gameMode = 'skirmish') {
  const lakes = getMapDef(mapKey, gameMode).lakes || [];
  return lakes.some((lk) => {
    const dx = (x - lk.x) / (lk.rx + pad);
    const dy = (y - lk.y) / (lk.ry + pad);
    return dx * dx + dy * dy <= 1;
  });
}

export function hitsSolidRock(mapKey, x, y, pad = 10, gameMode = 'skirmish') {
  const rocks = getActiveRocks(mapKey, gameMode);
  return rocks.some((rk) => Math.hypot(x - rk.x, y - rk.y) < rk.r + pad);
}

export function isWaterTileAt(mapKey, x, y, gameMode = 'skirmish') {
  if (gameMode === 'defense') return false;
  const mask = SKIRMISH_MAP_DECOR[mapKey]?.mask;
  if (!Array.isArray(mask) || !mask.length) return false;
  const rows = mask.length;
  const cols = mask[0]?.length || 9;
  const c = Math.max(0, Math.min(cols - 1, Math.floor((x / WORLD_W) * cols)));
  const r = Math.max(0, Math.min(rows - 1, Math.floor((y / WORLD_H) * rows)));
  return mask[r]?.[c] !== '1';
}

export function getActiveBridges(mapKey, gameMode = 'skirmish') {
  const custom = gameMode !== 'defense' ? SKIRMISH_MAP_DECOR[mapKey]?.bridges : null;
  if (Array.isArray(custom) && custom.length) {
    const tw = WORLD_W / 9;
    const th = WORLD_H / 14;
    return custom.map((br) => {
      const thick = br.thickness || 1.4;
      if (br.orientation === 'h') {
        const xMin = Math.min(br.c1, br.c2) * tw;
        const xMax = Math.max(br.c1, br.c2) * tw;
        const yCenter = br.r * th;
        const yTop = (br.r - thick / 2) * th;
        const yBottom = (br.r + thick / 2) * th;
        return { xMin, xMax, xCenter: (xMin + xMax) / 2, yTop, yBottom, yCenter, orientation: 'h' };
      }
      const xCenter = br.c * tw;
      const xMin = (br.c - thick / 2) * tw;
      const xMax = (br.c + thick / 2) * tw;
      const yTop = Math.min(br.r1, br.r2) * th;
      const yBottom = Math.max(br.r1, br.r2) * th;
      return { xMin, xMax, xCenter, yTop, yBottom, yCenter: (yTop + yBottom) / 2, orientation: 'v' };
    });
  }
  return mapKey === 'puentes'
    ? BRIDGES.map((b) => ({ ...b, yTop: RIVER_TOP, yBottom: RIVER_BOTTOM, yCenter: (RIVER_TOP + RIVER_BOTTOM) / 2, orientation: 'v' }))
    : [];
}

export function isOnAnyBridge(mapKey, x, y, gameMode = 'skirmish') {
  const bridges = getActiveBridges(mapKey, gameMode);
  return bridges.some((b) => x >= b.xMin + 4 && x <= b.xMax - 4 && y >= b.yTop - 10 && y <= b.yBottom + 10);
}

export function isBlockedByWater(mapKey, x, y, gameMode = 'skirmish') {
  return isWaterTileAt(mapKey, x, y, gameMode) && !isOnAnyBridge(mapKey, x, y, gameMode);
}

// =========================================================================
// 18x28 SUB-TILE WATER NAVIGATION GRID + 8-DIRECTIONAL A* PATHFINDING
// =========================================================================
const NAV_COLS = 18;
const NAV_ROWS = 28;
const NAV_CELL_W = WORLD_W / NAV_COLS; // 25px
const NAV_CELL_H = WORLD_H / NAV_ROWS; // 25px
const _navGridCache = new Map();

function isNavPointClear(mapKey, x, y, gameMode) {
  if (isBlockedByWater(mapKey, x, y, gameMode)) return false;
  // On a bridge deck, allow tight clearance so units cross smoothly without snagging
  if (isOnAnyBridge(mapKey, x, y, gameMode)) return true;
  // Slight shore margin so units steer cleanly around water corners
  const pad = 6;
  return (
    !isBlockedByWater(mapKey, x - pad, y, gameMode) &&
    !isBlockedByWater(mapKey, x + pad, y, gameMode) &&
    !isBlockedByWater(mapKey, x, y - pad, gameMode) &&
    !isBlockedByWater(mapKey, x, y + pad, gameMode)
  );
}

function getWaterNavGrid(mapKey, gameMode = 'skirmish') {
  const mask = SKIRMISH_MAP_DECOR[mapKey]?.mask;
  const bridges = SKIRMISH_MAP_DECOR[mapKey]?.bridges;
  const cacheKey = `${mapKey}:${gameMode}:${mask ? mask.join('') : ''}:${bridges ? JSON.stringify(bridges) : ''}`;
  const cached = _navGridCache.get(cacheKey);
  if (cached) return cached;

  const walkable = new Uint8Array(NAV_COLS * NAV_ROWS);
  for (let r = 0; r < NAV_ROWS; r++) {
    const wy = (r + 0.5) * NAV_CELL_H;
    for (let c = 0; c < NAV_COLS; c++) {
      const wx = (c + 0.5) * NAV_CELL_W;
      walkable[r * NAV_COLS + c] = isNavPointClear(mapKey, wx, wy, gameMode) ? 1 : 0;
    }
  }
  _navGridCache.set(cacheKey, walkable);
  return walkable;
}

function findNearestWalkableCell(walkable, startC, startR) {
  const clampC = Math.max(0, Math.min(NAV_COLS - 1, startC));
  const clampR = Math.max(0, Math.min(NAV_ROWS - 1, startR));
  if (walkable[clampR * NAV_COLS + clampC]) return { c: clampC, r: clampR };
  for (let rad = 1; rad <= 5; rad++) {
    let best = null;
    let bestD = Infinity;
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const nc = clampC + dc;
        const nr = clampR + dr;
        if (nc < 0 || nc >= NAV_COLS || nr < 0 || nr >= NAV_ROWS) continue;
        if (!walkable[nr * NAV_COLS + nc]) continue;
        const d = dc * dc + dr * dr;
        if (d < bestD) {
          bestD = d;
          best = { c: nc, r: nr };
        }
      }
    }
    if (best) return best;
  }
  return { c: clampC, r: clampR };
}

export function segmentHitsWater(mapKey, x1, y1, x2, y2, gameMode = 'skirmish', margin = 0) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.ceil(dist / 10));
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    const sx = x1 + (x2 - x1) * f;
    const sy = y1 + (y2 - y1) * f;
    if (margin > 0 ? !isNavPointClear(mapKey, sx, sy, gameMode) : isBlockedByWater(mapKey, sx, sy, gameMode)) {
      return true;
    }
  }
  return false;
}

/**
 * Computes an obstacle-free A* path around custom painted water tiles & across bridges.
 * Returns an array of world-space waypoints [{x, y}, ...] (excluding start, ending near goal),
 * or null if a straight line is already clear or no path exists.
 */
export function computeWaterNavPath(mapKey, sx, sy, tx, ty, gameMode = 'skirmish') {
  if (!segmentHitsWater(mapKey, sx, sy, tx, ty, gameMode, 6)) return null;

  const walkable = getWaterNavGrid(mapKey, gameMode);
  const start = findNearestWalkableCell(walkable, Math.floor(sx / NAV_CELL_W), Math.floor(sy / NAV_CELL_H));
  const goal = findNearestWalkableCell(walkable, Math.floor(tx / NAV_CELL_W), Math.floor(ty / NAV_CELL_H));
  const startIdx = start.r * NAV_COLS + start.c;
  const goalIdx = goal.r * NAV_COLS + goal.c;
  if (startIdx === goalIdx) return [{ x: tx, y: ty }];

  const total = NAV_COLS * NAV_ROWS;
  const gScore = new Float32Array(total);
  const fScore = new Float32Array(total);
  const cameFrom = new Int16Array(total);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);
  gScore.fill(1e9);
  fScore.fill(1e9);
  cameFrom.fill(-1);

  const open = [startIdx];
  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(goal.c - start.c, goal.r - start.r);
  inOpen[startIdx] = 1;

  const DIRS = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142]
  ];

  let found = false;
  while (open.length > 0) {
    // Pick lowest fScore in open list (tiny open set <= ~80 nodes)
    let bestPos = 0;
    let bestF = fScore[open[0]];
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }
    const cur = open[bestPos];
    open[bestPos] = open[open.length - 1];
    open.pop();
    inOpen[cur] = 0;

    if (cur === goalIdx) {
      found = true;
      break;
    }
    closed[cur] = 1;

    const cr = (cur / NAV_COLS) | 0;
    const cc = cur - cr * NAV_COLS;
    const curG = gScore[cur];

    for (let d = 0; d < 8; d++) {
      const dc = DIRS[d][0];
      const dr = DIRS[d][1];
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= NAV_COLS || nr < 0 || nr >= NAV_ROWS) continue;
      const nIdx = nr * NAV_COLS + nc;
      if (closed[nIdx] || !walkable[nIdx]) continue;
      // Prevent diagonal corner-cutting across water corners
      if (dc !== 0 && dr !== 0) {
        if (!walkable[cr * NAV_COLS + nc] || !walkable[nr * NAV_COLS + cc]) continue;
      }
      const tentG = curG + DIRS[d][2];
      if (tentG < gScore[nIdx]) {
        cameFrom[nIdx] = cur;
        gScore[nIdx] = tentG;
        fScore[nIdx] = tentG + Math.hypot(goal.c - nc, goal.r - nr);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  if (!found) return null;

  // Reconstruct cell centers from start to goal
  const raw = [];
  let cur = goalIdx;
  while (cur !== -1 && cur !== startIdx) {
    const r = (cur / NAV_COLS) | 0;
    const c = cur - r * NAV_COLS;
    raw.push({ x: (c + 0.5) * NAV_CELL_W, y: (r + 0.5) * NAV_CELL_H });
    cur = cameFrom[cur];
  }
  raw.reverse();
  if (raw.length === 0) return null;
  // Replace final cell center with actual target if dry
  if (!isBlockedByWater(mapKey, tx, ty, gameMode)) {
    raw[raw.length - 1] = { x: tx, y: ty };
  }

  // String-pulling / line-of-sight smoothing to remove grid staircase zig-zags
  const smoothed = [];
  let anchorX = sx;
  let anchorY = sy;
  let idx = 0;
  while (idx < raw.length) {
    let farthest = idx;
    for (let k = raw.length - 1; k > idx; k--) {
      if (!segmentHitsWater(mapKey, anchorX, anchorY, raw[k].x, raw[k].y, gameMode, 6)) {
        farthest = k;
        break;
      }
    }
    smoothed.push(raw[farthest]);
    anchorX = raw[farthest].x;
    anchorY = raw[farthest].y;
    idx = farthest + 1;
  }
  return smoothed;
}

export function pushOutOfWater(mapKey, x, y, gameMode = 'skirmish') {
  if (!isBlockedByWater(mapKey, x, y, gameMode)) return { x, y };
  // If right next to a bridge, snap gently onto the bridge deck
  const bridges = getActiveBridges(mapKey, gameMode);
  for (const b of bridges) {
    if (y >= b.yTop - 12 && y <= b.yBottom + 12 && Math.abs(x - b.xCenter) < (b.xMax - b.xMin) * 0.5 + 18) {
      return {
        x: Math.max(b.xMin + 6, Math.min(b.xMax - 6, x)),
        y
      };
    }
  }
  // Otherwise find nearest dry land point on a compact radial ring search
  for (let rad = 6; rad <= 64; rad += 6) {
    let best = null;
    let bestDist = Infinity;
    for (let k = 0; k < 16; k++) {
      const ang = (k / 16) * Math.PI * 2;
      const nx = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, x + Math.cos(ang) * rad));
      const ny = Math.max(ARENA_TOP, Math.min(ARENA_BOTTOM, y + Math.sin(ang) * rad));
      if (!isBlockedByWater(mapKey, nx, ny, gameMode)) {
        const d = Math.hypot(nx - x, ny - y);
        if (d < bestDist) {
          bestDist = d;
          best = { x: nx, y: ny };
        }
      }
    }
    if (best) return best;
  }
  return { x, y };
}

export function getDeployBounds(mapKey, team) {
  const hasCustomMask = Boolean(SKIRMISH_MAP_DECOR[mapKey]?.mask?.length);
  const minBlueY = (mapKey === 'puentes' && !hasCustomMask) ? RIVER_BOTTOM + 14 : WORLD_H / 2 + 10;
  const maxRedY = (mapKey === 'puentes' && !hasCustomMask) ? RIVER_TOP - 14 : WORLD_H / 2 - 10;
  const isIsland = getMapDef(mapKey).framing === 'island';
  const xMin = isIsland ? ARENA_LEFT + 12 : 12;
  const xMax = isIsland ? ARENA_RIGHT - 12 : 450 - 12;

  if (team === 'blue') {
    return {
      xMin,
      xMax,
      yMin: minBlueY,
      yMax: ARENA_BOTTOM - 22
    };
  }
  return {
    xMin,
    xMax,
    yMin: ARENA_TOP + 22,
    yMax: maxRedY
  };
}

export function isValidDeploySpot(mapKey, x, y, team) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const b = getDeployBounds(mapKey, team);
  if (x < b.xMin || x > b.xMax || y < b.yMin || y > b.yMax) return false;
  if (hitsSolidRock(mapKey, x, y, 12)) return false;
  if (isInsideLake(mapKey, x, y, 10)) return false;
  if (isWaterTileAt(mapKey, x, y)) return false;
  const hasCustomMask = Boolean(SKIRMISH_MAP_DECOR[mapKey]?.mask?.length);
  if (mapKey === 'puentes' && !hasCustomMask && y > RIVER_TOP - 8 && y < RIVER_BOTTOM + 8) return false;

  if (mapKey === 'colina') {
    const nearCliff =
      x > HILL.xMin - 10 && x < HILL.xMax + 10 &&
      y > HILL.yMin - 10 && y < HILL.yMax + 10;
    if (nearCliff && !isInsideHill(mapKey, x, y) && !isInsideRamp(mapKey, x, y)) {
      return false;
    }
  }
  return true;
}

export function isOnBridgeX(x) {
  return BRIDGES.some((b) => x >= b.xMin + 8 && x <= b.xMax - 8);
}

export function getNearestBridge(x) {
  return Math.abs(x - BRIDGES[0].xCenter) < Math.abs(x - BRIDGES[1].xCenter)
    ? BRIDGES[0]
    : BRIDGES[1];
}

export function getNearestRamp(x, y) {
  const [r0, r1] = HILL.ramps;
  const d0 = Math.hypot(x - (r0.xMin + r0.xMax) / 2, y - r0.yCenter);
  const d1 = Math.hypot(x - (r1.xMin + r1.xMax) / 2, y - r1.yCenter);
  return d0 < d1 ? r0 : r1;
}
