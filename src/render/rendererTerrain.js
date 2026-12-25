// =========================================================================
// BATTLE ARENA TERRAIN, PATHS, ROCKS & BUSHES RENDERER
// =========================================================================
import {
  WORLD_W,
  WORLD_H,
  RIVER_TOP,
  RIVER_BOTTOM,
  RIVER_CENTER,
  BRIDGES,
  HILL,
  MAPS,
  DEFENSE_PATHS
} from '../core/config.js';
import { getDeployBounds } from '../core/terrain.js';
import {
  TERRAIN_SPRITES,
  getSprite,
  getSpriteLoadVersion
} from './sprites.js';
import {
  drawTile,
  drawTilemapFoamRect,
  drawTilemapPlateau,
  drawSmoothPath
} from './tilemapRenderer.js';

// Offscreen cache for static terrain (reduces ~160 drawImage/frame to 1 blit)
const terrainCache = {
  canvas: null,
  key: ''
};
let cachedWaterPattern = null;
let cachedWaterPatternCtx = null;

export const MAP_PALETTES = {
  pradera: {
    waterBg: '#47aba9',
    waterDeep: '#3d9997',
    grassMain: '#70b848',
    grassPatch: '#63a83e',
    grassLight: '#85cc54',
    cliffFace: '#8c6244',
    cliffDark: '#69462f',
    outline: '#27201c',
    pathMain: '#d9b97e',
    pathEdge: '#b89458'
  },
  puentes: {
    waterBg: '#47aba9',
    waterDeep: '#3d9997',
    grassMain: '#6cb547',
    grassPatch: '#5fa43c',
    grassLight: '#82c956',
    cliffFace: '#8c6244',
    cliffDark: '#69462f',
    outline: '#27201c',
    pathMain: '#d6b478',
    pathEdge: '#b59054'
  },
  bosque: {
    waterBg: '#3d8f8e',
    waterDeep: '#347d7c',
    grassMain: '#529640',
    grassPatch: '#468436',
    grassLight: '#68ad4d',
    cliffFace: '#735038',
    cliffDark: '#543927',
    outline: '#1e1b18',
    pathMain: '#b89f6b',
    pathEdge: '#947c4c'
  },
  colina: {
    waterBg: '#47aba9',
    waterDeep: '#3d9997',
    grassMain: '#6eb346',
    grassPatch: '#60a23c',
    grassLight: '#8bd158',
    cliffFace: '#946a49',
    cliffDark: '#6e4c33',
    outline: '#27201c',
    pathMain: '#d4b882',
    pathEdge: '#b0915b'
  },
  ruinas: {
    waterBg: '#458f8c',
    waterDeep: '#3a7c7a',
    grassMain: '#98a653',
    grassPatch: '#889648',
    grassLight: '#aebc62',
    cliffFace: '#78716c',
    cliffDark: '#57534e',
    outline: '#22201e',
    pathMain: '#c2b992',
    pathEdge: '#9c936d'
  }
};

export function vx(x, flipped) {
  return flipped ? WORLD_W - x : x;
}

