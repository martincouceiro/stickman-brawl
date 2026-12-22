import {
  WORLD_W,
  WORLD_H,
  RIVER_TOP,
  RIVER_BOTTOM,
  RIVER_CENTER,
  BRIDGES,
  HILL,
  MAPS,
  UNIT_TYPES,
  DEFENSE_SLOTS,
  DEFENSE_PATHS
} from './config.js';
import { getDeployBounds, isValidDeploySpot } from './terrain.js';
import {
  BUILDING_SPRITES,
  TERRAIN_SPRITES,
  FX_SPRITES,
  getSprite,
  getSpriteLoadVersion,
  getUnitSheetSpec,
  drawSpriteFrame
} from './sprites.js';

// Caché offscreen del terreno estático (reduce ~160 drawImage/frame a 1 solo blit)
const terrainCache = {
  canvas: null,
  key: ''
};
let cachedWaterPattern = null;
let cachedWaterPatternCtx = null;

const MAP_PALETTES = {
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

function vx(x, flipped) {
  return flipped ? WORLD_W - x : x;
}

function vy(y, flipped) {
  return flipped ? WORLD_H - y : y;
}

function drawTinyHealthBar(ctx, bx, by, bw, bh, ratio, fillColor, hiColor, isLarge = false) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const pad = isLarge ? 2.5 : 1.5;

  // Borde oscuro pixel-art + marco de madera tallada estilo Tiny Swords
  ctx.fillStyle = '#1e1b18';
  roundRect(ctx, bx - pad - 1, by - pad - 1, bw + (pad + 1) * 2, bh + (pad + 1) * 2, isLarge ? 4 : 2.5);
  ctx.fill();

  if (isLarge) {
    ctx.fillStyle = '#d4a36a';
    roundRect(ctx, bx - pad, by - pad, bw + pad * 2, bh + pad * 2, 3);
    ctx.fill();
  }

  // Fondo hundido oscuro
  ctx.fillStyle = '#241714';
  roundRect(ctx, bx - 0.5, by - 0.5, bw + 1, bh + 1, 2);
  ctx.fill();

  // Relleno de vida + brillo superior
  const fw = bw * clamped;
  if (fw > 0.5) {
    ctx.fillStyle = fillColor;
    roundRect(ctx, bx, by, fw, bh, 1.5);
    ctx.fill();

    ctx.fillStyle = hiColor;
    ctx.fillRect(bx + 1, by + 0.5, Math.max(0, fw - 2), Math.max(1.2, bh * 0.32));
  }
}

function roundRect(ctx, x, y, w, h, r) {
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

function drawSmoothWaypointRoad(ctx, pts) {
  if (!pts || pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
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
      for (const pts of roads) drawSmoothWaypointRoad(ctx, pts);
      ctx.restore();
    };
    // Camino empedrado/tierra estilo Kingdom Rush con bordes tallados y marcas de paso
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
  // Borde de arena oscuro + interior cálido (estilo camino Tiny Swords)
  drawStroke(baseW + 6, palette.pathEdge);
  drawStroke(baseW, palette.pathMain);
}

const SRC_TILE = 64;

function drawTinyTile(ctx, sheet, sc, sr, dx, dy, tw, th) {
  ctx.drawImage(
    sheet,
    sc * SRC_TILE,
    sr * SRC_TILE,
    SRC_TILE,
    SRC_TILE,
    Math.floor(dx),
    Math.floor(dy),
    Math.ceil(tw) + 0.6,
    Math.ceil(th) + 0.6
  );
}

function drawTilemapFoamRect(ctx, foamImg, x, y, w, h, cols, rows, t) {
  if (!foamImg) return;
  const frame = Math.floor(t * 9) % 16;
  const sx = frame * 192;
  const tw = w / cols;
  const th = h / rows;
  const fw = tw * 2.15;
  const fh = th * 2.15;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r !== 0 && r !== rows - 1 && c !== 0 && c !== cols - 1) continue;
      const cx = x + (c + 0.5) * tw;
      const cy = y + (r + 0.5) * th;
      ctx.drawImage(foamImg, sx, 0, 192, 192, cx - fw / 2, cy - fh / 2, fw, fh);
    }
  }
}

function drawTilemapPlateau(ctx, sheet, x, y, w, h, cols, rows, cliffRow = 5, cliffH = 26) {
  const tw = w / cols;
  const th = h / rows;

  // Meseta superior (cols 5..7, rows 0..2)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sc = c === 0 ? 5 : c === cols - 1 ? 7 : 6;
      const sr = r === 0 ? 0 : r === rows - 1 ? 2 : 1;
      drawTinyTile(ctx, sheet, sc, sr, x + c * tw, y + r * th, tw, th);
    }
  }

  // Acantilado de piedra gris-azulada Tiny Swords en el borde inferior
  if (cliffH > 0) {
    for (let c = 0; c < cols; c++) {
      const sc = c === 0 ? 5 : c === cols - 1 ? 7 : 6;
      drawTinyTile(ctx, sheet, sc, cliffRow, x + c * tw, y + h - 4, tw, cliffH);
    }
  }
}

