import {
  ARENA_LEFT,
  ARENA_RIGHT,
  ARENA_TOP,
  ARENA_BOTTOM,
  WORLD_H,
  RIVER_TOP,
  RIVER_BOTTOM,
  BRIDGES,
  HILL,
  MAPS
} from './config.js';

export function isInsideHill(mapKey, x, y) {
  return (
    mapKey === 'colina' &&
    x >= HILL.xMin && x <= HILL.xMax &&
    y >= HILL.yMin && y <= HILL.yMax
  );
}

export function isInsideRamp(mapKey, x, y) {
  if (mapKey !== 'colina') return false;
  return HILL.ramps.some(
    (r) => x >= r.xMin && x <= r.xMax && y >= r.yMin && y <= r.yMax
  );
}

export function isInsideBush(mapKey, x, y) {
  const bushes = MAPS[mapKey].bushes;
  return bushes.some((b) => Math.hypot(x - b.x, y - b.y) <= b.r);
}

export function isInsideMud(mapKey, x, y) {
  const muds = MAPS[mapKey].muds;
  return muds.some((m) => {
    const dx = (x - m.x) / m.rx;
    const dy = (y - m.y) / m.ry;
    return dx * dx + dy * dy <= 1;
  });
}

export function hitsSolidRock(mapKey, x, y, pad = 10) {
  const rocks = MAPS[mapKey].rocks;
  return rocks.some((rk) => Math.hypot(x - rk.x, y - rk.y) < rk.r + pad);
}

export function getDeployBounds(mapKey, team) {
  const minBlueY = mapKey === 'puentes' ? RIVER_BOTTOM + 14 : WORLD_H / 2 + 10;
  const maxRedY = mapKey === 'puentes' ? RIVER_TOP - 14 : WORLD_H / 2 - 10;

  if (team === 'blue') {
    return {
      xMin: ARENA_LEFT + 12,
      xMax: ARENA_RIGHT - 12,
      yMin: minBlueY,
      yMax: ARENA_BOTTOM - 22
    };
  }
  return {
    xMin: ARENA_LEFT + 12,
    xMax: ARENA_RIGHT - 12,
    yMin: ARENA_TOP + 22,
    yMax: maxRedY
  };
}

export function isValidDeploySpot(mapKey, x, y, team) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const b = getDeployBounds(mapKey, team);
  if (x < b.xMin || x > b.xMax || y < b.yMin || y > b.yMax) return false;
  if (hitsSolidRock(mapKey, x, y, 12)) return false;
  if (mapKey === 'puentes' && y > RIVER_TOP - 8 && y < RIVER_BOTTOM + 8) return false;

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