export function vy(y, flipped) {
  return flipped ? WORLD_H - y : y;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBattlePaths(ctx, currentMap, palette, gameMode = 'skirmish') {
  if (gameMode === 'defense' && DEFENSE_PATHS[currentMap]) {
    const roads = DEFENSE_PATHS[currentMap];
    const baseW = currentMap === 'pradera' ? 38 : currentMap === 'puentes' ? 32 : 30;
    const strokeAll = (w, color, dash = null) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      if (dash) ctx.setLineDash(dash);
      for (const pts of roads) drawSmoothPath(ctx, pts);
      ctx.restore();
    };
    // Kingdom Rush-style dirt/cobble road with carved edges and track marks
    strokeAll(baseW + 10, 'rgba(54, 34, 18, 0.45)');
    strokeAll(baseW + 5, palette.pathEdge);
    strokeAll(baseW, palette.pathMain);
    strokeAll(Math.max(8, baseW * 0.34), 'rgba(255, 248, 225, 0.26)', [10, 14]);
    return;
  }

  const drawStroke = (width, color) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = width;

    if (currentMap === 'puentes') {
      BRIDGES.forEach((b) => {
        ctx.beginPath();
        ctx.moveTo(WORLD_W / 2, 74);
        ctx.quadraticCurveTo(b.xCenter, 190, b.xCenter, RIVER_TOP);
        ctx.moveTo(WORLD_W / 2, WORLD_H - 64);
        ctx.quadraticCurveTo(b.xCenter, WORLD_H - 180, b.xCenter, RIVER_BOTTOM);
        ctx.stroke();
      });
    } else if (currentMap === 'colina') {
      ctx.beginPath();
      ctx.moveTo(WORLD_W / 2, 74);
      ctx.quadraticCurveTo(372, 175, 366, 304);
      ctx.moveTo(WORLD_W / 2, WORLD_H - 64);
      ctx.quadraticCurveTo(78, WORLD_H - 170, 84, 396);
      ctx.stroke();
    } else if (currentMap === 'pradera') {
      ctx.beginPath();
      ctx.moveTo(WORLD_W / 2, 72);
      ctx.bezierCurveTo(WORLD_W / 2 - 22, 240, WORLD_W / 2 + 22, 460, WORLD_W / 2, WORLD_H - 60);
      ctx.stroke();
    } else if (currentMap === 'bosque') {
      ctx.beginPath();
      ctx.moveTo(WORLD_W / 2, 74);
      ctx.quadraticCurveTo(320, 210, 320, 350);
      ctx.quadraticCurveTo(315, 510, WORLD_W / 2, WORLD_H - 60);
      ctx.moveTo(WORLD_W / 2, 74);
      ctx.quadraticCurveTo(130, 190, 130, 350);
      ctx.quadraticCurveTo(135, 500, WORLD_W / 2, WORLD_H - 60);
      ctx.stroke();
    }
    ctx.restore();
  };

  const baseW = currentMap === 'pradera' ? 36 : currentMap === 'puentes' ? 30 : 24;
  // Dark sand border + warm interior (Tiny Swords road style)
  drawStroke(baseW + 6, palette.pathEdge);
  drawStroke(baseW, palette.pathMain);
}

function drawBattleAmbientProps(ctx, currentMap, t, flipped) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const drawCentered = (img, sx, sy, sw, sh, wx, wy, dw, dh) => {
    const px = vx(wx, flipped);
    const py = vy(wy, flipped);
    ctx.drawImage(img, sx, sy, sw, sh, px - dw / 2, py - dh / 2, dw, dh);
  };

  // Animated sea rocks and rubber duck at water edges (outside playable area)
  const wRock1 = getSprite(TERRAIN_SPRITES.waterRocks[0]);
  const wRock2 = getSprite(TERRAIN_SPRITES.waterRocks[1]);
  const wrFrame = Math.floor(t * 8) % 16;
  if (wRock1) {
    drawCentered(wRock1, wrFrame * 64, 0, 64, 64, -1, 137, 34, 34);
    drawCentered(wRock1, ((wrFrame + 5) % 16) * 64, 0, 64, 64, WORLD_W + 3, 537, 34, 34);
  }
  if (wRock2) {
    drawCentered(wRock2, ((wrFrame + 9) % 16) * 64, 0, 64, 64, WORLD_W + 1, 187, 34, 34);
    drawCentered(wRock2, ((wrFrame + 3) % 16) * 64, 0, 64, 64, 1, 557, 34, 34);
  }

  // Rubber duck floating near the river in Two Bridges or in the sea corner
  const duck = getSprite(TERRAIN_SPRITES.rubberDuck);
  if (duck) {
    const df = Math.floor(t * 4) % 3;
    const bob = Math.sin(t * 2.5) * 2;
    if (currentMap === 'puentes') {
      drawCentered(duck, df * 32, 0, 32, 32, WORLD_W / 2, RIVER_CENTER + 2 + bob, 22, 22);
    } else {
      drawCentered(duck, df * 32, 0, 32, 32, WORLD_W - 1, 351 + bob, 22, 22);
    }
  }

  // Subtle ambient resources in safe island corners
  if (currentMap === 'pradera') {
    const sheep = getSprite(TERRAIN_SPRITES.sheepIdle);
    const wood = getSprite(TERRAIN_SPRITES.woodPile);
    if (sheep) {
      const sf = Math.floor(t * 5) % 6;
      drawCentered(sheep, sf * 128, 0, 128, 128, 43, 75, 42, 42);
      drawCentered(sheep, ((sf + 3) % 6) * 128, 0, 128, 128, WORLD_W - 43, WORLD_H - 75, 42, 42);
    }
    if (wood) {
      drawCentered(wood, 0, 0, 64, 64, WORLD_W - 41, 63, 30, 30);
    }
  } else if (currentMap === 'colina' || currentMap === 'ruinas') {
    const gold = getSprite(TERRAIN_SPRITES.goldStone);
    if (gold) {
      drawCentered(gold, 0, 0, 128, 128, 40, 64, 36, 36);
      drawCentered(gold, 0, 0, 128, 128, WORLD_W - 40, WORLD_H - 68, 36, 36);
    }
  }

  // Animated Tiny Swords trees in the 4 outer corners (out of combat area)
  const tree1 = getSprite(TERRAIN_SPRITES.trees[0]);
  const tree2 = getSprite(TERRAIN_SPRITES.trees[1]);
  const tf = Math.floor(t * 5) % 8;
  const cornerTrees = currentMap === 'bosque'
    ? [
        { img: tree1, x: 30, y: 54 },
        { img: tree2, x: WORLD_W - 30, y: 54 },
        { img: tree2, x: 30, y: WORLD_H - 54 },
        { img: tree1, x: WORLD_W - 30, y: WORLD_H - 54 },
        { img: tree1, x: 28, y: 215 },
        { img: tree2, x: WORLD_W - 28, y: 485 }
      ]
    : [
        { img: tree1, x: 32, y: 50 },
        { img: tree2, x: WORLD_W - 32, y: 50 },
        { img: tree2, x: 32, y: WORLD_H - 52 },
        { img: tree1, x: WORLD_W - 32, y: WORLD_H - 52 }
      ];

  for (let i = 0; i < cornerTrees.length; i++) {
    const ct = cornerTrees[i];
    if (!ct.img) continue;
    const f = (tf + i * 2) % 8;
    const dw = 54;
    const dh = 72;
    const tx = vx(ct.x, flipped);
    const ty = vy(ct.y, flipped);
    ctx.drawImage(ct.img, f * 192, 0, 192, 256, tx - dw / 2, ty - dh * 0.72, dw, dh);
  }

  ctx.restore();
}