function drawBattleAmbientProps(ctx, currentMap, t, flipped) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const drawCentered = (img, sx, sy, sw, sh, wx, wy, dw, dh) => {
    const px = vx(wx, flipped);
    const py = vy(wy, flipped);
    ctx.drawImage(img, sx, sy, sw, sh, px - dw / 2, py - dh / 2, dw, dh);
  };

  // Rocas marinas animadas y patito en los bordes del agua (fuera de la zona jugable)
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

  // Patito de goma flotando cerca del río en Dos Puentes o en la esquina marina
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

  // Recursos ambientales discretos en las esquinas seguras de la isla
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

  // Árboles animados Tiny Swords en las 4 esquinas exteriores (sin estorbar el combate)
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

  // 1. Meseta principal Tiny Swords (sin espuma, la espuma animada se pinta debajo en vivo)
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

  // 2. Detalles estáticos recortados dentro de la isla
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

  // Base estática de charcos de barro (sprite Tiny Swords)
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
    // Fallback procedural
    cctx.fillStyle = '#5c3416';
    cctx.strokeStyle = palette.outline;
    cctx.lineWidth = 2.4;
    cctx.beginPath();
    cctx.ellipse(mx, my, m.rx, m.ry, 0, 0, Math.PI * 2);
    cctx.fill();
    cctx.stroke();
  });

  // Puentes estáticos en Dos Puentes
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

  // Colina Central estática (meseta + rampas Tiny Swords)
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
        drawTinyTile(cctx, sheet, sc, 4, drawX, r.yMin - 6, drawW, tileH);
        drawTinyTile(cctx, sheet, sc, 5, drawX, r.yMin - 6 + tileH - 1, drawW, tileH);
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
    cctx.font = 'bold 11px Fredoka, sans-serif';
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

function drawArenaGround(ctx, state, viewerTeam, flipped, dpr = 1) {
  const { currentMap, phase } = state;
  const t = state.animTime || 0;
  const foamImg = getSprite(TERRAIN_SPRITES.waterFoam);

  // 1. Espuma animada alrededor de las islas
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (currentMap === 'puentes') {
    const northH = RIVER_TOP - 16;
    const southY = RIVER_BOTTOM + 2;
    const southH = WORLD_H - southY - 26;
    drawTilemapFoamRect(ctx, foamImg, 12, 12, WORLD_W - 24, northH + 14, 8, 6, t);
    drawTilemapFoamRect(ctx, foamImg, 12, southY, WORLD_W - 24, southH + 14, 8, 6, t);

    // Ondas sutiles en el canal
    const flow = (t * 24) % 48;
    ctx.fillStyle = 'rgba(235, 252, 250, 0.45)';
    for (let wx = -24 + flow; wx < WORLD_W + 24; wx += 48) {
      ctx.fillRect(Math.round(wx), RIVER_CENTER - 7, 14, 3);
      ctx.fillRect(Math.round(wx + 22), RIVER_CENTER + 7, 12, 3);
    }
  } else {
    drawTilemapFoamRect(ctx, foamImg, 12, 12, WORLD_W - 24, WORLD_H - 26, 8, 12, t);
  }

  // 2. Blit único del terreno estático pre-renderizado a resolución DPR
  const staticCanvas = getOrBakeStaticTerrain(state, flipped, dpr);
  ctx.drawImage(staticCanvas, 0, 0, WORLD_W, WORLD_H);
  ctx.restore();

  // 3. Burbujas animadas en charcos de barro (Ruinas)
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

  // 4. Zona de despliegue propia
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

  // 5. Decoración ambiental animada (rocas marinas, patito, ovejas, árboles)
  drawBattleAmbientProps(ctx, currentMap, t, flipped);
}