function getOrBakeStaticTerrain(state, flipped, dpr = 1) {
  const { currentMap, gameMode, grassTufts, mapDecor } = state;
  const spriteVer = getSpriteLoadVersion();
  const scaleDpr = Math.min(2, Math.max(1, dpr));
  const cacheKey = `${currentMap}|${gameMode}|${flipped ? 1 : 0}|${spriteVer}|${scaleDpr}`;

  if (terrainCache.canvas && terrainCache.key === cacheKey) {
    return terrainCache.canvas;
  }

  if (!terrainCache.canvas) {
    terrainCache.canvas = document.createElement('canvas');
  }
  const cw = Math.round(WORLD_W * scaleDpr);
  const ch = Math.round(WORLD_H * scaleDpr);
  if (terrainCache.canvas.width !== cw || terrainCache.canvas.height !== ch) {
    terrainCache.canvas.width = cw;
    terrainCache.canvas.height = ch;
  }

  const cctx = terrainCache.canvas.getContext('2d');
  cctx.setTransform(scaleDpr, 0, 0, scaleDpr, 0, 0);
  cctx.clearRect(0, 0, WORLD_W, WORLD_H);
  cctx.imageSmoothingEnabled = false;

  const palette = MAP_PALETTES[currentMap] || MAP_PALETTES.pradera;
  const sheet = getSprite(TERRAIN_SPRITES.tilemaps[currentMap] || TERRAIN_SPRITES.tilemaps.pradera);

  // 1. Main Tiny Swords plateau (without foam; animated foam is drawn live underneath)
  if (sheet) {
    if (currentMap === 'puentes') {
      const northH = RIVER_TOP - 16;
      const southY = RIVER_BOTTOM + 2;
      const southH = WORLD_H - southY - 26;
      drawTilemapPlateau(cctx, sheet, 12, 12, WORLD_W - 24, northH, 8, 6, 5, 24);
      drawTilemapPlateau(cctx, sheet, 12, southY, WORLD_W - 24, southH, 8, 6, 5, 24);
    } else {
      drawTilemapPlateau(cctx, sheet, 12, 12, WORLD_W - 24, WORLD_H - 36, 8, 12, 5, 24);
    }
  } else {
    cctx.fillStyle = palette.cliffDark;
    roundRect(cctx, 12, 24, WORLD_W - 24, WORLD_H - 30, 20);
    cctx.fill();
    cctx.fillStyle = palette.grassMain;
    roundRect(cctx, 12, 12, WORLD_W - 24, WORLD_H - 34, 20);
    cctx.fill();
  }

  // 2. Static details clipped inside the island
  cctx.save();
  roundRect(cctx, 16, 16, WORLD_W - 32, WORLD_H - 42, 14);
  cctx.clip();

  cctx.save();
  cctx.globalAlpha = gameMode === 'defense' ? 0.88 : 0.68;
  drawBattlePaths(cctx, currentMap, palette, gameMode);
  cctx.restore();

  if (currentMap === 'ruinas' && mapDecor) {
    mapDecor.tiles.forEach((tile) => {
      const tx = vx(tile.x, flipped);
      const ty = vy(tile.y, flipped);
      cctx.save();
      cctx.translate(tx, ty);
      cctx.rotate(tile.rot);
      cctx.fillStyle = '#aeb8bf';
      cctx.strokeStyle = '#334155';
      cctx.lineWidth = 1.6;
      roundRect(cctx, -tile.w / 2, -tile.h / 2, tile.w, tile.h, 2);
      cctx.fill();
      cctx.stroke();
      cctx.restore();
    });
  }

  if (mapDecor) {
    cctx.fillStyle = currentMap === 'ruinas' ? '#64748b' : 'rgba(63, 47, 36, 0.28)';
    mapDecor.pebbles.forEach((p) => {
      const px = vx(p.x, flipped);
      const py = vy(p.y, flipped);
      if (currentMap === 'puentes' && py > RIVER_TOP - 8 && py < RIVER_BOTTOM + 8) return;
      cctx.fillRect(Math.round(px), Math.round(py), Math.round(p.r * 2), Math.round(p.r * 1.4));
    });
  }

  grassTufts.forEach((g) => {
    const gx = Math.round(vx(g.x, flipped));
    const gy = Math.round(vy(g.y, flipped));
    if (currentMap === 'puentes' && gy > RIVER_TOP - 12 && gy < RIVER_BOTTOM + 12) return;
    cctx.fillStyle = palette.grassLight;
    cctx.fillRect(gx - 3, gy - 4, 2, 4);
    cctx.fillRect(gx + 1, gy - 5, 2, 5);
    if (g.hasFlower && currentMap !== 'ruinas') {
      cctx.fillStyle = g.flowerColor;
      cctx.fillRect(gx + 4, gy - 4, 3, 3);
      cctx.fillStyle = '#ffffff';
      cctx.fillRect(gx + 5, gy - 3, 1, 1);
    }
  });

  // Static base for mud pits (Tiny Swords sprite)
  const mudImg = getSprite(TERRAIN_SPRITES.mudPuddle);
  MAPS[currentMap].muds.forEach((m, idx) => {
    const mx = vx(m.x, flipped);
    const my = vy(m.y, flipped);
    if (mudImg) {
      const mw = m.rx * 2.18;
      const mh = m.ry * 2.25;
      cctx.save();
      cctx.imageSmoothingEnabled = false;
      cctx.translate(mx, my);
      if (idx % 2 === 1) cctx.scale(-1, 1);
      cctx.drawImage(mudImg, -mw / 2, -mh / 2, mw, mh);
      cctx.restore();
      return;
    }
    // Procedural fallback
    cctx.fillStyle = '#5c3416';
    cctx.strokeStyle = palette.outline;
    cctx.lineWidth = 2.4;
    cctx.beginPath();
    cctx.ellipse(mx, my, m.rx, m.ry, 0, 0, Math.PI * 2);
    cctx.fill();
    cctx.stroke();
  });

  // Static bridges in Two Bridges
  if (currentMap === 'puentes') {
    BRIDGES.forEach((b) => {
      const bw = b.xMax - b.xMin;
      const bh = (RIVER_BOTTOM - RIVER_TOP) + 22;

      cctx.fillStyle = 'rgba(15, 65, 68, 0.35)';
      roundRect(cctx, b.xMin + 5, RIVER_TOP - 1, bw, bh - 4, 5);
      cctx.fill();

      cctx.fillStyle = '#c48342';
      cctx.strokeStyle = palette.outline;
      cctx.lineWidth = 3;
      roundRect(cctx, b.xMin, RIVER_TOP - 11, bw, bh, 5);
      cctx.fill();
      cctx.stroke();

      for (let py = RIVER_TOP - 3; py < RIVER_BOTTOM + 7; py += 10) {
        cctx.fillStyle = py % 20 === 0 ? '#d49552' : '#b37134';
        cctx.fillRect(b.xMin + 4, py, bw - 8, 8);
        cctx.strokeStyle = '#5c3416';
        cctx.lineWidth = 1.6;
        cctx.beginPath();
        cctx.moveTo(b.xMin + 3, py); cctx.lineTo(b.xMax - 3, py);
        cctx.stroke();
      }

      cctx.fillStyle = '#824b22';
      cctx.strokeStyle = palette.outline;
      cctx.lineWidth = 2;
      cctx.fillRect(b.xMin - 2, RIVER_TOP - 11, 6, bh);
      cctx.strokeRect(b.xMin - 2, RIVER_TOP - 11, 6, bh);
      cctx.fillRect(b.xMax - 4, RIVER_TOP - 11, 6, bh);
      cctx.strokeRect(b.xMax - 4, RIVER_TOP - 11, 6, bh);

      [RIVER_TOP - 10, RIVER_CENTER, RIVER_BOTTOM + 10].forEach((postY) => {
        cctx.fillStyle = '#a46434';
        cctx.beginPath();
        cctx.arc(b.xMin + 1, postY, 4.8, 0, Math.PI * 2);
        cctx.arc(b.xMax - 1, postY, 4.8, 0, Math.PI * 2);
        cctx.fill();
        cctx.stroke();
      });
    });
  }

  // Static Central Hill (Tiny Swords plateau + ramps)
  if (currentMap === 'colina') {
    const w = HILL.xMax - HILL.xMin;
    const h = HILL.yMax - HILL.yMin;
    cctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    roundRect(cctx, HILL.xMin - 4, HILL.yMin + 18, w + 8, h + 14, 12);
    cctx.fill();

    if (sheet) {
      cctx.imageSmoothingEnabled = false;
      drawTilemapPlateau(cctx, sheet, HILL.xMin, HILL.yMin, w, h, 5, 3, 4, 24);
    } else {
      cctx.fillStyle = '#84cc52';
      cctx.strokeStyle = palette.outline;
      cctx.lineWidth = 3;
      roundRect(cctx, HILL.xMin, HILL.yMin, w, h, 14);
      cctx.fill();
      cctx.stroke();
    }

    HILL.ramps.forEach((r) => {
      const rw = r.xMax - r.xMin;
      const rh = r.yMax - r.yMin;
      if (sheet) {
        const isLeftRamp = r.xMin < WORLD_W / 2;
        const sc = isLeftRamp ? 0 : 3;
        const drawX = isLeftRamp ? r.xMin - 4 : r.xMin - 2;
        const drawW = rw + 8;
        const tileH = (rh + 24) / 2;
        cctx.imageSmoothingEnabled = false;
        drawTile(cctx, sheet, sc, 4, drawX, r.yMin - 6, drawW, tileH, 0.6);
        drawTile(cctx, sheet, sc, 5, drawX, r.yMin - 6 + tileH - 1, drawW, tileH, 0.6);
      } else {
        cctx.fillStyle = '#d9b97e';
        cctx.strokeStyle = palette.outline;
        cctx.lineWidth = 2.6;
        roundRect(cctx, r.xMin, r.yMin, rw, rh, 5);
        cctx.fill();
        cctx.stroke();
      }
    });

    cctx.fillStyle = 'rgba(26, 62, 14, 0.65)';
    cctx.font = '700 10px Cinzel, Georgia, serif';
    cctx.textAlign = 'center';
    cctx.fillText('▲ +20% ALCANCE ▲', WORLD_W / 2, WORLD_H / 2 + 4);
  }

  if (currentMap !== 'puentes') {
    cctx.save();
    cctx.setLineDash([8, 8]);
    cctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    cctx.lineWidth = 2.5;
    cctx.beginPath();
    cctx.moveTo(26, WORLD_H / 2); cctx.lineTo(WORLD_W - 26, WORLD_H / 2);
    cctx.stroke();
    cctx.restore();
  }

  cctx.restore();

  terrainCache.key = cacheKey;
  return terrainCache.canvas;
}

export function drawArenaGround(ctx, state, viewerTeam, flipped, dpr = 1) {
  const { currentMap, phase } = state;
  const t = state.animTime || 0;
  const foamImg = getSprite(TERRAIN_SPRITES.waterFoam);

  // 1. Animated foam around the islands
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (currentMap === 'puentes') {
    const northH = RIVER_TOP - 16;
    const southY = RIVER_BOTTOM + 2;
    const southH = WORLD_H - southY - 26;
    drawTilemapFoamRect(ctx, foamImg, 12, 12, WORLD_W - 24, northH + 14, 8, 6, t);
    drawTilemapFoamRect(ctx, foamImg, 12, southY, WORLD_W - 24, southH + 14, 8, 6, t);

    // Subtle ripples in the channel
    const flow = (t * 24) % 48;
    ctx.fillStyle = 'rgba(235, 252, 250, 0.45)';
    for (let wx = -24 + flow; wx < WORLD_W + 24; wx += 48) {
      ctx.fillRect(Math.round(wx), RIVER_CENTER - 7, 14, 3);
      ctx.fillRect(Math.round(wx + 22), RIVER_CENTER + 7, 12, 3);
    }
  } else {
    drawTilemapFoamRect(ctx, foamImg, 12, 12, WORLD_W - 24, WORLD_H - 26, 8, 12, t);
  }

  // 2. Single blit of pre-rendered static terrain at DPR resolution
  const staticCanvas = getOrBakeStaticTerrain(state, flipped, dpr);
  ctx.drawImage(staticCanvas, 0, 0, WORLD_W, WORLD_H);
  ctx.restore();

  // 3. Animated bubbles in mud pits (Ruins)
  MAPS[currentMap].muds.forEach((m, idx) => {
    const mx = vx(m.x, flipped);
    const my = vy(m.y, flipped);
    const bubblePhase = (t * 0.9 + idx * 1.7) % 1;
    const br = 2 + Math.sin(bubblePhase * Math.PI) * 2.4;
    ctx.strokeStyle = `rgba(217, 119, 6, ${0.65 * Math.sin(bubblePhase * Math.PI)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(mx + m.rx * 0.22, my + m.ry * 0.15, br, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 4. Player deployment zone
  const myBounds = getDeployBounds(currentMap, 'blue');
  const isRedViewer = viewerTeam === 'red';
  ctx.fillStyle = isRedViewer ? 'rgba(220, 38, 38, 0.11)' : 'rgba(37, 99, 235, 0.11)';
  ctx.strokeStyle = isRedViewer ? 'rgba(254, 202, 202, 0.65)' : 'rgba(191, 219, 254, 0.65)';
  ctx.lineWidth = 2.2;
  roundRect(
    ctx,
    myBounds.xMin,
    myBounds.yMin,
    myBounds.xMax - myBounds.xMin,
    myBounds.yMax - myBounds.yMin,
    12
  );
  ctx.fill();
  if (phase === 'prep') ctx.stroke();

  // 5. Animated ambient decor (sea rocks, rubber duck, sheep, trees)
  drawBattleAmbientProps(ctx, currentMap, t, flipped);
}

export function drawRock(ctx, rk, currentMap, flipped) {
  const rx = vx(rk.x, flipped);
  const ry = vy(rk.y, flipped);
  const r = rk.r;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(rx + 2, ry + r * 0.45, r * 1.08, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  if (currentMap === 'ruinas') {
    // Tiny Swords pixel-art broken walls
    const ruinImg = getSprite(TERRAIN_SPRITES.ruinWall);
    if (ruinImg) {
      const rw = r * 2.85;
      const rh = r * 2.05;
      const flipWall = Math.abs(Math.round(rk.x + rk.y)) % 2 === 1;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(rx, ry - r * 0.18);
      if (flipWall) ctx.scale(-1, 1);
      ctx.drawImage(ruinImg, -rw / 2, -rh / 2, rw, rh);
      ctx.restore();
      return;
    }
    // Procedural fallback
    const w = r * 1.95;
    const h = r * 1.45;
    const x0 = rx - w / 2;
    const y0 = ry - h * 0.65;
    ctx.fillStyle = '#52606d';
    ctx.strokeStyle = '#1f2933';
    ctx.lineWidth = 2.4;
    roundRect(ctx, x0, y0 + 5, w, h, 5);
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Organic rock (Tiny Swords sprite in Ambush Forest, with procedural fallback)
  const rockIdx = Math.abs(Math.round(rk.x + rk.y)) % TERRAIN_SPRITES.rocks.length;
  const rockImg = getSprite(TERRAIN_SPRITES.rocks[rockIdx]);
  if (rockImg) {
    const size = r * 2.55;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(rockImg, rx - size / 2, ry - size / 2 - 2, size, size);
    ctx.restore();
    return;
  }

  // Procedural fallback
  ctx.fillStyle = '#57534e';
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const sides = 7;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + 0.25;
    const rad = r * (i % 2 === 0 ? 1.02 : 0.88);
    const px = rx + Math.cos(a) * rad;
    const py = ry - 4 + Math.sin(a) * rad * 0.92;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lit top facet
  ctx.fillStyle = '#a8a29e';
  ctx.beginPath();
  ctx.ellipse(rx - r * 0.16, ry - r * 0.32, r * 0.58, r * 0.38, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Forest green moss patch
  ctx.fillStyle = '#4d7c0f';
  ctx.beginPath();
  ctx.ellipse(rx + r * 0.28, ry - r * 0.45, r * 0.34, r * 0.2, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBush(ctx, b, flipped, t) {
  const bx = vx(b.x, flipped);
  const by = vy(b.y, flipped);
  const r = b.r;

  // Animated Tiny Swords bush (8 frames of 128x128)
  const bushSrc = Math.round(b.x) % 2 === 0 ? TERRAIN_SPRITES.bush1 : TERRAIN_SPRITES.bush2;
  const bushImg = getSprite(bushSrc);
  if (bushImg) {
    const frame = Math.floor(t * 7 + b.x * 0.1) % 8;
    const size = r * 3.1;
    ctx.save();
    ctx.globalAlpha = 0.94;
    drawSpriteFrame(ctx, bushImg, frame, 128, bx, by - 4, size, size, false);
    ctx.restore();
    return;
  }

  const sway = Math.sin(t * 2.1 + b.x * 0.05) * 1.4;

  ctx.save();
  // Soft shadow beneath bush
  ctx.fillStyle = 'rgba(20, 83, 45, 0.26)';
  ctx.beginPath();
  ctx.ellipse(bx, by + r * 0.36, r * 1.04, r * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.9;
  // Dark base canopy (organic multi-lobe)
  ctx.fillStyle = '#14532d';
  ctx.strokeStyle = '#052e16';
  ctx.lineWidth = 2;
  const lobes = [
    { ox: -r * 0.42, oy: r * 0.1, rr: r * 0.56 },
    { ox: r * 0.42, oy: r * 0.08, rr: r * 0.54 },
    { ox: 0, oy: -r * 0.25, rr: r * 0.68 },
    { ox: 0, oy: r * 0.16, rr: r * 0.62 }
  ];
  lobes.forEach((l) => {
    ctx.beginPath();
    ctx.arc(bx + l.ox + sway * 0.4, by + l.oy, l.rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Mid-tone vibrant green canopy
  ctx.fillStyle = '#15803d';
  lobes.forEach((l) => {
    ctx.beginPath();
    ctx.arc(bx + l.ox * 0.82 + sway * 0.7, by + l.oy - 2, l.rr * 0.84, 0, Math.PI * 2);
    ctx.fill();
  });

  // Lit upper leaves
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(bx - r * 0.25 + sway, by - r * 0.26, r * 0.42, 0, Math.PI * 2);
  ctx.arc(bx + r * 0.22 + sway, by - r * 0.18, r * 0.36, 0, Math.PI * 2);
  ctx.fill();

  // Small decorative berries
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.arc(bx - r * 0.22 + sway, by - r * 0.06, 2.2, 0, Math.PI * 2);
  ctx.arc(bx + r * 0.28 + sway, by + r * 0.06, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