function drawRock(ctx, rk, currentMap, flipped) {
  const rx = vx(rk.x, flipped);
  const ry = vy(rk.y, flipped);
  const r = rk.r;

  // Sombra en el suelo
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(rx + 2, ry + r * 0.45, r * 1.08, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  if (currentMap === 'ruinas') {
    // Muros rotos pixel-art estilo Tiny Swords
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
    // Fallback procedural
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

  // Roca orgánica (Tiny Swords sprite en Bosque Emboscada, con fallback procedural)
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

  // Fallback procedural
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

  // Faceta superior iluminada
  ctx.fillStyle = '#a8a29e';
  ctx.beginPath();
  ctx.ellipse(rx - r * 0.16, ry - r * 0.32, r * 0.58, r * 0.38, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Parche de musgo verde bosque
  ctx.fillStyle = '#4d7c0f';
  ctx.beginPath();
  ctx.ellipse(rx + r * 0.28, ry - r * 0.45, r * 0.34, r * 0.2, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBush(ctx, b, flipped, t) {
  const bx = vx(b.x, flipped);
  const by = vy(b.y, flipped);
  const r = b.r;

  // Arbusto animado de Tiny Swords (8 frames de 128x128)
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
  // Sombra suave bajo el arbusto
  ctx.fillStyle = 'rgba(20, 83, 45, 0.26)';
  ctx.beginPath();
  ctx.ellipse(bx, by + r * 0.36, r * 1.04, r * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.9;
  // Copa base oscura (multi-lóbulo orgánico)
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

  // Copa media verde vivo
  ctx.fillStyle = '#15803d';
  lobes.forEach((l) => {
    ctx.beginPath();
    ctx.arc(bx + l.ox * 0.82 + sway * 0.7, by + l.oy - 2, l.rr * 0.84, 0, Math.PI * 2);
    ctx.fill();
  });

  // Hojas iluminadas arriba
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(bx - r * 0.25 + sway, by - r * 0.26, r * 0.42, 0, Math.PI * 2);
  ctx.arc(bx + r * 0.22 + sway, by - r * 0.18, r * 0.36, 0, Math.PI * 2);
  ctx.fill();

  // Pequeñas bayas decorativas
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.arc(bx - r * 0.22 + sway, by - r * 0.06, 2.2, 0, Math.PI * 2);
  ctx.arc(bx + r * 0.28 + sway, by + r * 0.06, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDefenseSlots(ctx, state, t, dragPreview) {
  if (state.gameMode !== 'defense') return;
  const slots = DEFENSE_SLOTS[state.currentMap] || DEFENSE_SLOTS.pradera;
  const isPrep = state.phase === 'prep';
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
  const selectedDef = UNIT_TYPES[state.selectedUnitType];
  const canAffordDuringBattle =
    !isPrep && state.phase === 'battle' && selectedDef && state.blueGold >= selectedDef.cost;

  // Qué casillas están ocupadas por unidades azules vivas
  const occupiedIds = new Set();
  for (const u of state.units) {
    if (u.team !== 'blue' || u.hp <= 0) continue;
    if (u.slotId) occupiedIds.add(u.slotId);
    else {
      for (const s of slots) {
        if (Math.hypot(u.x - s.x, u.y - s.y) < 16) occupiedIds.add(s.id);
      }
    }
  }

  // Casilla más cercana al puntero (para iluminarla al pasar el dedo/ratón)
  let hoverSlotId = null;
  if ((isPrep || canAffordDuringBattle) && state.pointerWorld.active && !dragPreview) {
    let bestD = 42;
    for (const s of slots) {
      const d = Math.hypot(state.pointerWorld.x - s.x, state.pointerWorld.y - s.y);
      if (d < bestD) { bestD = d; hoverSlotId = s.id; }
    }
  }

  ctx.save();
  for (const s of slots) {
    const occupied = occupiedIds.has(s.id);
    const isDragTarget = dragPreview && dragPreview.targetSlotId === s.id;
    const isHovered = hoverSlotId === s.id;

    if (!isPrep) {
      if (canAffordDuringBattle && !occupied) {
        // Durante combate con oro disponible: resaltar casillas libres para reforzar al instante
        ctx.globalAlpha = isHovered ? 0.92 : 0.55 + pulse * 0.2;
        ctx.fillStyle = isHovered ? 'rgba(254, 243, 199, 0.72)' : 'rgba(214, 198, 165, 0.36)';
        ctx.strokeStyle = isHovered ? '#f59e0b' : '#2563eb';
        ctx.lineWidth = isHovered ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, 15.5, 8.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Casilla ocupada o sin oro: marca de piedra muy discreta
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#c4b18a';
        ctx.strokeStyle = '#3b200e';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, 14.5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      continue;
    }

    // Sombra suave bajo la casilla
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(20, 14, 8, 0.24)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 2, 16.5, 9.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base de piedra tallada estilo Tiny Swords (más integrada con el césped y camino)
    ctx.fillStyle = isDragTarget
      ? (occupied ? 'rgba(251, 191, 36, 0.85)' : 'rgba(52, 211, 153, 0.85)')
      : isHovered && !occupied
        ? 'rgba(254, 243, 199, 0.82)'
        : occupied
          ? 'rgba(147, 197, 253, 0.42)'
          : 'rgba(218, 200, 162, 0.58)';
    ctx.strokeStyle = isDragTarget
      ? (occupied ? '#b45309' : '#047857')
      : occupied
        ? '#1d4ed8'
        : '#5c4028';
    ctx.lineWidth = isDragTarget || isHovered ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 15.5, 8.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Anillo interior pulsante en casillas libres
    if (!occupied) {
      ctx.strokeStyle = isDragTarget
        ? '#ecfdf5'
        : `rgba(37, 99, 235, ${(0.28 + pulse * 0.34).toFixed(2)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, 9.5, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawGhostPreview(ctx, state, viewerTeam, flipped) {
  const { pointerWorld, phase, currentMap, selectedUnitType } = state;
  if (!pointerWorld.active || phase === 'ended') return;
  // En Defiende la Torre las casillas tácticas ya muestran la vista previa limpia
  if (state.gameMode === 'defense') return;

  if (!isValidDeploySpot(currentMap, pointerWorld.x, pointerWorld.y, viewerTeam)) return;
  const team = viewerTeam;

  const px = vx(pointerWorld.x, flipped);
  const py = vy(pointerWorld.y, flipped);
  const def = UNIT_TYPES[selectedUnitType];

  ctx.save();
  ctx.globalAlpha = 0.48;
  ctx.strokeStyle = team === 'blue' ? '#2563eb' : '#dc2626';
  ctx.fillStyle = team === 'blue' ? 'rgba(37, 99, 235, 0.24)' : 'rgba(220, 38, 38, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px, py, def.w * 0.78, 8, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  roundRect(ctx, px - def.w / 2, py - def.h, def.w, def.h, def.w / 2);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawDefenseTower(ctx, banner, state, t) {
  const x = banner.x;
  const y = banner.y;
  const isHit = banner.hitFlash > 0.2;

  // Anillo sutil de alcance de la torre durante la preparación
  if (state.phase === 'prep') {
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, state.defense.towerRange, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Sombra
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 36, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  const towerImg = getSprite(BUILDING_SPRITES.blue_tower);
  if (towerImg) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(towerImg, x - 34, y - 92, 68, 108);
    if (isHit) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55;
      ctx.drawImage(towerImg, x - 34, y - 92, 68, 108);
    }
    ctx.restore();
  } else {
    // Fallback procedural
    ctx.fillStyle = isHit ? '#ffffff' : '#64748b';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2.6;
    roundRect(ctx, x - 28, y - 34, 56, 40, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isHit ? '#ffffff' : '#94a3b8';
    [-28, -8, 12].forEach((ox) => {
      roundRect(ctx, x + ox, y - 42, 16, 11, 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = '#78350f';
    roundRect(ctx, x - 9, y - 16, 18, 22, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Barra de vida de la Torre (estilo madera tallada Tiny Swords)
  const bw = 78;
  const bh = 8;
  drawTinyHealthBar(ctx, x - bw / 2, y + 14, bw, bh, banner.hp / banner.maxHp, '#2563eb', '#7dd3fc', true);
}

function drawEnemyPortal(ctx, banner, t) {
  const x = banner.x;
  const y = banner.y - 12;

  const darkCastle = getSprite(BUILDING_SPRITES.black_castle);
  if (darkCastle) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(darkCastle, x - 56, y - 54, 112, 88);
    ctx.restore();
    return;
  }

  const pulse = 0.85 + Math.sin(t * 4) * 0.15;

  // Sombra
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 38, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arco de piedra oscura
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x, y + 10, 30, Math.PI, 0);
  ctx.lineTo(x + 30, y + 14);
  ctx.lineTo(x - 30, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Vórtice carmesí pulsante
  ctx.fillStyle = `rgba(220, 38, 38, ${0.75 * pulse})`;
  ctx.beginPath();
  ctx.arc(x, y + 10, 20, Math.PI, 0);
  ctx.lineTo(x + 20, y + 14);
  ctx.lineTo(x - 20, y + 14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = `rgba(251, 146, 60, ${0.65 * pulse})`;
  ctx.beginPath();
  ctx.arc(x, y + 10, 11 * pulse, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
}

function drawBanner(ctx, banner, team, viewerTeam, flipped, t) {
  const isBlue = team === 'blue';
  const isBottom = team === viewerTeam;
  const bxCenter = vx(banner.x, flipped);
  const byCenter = vy(banner.y, flipped);
  const isHit = banner.hitFlash > 0.2;

  const castleImg = getSprite(isBlue ? BUILDING_SPRITES.blue_castle : BUILDING_SPRITES.red_castle);
  if (castleImg) {
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(bxCenter, byCenter + 6, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(castleImg, bxCenter - 48, byCenter - 66, 96, 77);
    if (isHit) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55;
      ctx.drawImage(castleImg, bxCenter - 48, byCenter - 66, 96, 77);
    }
    ctx.restore();

    const bw = 68;
    const bh = 7;
    drawTinyHealthBar(
      ctx,
      bxCenter - bw / 2,
      byCenter + 14,
      bw,
      bh,
      banner.hp / banner.maxHp,
      isBlue ? '#2563eb' : '#dc2626',
      isBlue ? '#7dd3fc' : '#fda4af',
      true
    );
    return;
  }

  const color = isHit ? '#ffffff' : (isBlue ? '#2563eb' : '#dc2626');
  const trimColor = isBlue ? '#93c5fd' : '#fca5a5';
  const wave = Math.sin(t * 4.2 + (isBlue ? 0 : 1.8)) * 3.5;

  // Sombra
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(bxCenter, byCenter + 4, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pedestal de piedra en dos niveles
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.4;
  roundRect(ctx, bxCenter - 19, byCenter - 9, 38, 12, 4);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  roundRect(ctx, bxCenter - 13, byCenter - 15, 26, 8, 3);
  ctx.fill(); ctx.stroke();

  // Mástil con punta dorada
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(bxCenter, byCenter - 14); ctx.lineTo(bxCenter, byCenter - 60);
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(bxCenter, byCenter - 62, 4, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Estandarte ondeando al viento
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(bxCenter, byCenter - 58);
  ctx.quadraticCurveTo(bxCenter + 16, byCenter - 55 + wave * 0.5, bxCenter + 33, byCenter - 47 + wave);
  ctx.lineTo(bxCenter + 26, byCenter - 42 + wave * 0.7);
  ctx.quadraticCurveTo(bxCenter + 14, byCenter - 36 + wave * 0.3, bxCenter, byCenter - 33);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Franja heráldica
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bxCenter + 4, byCenter - 45);
  ctx.lineTo(bxCenter + 21, byCenter - 45 + wave * 0.6);
  ctx.stroke();

  // Barra de vida sobre el estandarte
  const bw = 64;
  const bh = 7;
  const bx = bxCenter - bw / 2;
  const by = isBottom ? byCenter + 13 : byCenter - 76;
  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  roundRect(ctx, bx - 1.5, by - 1.5, bw + 3, bh + 3, 3);
  ctx.fill();
  ctx.fillStyle = isBlue ? '#3b82f6' : '#ef4444';
  roundRect(ctx, bx, by, bw * Math.max(0, banner.hp / banner.maxHp), bh, 2);
  ctx.fill();
}

function drawHeadgear(ctx, u, w, h, primary, accent, facing) {
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2;

  if (u.type === 'espadachin') {
    ctx.fillStyle = accent;
    ctx.fillRect(-w / 2 + 1, -h + 3, w - 2, 4.5);
    ctx.strokeRect(-w / 2 + 1, -h + 3, w - 2, 4.5);
  } else if (u.type === 'escudero') {
    ctx.fillStyle = '#94a3b8';
    roundRect(ctx, -w / 2 - 1, -h - 3, w + 2, 11, 4);
    ctx.fill(); ctx.stroke();
  } else if (u.type === 'lancero') {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 1, -h + 5);
    ctx.lineTo(0, -h - 9);
    ctx.lineTo(w / 2 + 1, -h + 5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (u.type === 'arquero') {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(0, -h + 5, w * 0.55, Math.PI, 0);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-facing * 5, -h + 1);
    ctx.lineTo(-facing * 12, -h - 8);
    ctx.stroke();
  } else if (u.type === 'mago') {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-w * 0.75, -h + 4);
    ctx.lineTo(0, -h - 14);
    ctx.lineTo(w * 0.75, -h + 4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (u.type === 'asesino') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-w / 2 + 1, -h + 11, w - 2, 6);
  } else if (u.type === 'curandero') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -h + 6, w * 0.58, Math.PI, 0);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-1.5, -h - 2, 3, 7);
    ctx.fillRect(-3.5, -h, 7, 3);
  }
}

function drawFloatingWeapon(ctx, u, w, h, accent, facing, lookX, lookY) {
  const f = facing;
  const swing = Math.sin(u.attackAnim * Math.PI);
  ctx.save();
  ctx.translate(f * (w / 2 + 6), -h * 0.45);
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2;

  if (u.type === 'espadachin') {
    ctx.rotate(f * (0.3 + swing * 1.1));
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-2, -14, 4, 15);
    ctx.strokeRect(-2, -14, 4, 15);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-5, 0, 10, 3);
  } else if (u.type === 'escudero') {
    ctx.translate(lookX * (swing * 4), lookY * (swing * 4) + 2);
    ctx.fillStyle = u.shieldFlash > 0.2 ? '#ffffff' : '#64748b';
    roundRect(ctx, -6, -10, 12, 18, 3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-3, -6, 6, 10);
  } else if (u.type === 'lancero') {
    const ang = Math.atan2(lookY, lookX);
    ctx.rotate(ang);
    ctx.translate(swing * 12, 0);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(24, 0);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(24, -4); ctx.lineTo(32, 0); ctx.lineTo(24, 4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (u.type === 'arquero') {
    const ang = Math.atan2(lookY, lookX);
    ctx.rotate(ang);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 10, -1.1, 1.1);
    ctx.stroke();
  } else if (u.type === 'mago') {
    ctx.rotate(f * (swing * 0.4));
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 10); ctx.lineTo(0, -14);
    ctx.stroke();
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.arc(0, -16, 4.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else if (u.type === 'asesino') {
    ctx.rotate(f * (0.4 + swing * 1.2));
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(3, 2); ctx.lineTo(-3, 2); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(-f * (w / 2 + 5), -h * 0.4);
    ctx.rotate(-f * 0.5);
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(2.5, 2); ctx.lineTo(-2.5, 2); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (u.type === 'curandero') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 10); ctx.lineTo(0, -12);
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-2, -18, 4, 10);
    ctx.fillRect(-5, -15, 10, 4);
  }
  ctx.restore();
}

function drawCapsuleUnit(ctx, u, viewerTeam, isMultiplayer, flipped, t = 0) {
  const def = UNIT_TYPES[u.type];
  const isBlue = u.team === 'blue';
  const isFriendly = u.team === viewerTeam;
  const primaryColor = u.type === 'asesino'
    ? (isBlue ? '#1e293b' : '#3b151e')
    : (isBlue ? '#2563eb' : '#dc2626');
  const accentColor = isBlue ? '#60a5fa' : '#f87171';
  const hillY = u.onHill ? 10 : 0;

  const isStealthed = u.inBush && u.revealTimer <= 0;
  if (isMultiplayer && !isFriendly && isStealthed) return;

  const ux = vx(u.x, flipped);
  const uy = vy(u.y, flipped);
  const lookX = flipped ? -u.lookX : u.lookX;
  const lookY = flipped ? -u.lookY : u.lookY;
  const facing = flipped ? -u.facing : u.facing;

  ctx.save();
  if (isStealthed) {
    ctx.globalAlpha = isFriendly ? 0.55 : 0.35;
  }

  const unitScale = u.isBoss ? 1.48 : 1;

  // 1. Sombra ovalada en el suelo
  const shadowScale = Math.max(0.45, 1 - u.z / 160) * unitScale;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.beginPath();
  ctx.ellipse(ux, uy + 2 - hillY, (def.w * 0.68) * shadowScale, 5.8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Aro sutil de equipo bajo el Mago morado (o Jefes) para distinguir bando al instante
  if (u.type === 'mago' || u.isBoss) {
    ctx.strokeStyle = isBlue ? 'rgba(56, 189, 248, 0.85)' : 'rgba(248, 113, 113, 0.85)';
    ctx.lineWidth = u.isBoss ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.ellipse(ux, uy + 2 - hillY, 15 * unitScale, 6.2 * unitScale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Aura cian de Círculo Arcano
  if (u.shield > 0) {
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.85)';
    ctx.fillStyle = 'rgba(6, 182, 212, 0.20)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ux, uy - hillY - u.z - 16 * unitScale, 20 * unitScale, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  // Intentar renderizar sprite animado de Tiny Swords
  const spec = getUnitSheetSpec(u.type, u.team);
  let anim = spec ? spec.idle : null;
  let frameIdx = 0;
  if (spec) {
    if (u.attackAnim > 0.05) {
      anim = spec.attack;
      if (anim.frames === 2) {
        // Mostrar inmediatamente la pose de golpe y volver a guardia al final
        frameIdx = u.attackAnim > 0.22 ? 1 : 0;
      } else {
        frameIdx = Math.min(anim.frames - 1, Math.floor((1 - u.attackAnim) * anim.frames));
      }
    } else if (u.isMoving) {
      anim = spec.run;
      frameIdx = Math.floor(Math.abs(u.walkPhase * 1.4)) % anim.frames;
    } else {
      anim = spec.idle;
      frameIdx = Math.floor(t * 8 + u.id * 1.7) % anim.frames;
    }
  }
  const spriteImg = anim ? getSprite(anim.src) : null;

  if (spriteImg && spec) {
    const drawSize = spec.drawSize * unitScale;
    const lunge = Math.sin(u.attackAnim * Math.PI) * (anim.frames <= 2 ? 7 : 5);
    // Animación procedural viva (botes al caminar + respiración) para sprites de 1 frame
    const singleBob = anim.frames === 1
      ? (u.isMoving ? Math.abs(Math.sin(u.walkPhase * 1.9)) * -4.2 : Math.sin(t * 4.5 + u.id) * 1.4)
      : 0;
    const drawX = ux + lookX * lunge;
    const drawY = uy - hillY - u.z - 14 * unitScale + lookY * lunge + singleBob;

    ctx.save();
    drawSpriteFrame(ctx, spriteImg, frameIdx, spec.frameSize, drawX, drawY, drawSize, drawSize, facing < 0);
    if (u.hitFlash > 0.2 || u.shieldFlash > 0.2) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.62;
      drawSpriteFrame(ctx, spriteImg, frameIdx, spec.frameSize, drawX, drawY, drawSize, drawSize, facing < 0);
    }
    ctx.restore();

    // Arco de tajo / golpe cuerpo a cuerpo para monstruos de campaña
    if ((u.type === 'goblin' || u.type === 'esqueleto' || u.type === 'ogro') && u.attackAnim > 0.28) {
      const f = facing < 0 ? -1 : 1;
      const slashR = (u.type === 'ogro' ? 22 : 16) * unitScale;
      const sx = drawX + f * (u.type === 'ogro' ? 7 : 10) * unitScale;
      const sy = drawY + 2 * unitScale;
      const alpha = Math.min(0.85, (u.attackAnim - 0.25) * 1.25);
      ctx.save();
      ctx.strokeStyle = u.type === 'ogro'
        ? `rgba(253, 224, 71, ${alpha.toFixed(2)})`
        : `rgba(254, 249, 195, ${alpha.toFixed(2)})`;
      ctx.lineWidth = (u.type === 'ogro' ? 4.2 : 2.8) * unitScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (f > 0) {
        ctx.arc(sx, sy, slashR, -0.95, 0.75);
      } else {
        ctx.arc(sx, sy, slashR, Math.PI - 0.75, Math.PI + 0.95);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Destello arcano en la punta del bastón del Mago al lanzar hechizo
    if (u.type === 'mago' && u.attackAnim > 0.08) {
      const f = facing < 0 ? -1 : 1;
      const orbX = drawX + f * 15 * unitScale;
      const orbY = drawY - 4 * unitScale;
      ctx.save();
      ctx.fillStyle = `rgba(232, 121, 249, ${(u.attackAnim * 0.65).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(orbX, orbY, (6 + u.attackAnim * 7) * unitScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Corona dorada para Jefes
    if (u.isBoss) {
      const cy = uy - hillY - u.z - 42 * unitScale;
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ux - 10, cy + 6);
      ctx.lineTo(ux - 11, cy - 4);
      ctx.lineTo(ux - 4, cy + 1);
      ctx.lineTo(ux, cy - 7);
      ctx.lineTo(ux + 4, cy + 1);
      ctx.lineTo(ux + 11, cy - 4);
      ctx.lineTo(ux + 10, cy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const barYOffset = 34 * unitScale + (u.isBoss ? 14 : 4);
    if (u.onHill) {
      ctx.fillStyle = '#65a30d';
      ctx.font = 'bold 10px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲', ux, uy - hillY - u.z - barYOffset - 4);
    } else if (isStealthed) {
      ctx.fillStyle = '#14532d';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌿', ux, uy - u.z - barYOffset - 4);
    }

    if (u.isBoss || u.hp < u.maxHp) {
      const bw = u.isBoss ? 46 : 26;
      const bh = u.isBoss ? 6 : 4;
      drawTinyHealthBar(
        ctx,
        ux - bw / 2,
        uy - hillY - u.z - barYOffset,
        bw,
        bh,
        u.hp / u.maxHp,
        u.isBoss ? '#d97706' : (isBlue ? '#2563eb' : '#dc2626'),
        u.isBoss ? '#fde047' : (isBlue ? '#7dd3fc' : '#fda4af'),
        u.isBoss
      );
    }

    ctx.restore();
    return;
  }

  const wobble = u.isMoving ? Math.sin(u.walkPhase) * 0.14 : Math.sin(u.walkPhase * 0.5) * 0.03;
  const bounce = u.isMoving ? Math.abs(Math.sin(u.walkPhase)) * 4.5 : 0;
  const lunge = Math.sin(u.attackAnim * Math.PI) * 6;

  ctx.save();
  ctx.translate(ux + lookX * lunge, uy - hillY - u.z - bounce + lookY * lunge);
  ctx.scale(unitScale, unitScale);
  ctx.rotate(wobble);

  // Aura cian de Círculo Arcano
  if (u.shield > 0) {
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.85)';
    ctx.fillStyle = 'rgba(6, 182, 212, 0.20)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -def.h / 2, def.w * 0.98, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  // 2. Cuerpo Cápsula
  const w = def.w;
  const h = def.h;
  ctx.fillStyle = u.hitFlash > 0.2 ? '#ffffff' : primaryColor;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.2;
  roundRect(ctx, -w / 2, -h, w, h, w / 2);
  ctx.fill(); ctx.stroke();

  // Rostro y ojos
  if (u.hitFlash <= 0.2) {
    const faceOffsetX = lookX * 2.5;
    const faceOffsetY = lookY * 1.4;
    ctx.fillStyle = '#fde6c4';
    ctx.beginPath();
    ctx.ellipse(faceOffsetX, -h + 10.5 + faceOffsetY, w * 0.34, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#1e1b18';
    ctx.stroke();

    ctx.fillStyle = '#1e1b18';
    const eyeX = faceOffsetX + lookX * 1.6;
    const eyeY = -h + 10.2 + faceOffsetY + lookY * 1.2;
    ctx.beginPath();
    ctx.arc(eyeX - 2.3, eyeY, 1.5, 0, Math.PI * 2);
    ctx.arc(eyeX + 2.3, eyeY, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Casco / Sombrero
  drawHeadgear(ctx, u, w, h, primaryColor, accentColor, facing);

  // 4. Arma flotante
  drawFloatingWeapon(ctx, u, w, h, accentColor, facing, lookX, lookY);

  // Corona dorada para Jefes
  if (u.isBoss) {
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -h - 7);
    ctx.lineTo(-9, -h - 15);
    ctx.lineTo(-3, -h - 11);
    ctx.lineTo(0, -h - 17);
    ctx.lineTo(3, -h - 11);
    ctx.lineTo(9, -h - 15);
    ctx.lineTo(8, -h - 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Insignia de terreno elevado o sigilo
  const barYOffset = h * unitScale + (u.isBoss ? 22 : 14);
  if (u.onHill) {
    ctx.fillStyle = '#65a30d';
    ctx.font = 'bold 10px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲', ux, uy - hillY - u.z - barYOffset - 4);
  } else if (isStealthed) {
    ctx.fillStyle = '#14532d';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌿', ux, uy - u.z - barYOffset - 4);
  }

  // Barra de vida (siempre visible para Jefes, o cuando está herido)
  if (u.isBoss || u.hp < u.maxHp) {
    const bw = u.isBoss ? 44 : 24;
    const bh = u.isBoss ? 6 : 4;
    const bx = ux - bw / 2;
    const by = uy - hillY - u.z - barYOffset;
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    roundRect(ctx, bx - 1, by - 1, bw + 2, bh + 2, 2);
    ctx.fill();
    ctx.fillStyle = u.isBoss ? '#f59e0b' : (isBlue ? '#38bdf8' : '#fb7185');
    roundRect(ctx, bx, by, bw * Math.max(0, u.hp / u.maxHp), bh, 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawProjectiles(ctx, projectiles, flipped) {
  const arrowImg = getSprite(FX_SPRITES.arrow);
  projectiles.forEach((p) => {
    ctx.save();
    ctx.translate(vx(p.x, flipped), vy(p.y, flipped));
    if (p.type === 'arrow') {
      ctx.rotate((p.angle || 0) + (flipped ? Math.PI : 0));
      if (arrowImg) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(arrowImg, -14, -14, 28, 28);
      } else {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-8, 0); ctx.lineTo(8, 0);
        ctx.stroke();
      }
    } else if (p.type === 'orb') {
      // Halo rápido sin shadowBlur (10x más veloz en móvil)
      ctx.fillStyle = 'rgba(168, 85, 247, 0.32)';
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5d0fe';
      ctx.beginPath();
      ctx.arc(-1.5, -1.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawEffects(ctx, effects, flipped) {
  const explosionImg = getSprite(FX_SPRITES.explosion);
  const healImg = getSprite(FX_SPRITES.healEffect);
  effects.forEach((e) => {
    const alpha = e.life / e.maxLife;
    const progress = 1 - alpha;
    const ex = vx(e.x, flipped);
    const ey = vy(e.y, flipped);
    ctx.save();
    if (e.type === 'slash') {
      const ang = (e.angle || 0) + (flipped ? Math.PI : 0);
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(ex, ey, 16, ang - 0.9, ang + 0.9);
      ctx.stroke();
    } else if (e.type === 'aoe') {
      if (explosionImg) {
        const frame = Math.min(7, Math.floor(progress * 8));
        drawSpriteFrame(ctx, explosionImg, frame, 192, ex, ey - 10, e.radius * 2.1, e.radius * 2.1, false);
      } else {
        const r = e.radius * (1 - alpha * 0.45);
        ctx.strokeStyle = `rgba(168, 85, 247, ${alpha})`;
        ctx.fillStyle = `rgba(168, 85, 247, ${alpha * 0.25})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
    } else if (e.type === 'heal') {
      if (healImg) {
        const frame = Math.min(10, Math.floor(progress * 11));
        drawSpriteFrame(ctx, healImg, frame, 192, ex, ey - 8, 68, 68, false);
      } else {
        ctx.fillStyle = `rgba(34, 197, 94, ${alpha})`;
        ctx.font = 'bold 18px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+', ex, ey - (1 - alpha) * 18);
      }
    } else if (e.type === 'invalidX') {
      ctx.strokeStyle = `rgba(220, 38, 38, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ex - 9, ey - 9); ctx.lineTo(ex + 9, ey + 9);
      ctx.moveTo(ex + 9, ey - 9); ctx.lineTo(ex - 9, ey + 9);
      ctx.stroke();
    }
    ctx.restore();
  });
}

function drawParticles(ctx, particles, flipped) {
  particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(vx(p.x, flipped), vy(p.y, flipped), p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawFloatingTexts(ctx, floatingTexts, flipped) {
  floatingTexts.forEach((t) => {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.font = 'bold 13px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    const tx = vx(t.x, flipped);
    const ty = vy(t.y, flipped);
    ctx.strokeText(t.text, tx, ty);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, tx, ty);
  });
  ctx.globalAlpha = 1;
}

export function renderGame(ctx, canvas, viewport, state, options = {}) {
  const viewerTeam = options.viewerTeam || 'blue';
  const isMultiplayer = Boolean(options.isMultiplayer);
  const flipped = viewerTeam === 'red';
  const t = state.animTime || 0;
  const palette = MAP_PALETTES[state.currentMap] || MAP_PALETTES.pradera;

  const viewW = viewport.width || canvas.width;
  const viewH = viewport.height || canvas.height;
  ctx.clearRect(0, 0, viewW, viewH);
  const waterImg = getSprite(TERRAIN_SPRITES.waterBg);
  if (waterImg) {
    if (!cachedWaterPattern || cachedWaterPatternCtx !== ctx) {
      cachedWaterPattern = ctx.createPattern(waterImg, 'repeat');
      cachedWaterPatternCtx = ctx;
    }
    ctx.fillStyle = cachedWaterPattern || palette.waterBg;
  } else {
    ctx.fillStyle = palette.waterBg;
  }
  ctx.fillRect(0, 0, viewW, viewH);

  const shakeX = state.screenShake > 0 ? (Math.random() - 0.5) * state.screenShake * 2 : 0;
  const shakeY = state.screenShake > 0 ? (Math.random() - 0.5) * state.screenShake * 2 : 0;

  ctx.save();
  ctx.translate(viewport.offsetX + shakeX, viewport.offsetY + shakeY);
  ctx.scale(viewport.scale, viewport.scale);

  drawArenaGround(ctx, state, viewerTeam, flipped, viewport.dpr || 1);
  drawDefenseSlots(ctx, state, t, options.dragPreview);
  if (!options.dragPreview) {
    drawGhostPreview(ctx, state, viewerTeam, flipped);
  } else if (state.gameMode !== 'defense' || options.dragPreview.overTrash) {
    const dp = options.dragPreview;
    const dpx = vx(dp.x, flipped);
    const dpy = vy(dp.y, flipped);
    ctx.save();
    ctx.fillStyle = dp.overTrash
      ? 'rgba(239, 68, 68, 0.30)'
      : dp.valid
        ? 'rgba(16, 185, 129, 0.28)'
        : 'rgba(239, 68, 68, 0.26)';
    ctx.strokeStyle = dp.overTrash
      ? '#ef4444'
      : dp.valid
        ? '#10b981'
        : '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(dpx, dpy, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const visibleUnits =
    isMultiplayer && state.phase === 'prep'
      ? state.units.filter((u) => u.team === viewerTeam)
      : state.units;

  const mapData = MAPS[state.currentMap];
  const renderables = [
    { kind: 'banner', team: 'red', y: vy(state.banners.red.y, flipped), obj: state.banners.red },
    { kind: 'banner', team: 'blue', y: vy(state.banners.blue.y, flipped), obj: state.banners.blue },
    ...mapData.rocks.map((rk) => ({ kind: 'rock', y: vy(rk.y, flipped) + rk.r * 0.4, obj: rk })),
    ...mapData.bushes.map((b) => ({ kind: 'bush', y: vy(b.y, flipped) + b.r * 0.25, obj: b })),
    ...visibleUnits.map((u) => ({ kind: 'unit', y: vy(u.y, flipped), obj: u }))
  ].sort((a, b) => a.y - b.y);

  renderables.forEach((item) => {
    if (item.kind === 'banner') {
      if (state.gameMode === 'defense') {
        if (item.team === 'blue') drawDefenseTower(ctx, item.obj, state, t);
        else drawEnemyPortal(ctx, item.obj, t);
      } else {
        drawBanner(ctx, item.obj, item.team, viewerTeam, flipped, t);
      }
    } else if (item.kind === 'rock') {
      drawRock(ctx, item.obj, state.currentMap, flipped);
    } else if (item.kind === 'bush') {
      drawBush(ctx, item.obj, flipped, t);
    } else {
      drawCapsuleUnit(ctx, item.obj, viewerTeam, isMultiplayer, flipped, t);
    }
  });

  drawProjectiles(ctx, state.projectiles, flipped);
  drawEffects(ctx, state.effects, flipped);
  drawParticles(ctx, state.particles, flipped);
  drawFloatingTexts(ctx, state.floatingTexts, flipped);

  // Nubes sutiles Tiny Swords pasando muy suaves por encima del campo
  const cloud1 = getSprite(TERRAIN_SPRITES.clouds[0]);
  const cloud2 = getSprite(TERRAIN_SPRITES.clouds[1]);
  ctx.save();
  ctx.globalAlpha = 0.14;
  if (cloud1) {
    const cx1 = ((t * 9) % (WORLD_W + 220)) - 140;
    ctx.drawImage(cloud1, cx1, 70, 150, 66);
  }
  if (cloud2) {
    const cx2 = ((t * 6.5 + 240) % (WORLD_W + 220)) - 140;
    ctx.drawImage(cloud2, cx2, 460, 140, 62);
  }
  ctx.restore();

  ctx.restore();
}
