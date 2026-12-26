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
  getMapDef,
  DEFENSE_PATHS
} from '../core/config.js';
import { SKIRMISH_MAP_DECOR } from '../core/skirmishMapsData.js';
import { getDeployBounds } from '../core/terrain.js';
import {
  TERRAIN_SPRITES,
  getSprite,
  getSpriteLoadVersion,
  drawSpriteFrame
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
  // Skirmish & 1v1 maps have NO troop paths; only Wave Defense ("Oleadas": Campaign & Survival) draws roads
  if (gameMode !== 'defense' || !DEFENSE_PATHS[currentMap]) return;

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
}

function drawCustomSkirmishDecor(ctx, decor, t, flipped) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const tileW = WORLD_W / 9;
  const tileH = WORLD_H / 14;

  // 1. Soft tree-canopy & freehand painted shadows
  for (const sc of (decor.shadowCorridors || [])) {
    const cx = vx(sc.c * tileW, flipped);
    const cy = vy(sc.r * tileH, flipped);
    const rx = (sc.rx || 0.55) * tileW;
    const ry = (sc.ry || 0.40) * tileH;
    const a = typeof sc.alpha === 'number' ? sc.alpha : 0.34;
    const grad = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.12, cx, cy, Math.max(rx, ry));
    grad.addColorStop(0, `rgba(11, 26, 28, ${a.toFixed(2)})`);
    grad.addColorStop(0.62, `rgba(14, 34, 34, ${(a * 0.55).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(14, 34, 34, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, typeof sc.alpha === 'number' ? 0 : -0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Water props (water rocks & rubber duck)
  const wrFrame = Math.floor(t * 8) % 16;
  const duckImg = getSprite(TERRAIN_SPRITES.rubberDuck);
  for (let i = 0; i < (decor.waterProps || []).length; i++) {
    const wp = decor.waterProps[i];
    const px = vx(wp.c * tileW, flipped);
    const py = vy(wp.r * tileH, flipped);
    if (wp.kind === 'duck' && duckImg) {
      const df = Math.floor(t * 4 + i) % 3;
      const bob = Math.sin(t * 2.5 + i) * 2;
      drawSpriteFrame(ctx, duckImg, df, 32, px, py + bob, 22, 22, flipped ? !wp.flip : Boolean(wp.flip));
    } else if (wp.kind === 'rock') {
      const img = getSprite(TERRAIN_SPRITES.waterRocks[(wp.idx || 0) % TERRAIN_SPRITES.waterRocks.length]);
      if (img) {
        const sz = 40 * (wp.scale || 0.85);
        const f = (wrFrame + i * 3) % 16;
        ctx.drawImage(img, f * 64, 0, 64, 64, px - sz / 2, py - sz / 2, sz, sz);
      }
    }
  }

  // 3. Decorative stones (supports all 4 Tiny Swords rock variants)
  for (const rk of (decor.rocks || [])) {
    const rockImg = getSprite(TERRAIN_SPRITES.rocks[(rk.idx || 0) % TERRAIN_SPRITES.rocks.length]);
    if (!rockImg) continue;
    const px = vx(rk.c * tileW, flipped);
    const py = vy(rk.r * tileH, flipped);
    const sz = 26 * (rk.scale || 1);
    ctx.drawImage(rockImg, px - sz / 2, py - sz / 2, sz, sz);
  }

  // 4. Stumps, woodpiles, gold mines, meat
  const woodImg = getSprite(TERRAIN_SPRITES.woodPile);
  const meatImg = getSprite(TERRAIN_SPRITES.meatResource);
  for (const res of (decor.resources || [])) {
    const px = vx(res.c * tileW, flipped);
    const py = vy(res.r * tileH, flipped);
    if (res.kind === 'stump') {
      const img = getSprite(TERRAIN_SPRITES.stumps[(res.idx || 0) % TERRAIN_SPRITES.stumps.length]);
      if (img) ctx.drawImage(img, px - 14, py - 14, 28, 28);
    } else if (res.kind === 'wood' && woodImg) {
      ctx.drawImage(woodImg, px - 15, py - 15, 30, 30);
    } else if (res.kind === 'gold') {
      const img = getSprite(TERRAIN_SPRITES.goldStones[(res.idx || 0) % TERRAIN_SPRITES.goldStones.length]);
      if (img) ctx.drawImage(img, px - 18, py - 18, 36, 36);
    } else if (res.kind === 'meat' && meatImg) {
      ctx.drawImage(meatImg, px - 14, py - 14, 28, 28);
    }
  }

  // 5. Animated decorative bushes (1:1 size with preview_campaign_acts.html: tw * 0.78 * scale)
  for (let i = 0; i < (decor.bushes || []).length; i++) {
    const b = decor.bushes[i];
    const bushImg = getSprite(TERRAIN_SPRITES[b.type || 'bush1'] || TERRAIN_SPRITES.bush1);
    if (!bushImg) continue;
    const px = vx(b.c * tileW, flipped);
    const py = vy(b.r * tileH, flipped);
    const sz = tileW * 0.78 * (b.scale || 1);
    const f = Math.floor(t * 7 + i * 1.3) % 8;
    drawSpriteFrame(ctx, bushImg, f, 128, px, py, sz, sz, false);
  }

  // 6. Grazing & running sheep
  const sheepIdle = getSprite(TERRAIN_SPRITES.sheepIdle);
  const sheepGrass = getSprite(TERRAIN_SPRITES.sheepGrass);
  const sheepMove = getSprite(TERRAIN_SPRITES.sheepMove);
  for (let i = 0; i < (decor.resources || []).length; i++) {
    const res = decor.resources[i];
    if (res.kind !== 'sheep') continue;
    if (res.move && sheepMove) {
      const cycle = ((t * 0.35 + i * 0.5) % 2);
      const goingForward = cycle < 1;
      const p = goingForward ? cycle : 2 - cycle;
      const sc = res.c + ((res.c2 ?? res.c) - res.c) * p;
      const sr = res.r + ((res.r2 ?? res.r) - res.r) * p;
      const f = Math.floor(t * 8 + i * 2) % 4;
      const px = vx(sc * tileW, flipped);
      const py = vy(sr * tileH, flipped);
      const faceLeft = (res.flip ? goingForward : !goingForward);
      drawSpriteFrame(ctx, sheepMove, f, 128, px, py, 40, 40, flipped ? !faceLeft : faceLeft);
      continue;
    }
    const img = res.grass ? sheepGrass : sheepIdle;
    if (!img) continue;
    const frames = res.grass ? 12 : 6;
    const f = Math.floor(t * 5 + i * 2) % frames;
    const px = vx(res.c * tileW, flipped);
    const py = vy(res.r * tileH, flipped);
    drawSpriteFrame(ctx, img, f, 128, px, py, 40, 40, flipped ? !res.flip : res.flip);
  }

  // 6b. Decorative buildings placed in editor (houses, towers, etc.)
  for (const b of (decor.buildings || [])) {
    const img = getSprite(b.sprite);
    if (!img || !img.naturalWidth) continue;
    const bw = (b.bw || 1.0) * tileW;
    const bh = bw * (img.naturalHeight / img.naturalWidth);
    const bx = vx(b.c * tileW, flipped);
    const by = vy(b.r * tileH, flipped);
    const flipX = flipped ? !b.flip : Boolean(b.flip);
    ctx.save();
    ctx.fillStyle = 'rgba(18, 30, 22, 0.24)';
    ctx.beginPath();
    ctx.ellipse(bx, by + bh * 0.34, bw * 0.42, bh * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    if (flipX) {
      ctx.translate(bx, by);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -bw / 2, -bh * 0.62, bw, bh);
    } else {
      ctx.drawImage(img, bx - bw / 2, by - bh * 0.62, bw, bh);
    }
    ctx.restore();
  }

  // 7. Animated Tiny Swords pines & oaks (sorted by Y for clean overlap)
  const tf = Math.floor(t * 5) % 8;
  const sortedTrees = (decor.trees || [])
    .map((tr, i) => ({ tr, i, px: vx(tr.c * tileW, flipped), py: vy(tr.r * tileH, flipped) }))
    .sort((a, b) => a.py - b.py);
  for (const { tr, i, px, py } of sortedTrees) {
    const img = getSprite(TERRAIN_SPRITES.trees[tr.idx] || TERRAIN_SPRITES.trees[0]);
    if (!img) continue;
    const isOak = tr.idx >= 2;
    const sh = isOak ? 192 : 256;
    const dw = 54 * (tr.scale || 0.94);
    const dh = (isOak ? 54 : 72) * (tr.scale || 0.94);
    const f = (tf + i * 2) % 8;
    ctx.drawImage(img, f * 192, 0, 192, sh, px - dw / 2, py - dh * 0.72, dw, dh);
  }

  ctx.restore();
}

function drawBattleAmbientProps(ctx, currentMap, t, flipped, isIsland = false, gameMode = 'skirmish') {
  const customDecor = gameMode !== 'defense' ? SKIRMISH_MAP_DECOR[currentMap] : null;
  if (customDecor) {
    drawCustomSkirmishDecor(ctx, customDecor, t, flipped);
    return;
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const drawCentered = (img, sx, sy, sw, sh, wx, wy, dw, dh) => {
    const px = vx(wx, flipped);
    const py = vy(wy, flipped);
    ctx.drawImage(img, sx, sy, sw, sh, px - dw / 2, py - dh / 2, dw, dh);
  };

  // Rubber duck bobbing in the center of the river on Two Bridges (when not using custom Skirmish decor)
  if (currentMap === 'puentes') {
    const duck = getSprite(TERRAIN_SPRITES.rubberDuck);
    if (duck) {
      const df = Math.floor(t * 4) % 3;
      const bob = Math.sin(t * 2.5) * 2;
      drawCentered(duck, df * 32, 0, 32, 32, WORLD_W / 2, RIVER_CENTER + 2 + bob, 22, 22);
    }
  }

  // Animated sea rocks only on island-framed maps
  if (isIsland) {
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
  }

  // Subtle ambient resources in safe perimeter corners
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

  // Animated Tiny Swords biome border trees (outside playable combat corridor)
  const tree1 = getSprite(TERRAIN_SPRITES.trees[0]);
  const tree2 = getSprite(TERRAIN_SPRITES.trees[1]);
  const tf = Math.floor(t * 5) % 8;
  const cornerTrees = currentMap === 'bosque'
    ? [
        { img: tree1, x: 18, y: 52 },  { img: tree2, x: WORLD_W - 18, y: 52 },
        { img: tree2, x: 14, y: 158 }, { img: tree1, x: WORLD_W - 14, y: 158 },
        { img: tree1, x: 12, y: 268 }, { img: tree2, x: WORLD_W - 12, y: 268 },
        { img: tree2, x: 12, y: 432 }, { img: tree1, x: WORLD_W - 12, y: 432 },
        { img: tree1, x: 14, y: 542 }, { img: tree2, x: WORLD_W - 14, y: 542 },
        { img: tree2, x: 18, y: WORLD_H - 46 }, { img: tree1, x: WORLD_W - 18, y: WORLD_H - 46 }
      ]
    : currentMap === 'pradera'
      ? [
          { img: tree1, x: 22, y: 48 }, { img: tree2, x: WORLD_W - 22, y: 48 },
          { img: tree2, x: 12, y: 350 }, { img: tree1, x: WORLD_W - 12, y: 350 },
          { img: tree2, x: 22, y: WORLD_H - 48 }, { img: tree1, x: WORLD_W - 22, y: WORLD_H - 48 }
        ]
      : [
          { img: tree1, x: 24, y: 48 },
          { img: tree2, x: WORLD_W - 24, y: 48 },
          { img: tree2, x: 24, y: WORLD_H - 50 },
          { img: tree1, x: WORLD_W - 24, y: WORLD_H - 50 }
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
  const mapDef = getMapDef(currentMap, gameMode);
  const isIsland = mapDef.framing === 'island';
  const customDecor = gameMode !== 'defense' ? SKIRMISH_MAP_DECOR[currentMap] : null;
  const hasCustomMask = Boolean(customDecor?.mask?.length);
  const sheet = getSprite(TERRAIN_SPRITES.tilemaps[currentMap] || TERRAIN_SPRITES.tilemaps.pradera);

  // 1. Custom painted Skirmish terrain grid (water + auto-tiled grass + cliffs) OR default full-bleed biome
  if (hasCustomMask) {
    const mask = customDecor.mask;
    const rows = mask.length;
    const cols = mask[0]?.length || 9;
    const tileW = WORLD_W / cols;
    const tileH = WORLD_H / rows;
    const waterImg = getSprite(TERRAIN_SPRITES.waterBg);
    if (waterImg) {
      const pat = cctx.createPattern(waterImg, 'repeat');
      cctx.fillStyle = pat || palette.waterBg;
    } else {
      cctx.fillStyle = palette.waterBg;
    }
    cctx.fillRect(0, 0, WORLD_W, WORLD_H);

    const isLand = (c, r) => {
      const cc = Math.max(0, Math.min(cols - 1, c));
      const rr = Math.max(0, Math.min(rows - 1, r));
      return mask[rr][cc] === '1';
    };
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!isLand(c, r)) continue;
        if (sheet) {
          const u = isLand(c, r - 1), d = isLand(c, r + 1), l = isLand(c - 1, r), rg = isLand(c + 1, r);
          const sc = (!l && !rg) ? 3 : (!l ? 0 : (!rg ? 2 : 1));
          const sr = (!u && !d) ? 3 : (!u ? 0 : (!d ? 2 : 1));
          drawTile(cctx, sheet, sc, sr, c * tileW, r * tileH, tileW + 0.6, tileH + 0.6);
        } else {
          cctx.fillStyle = palette.grassMain;
          cctx.fillRect(c * tileW, r * tileH, tileW + 0.6, tileH + 0.6);
        }
      }
    }
    // Optional elevated cliff layers & ramps painted in editor (centered -cliffH/2 for exact 180° visual symmetry)
    const cliffH = tileH * 0.55;
    const cliffYOff = -cliffH * 0.5;
    const drawSideRamps = () => {
      if (!sheet || !Array.isArray(customDecor.ramps)) return;
      for (const rm of customDecor.ramps) {
        if (rm.side === 'front') continue;
        const sc = rm.side === 'left' ? 0 : 3;
        const tuckX = rm.side === 'left' ? tileW * 0.14 : -tileW * 0.14;
        drawTile(cctx, sheet, sc, 4, rm.c * tileW + tuckX, rm.r * tileH + cliffYOff, tileW, tileH);
        drawTile(cctx, sheet, sc, 5, rm.c * tileW + tuckX, (rm.r + 1) * tileH + cliffYOff, tileW, cliffH);
      }
    };
    const eMasks = customDecor.elevatedMasks || [];
    if (eMasks.length && sheet) {
      eMasks.forEach((em, idx) => {
        if (!Array.isArray(em)) return;
        const eRows = em.length;
        const eCols = em[0]?.length || 0;
        const isEl = (c, r) => r >= 0 && r < eRows && c >= 0 && c < eCols && em[r][c] === '1';
        // Pass 1: South cliff faces
        for (let r = 0; r < eRows - 1; r++) {
          for (let c = 0; c < eCols; c++) {
            if (!isEl(c, r) || isEl(c, r + 1)) continue;
            const leftSolid = (isEl(c - 1, r) && !isEl(c - 1, r + 1)) || isEl(c - 1, r + 1);
            const rightSolid = (isEl(c + 1, r) && !isEl(c + 1, r + 1)) || isEl(c + 1, r + 1);
            const sc = (!leftSolid && !rightSolid) ? 8 : (!leftSolid ? 5 : (!rightSolid ? 7 : 6));
            drawTile(cctx, sheet, sc, 4, c * tileW, (r + 1) * tileH - 1 + cliffYOff, tileW + 0.6, cliffH);
          }
        }
        // Tuck side ramps cleanly behind elevated grass tops
        if (idx === eMasks.length - 1) drawSideRamps();
        // Pass 2: Elevated grass tops
        for (let r = 0; r < eRows; r++) {
          for (let c = 0; c < eCols; c++) {
            if (!isEl(c, r)) continue;
            const u = isEl(c, r - 1), d = isEl(c, r + 1), l = isEl(c - 1, r), rg = isEl(c + 1, r);
            const sc = (!l && !rg) ? 8 : (!l ? 5 : (!rg ? 7 : 6));
            const sr = (!u && !d) ? 3 : (!u ? 0 : (!d ? 2 : 1));
            drawTile(cctx, sheet, sc, sr, c * tileW, r * tileH + cliffYOff, tileW + 0.6, tileH + 0.6);
          }
        }
      });
    } else {
      drawSideRamps();
    }
    // Front stone stairs render on top of the south cliff face
    if (sheet && Array.isArray(customDecor.ramps)) {
      for (const rm of customDecor.ramps) {
        if (rm.side !== 'front') continue;
        const rx = Math.round(rm.c * tileW + tileW * 0.08);
        const ry = Math.round(rm.r * tileH + tileH * 0.28 + cliffYOff);
        const rw = Math.round(tileW * 0.84);
        const rh = Math.round(tileH * (0.72 + 0.55 * 0.88));
        const steps = 4;
        const stepH = rh / steps;
        cctx.fillStyle = 'rgba(18, 28, 24, 0.28)';
        cctx.fillRect(rx - 2, ry + rh - 2, rw + 4, 6);
        cctx.fillStyle = '#27201c';
        cctx.fillRect(rx - 3, ry - 2, rw + 6, rh + 4);
        cctx.fillStyle = '#6f8786';
        cctx.fillRect(rx - 1, ry, 5, rh);
        cctx.fillRect(rx + rw - 4, ry, 5, rh);
        const tones = ['#d7c49e', '#cbb58c', '#bfa67a', '#b3986c'];
        for (let i = 0; i < steps; i++) {
          const sy = Math.round(ry + i * stepH);
          const sh = Math.max(4, Math.ceil(stepH));
          cctx.fillStyle = '#27201c';
          cctx.fillRect(rx + 4, sy - 1, rw - 8, sh + 1);
          cctx.fillStyle = tones[i % tones.length];
          cctx.fillRect(rx + 5, sy, rw - 10, sh - 2);
          cctx.fillStyle = '#efe0be';
          cctx.fillRect(rx + 5, sy, rw - 10, 2);
          cctx.fillStyle = '#7c6546';
          cctx.fillRect(rx + 5, sy + sh - 3, rw - 10, 2);
        }
      }
    }
  } else if (isIsland) {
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
  } else {
    // Full-bleed Tiny Swords grass tiles filling the entire 450x700 playfield
    if (sheet) {
      const tileW = WORLD_W / 9;
      const tileH = WORLD_H / 14;
      for (let r = 0; r < 14; r++) {
        for (let c = 0; c < 9; c++) {
          drawTile(cctx, sheet, 1, 1, c * tileW, r * tileH, tileW + 0.6, tileH + 0.6);
        }
      }
    } else {
      cctx.fillStyle = palette.grassMain;
      cctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }
  }

  // 2. Static details clipped inside the playfield
  cctx.save();
  if (isIsland) {
    roundRect(cctx, 16, 16, WORLD_W - 32, WORLD_H - 42, 14);
    cctx.clip();
  } else {
    cctx.beginPath();
    cctx.rect(0, 0, WORLD_W, WORLD_H);
    cctx.clip();
  }

  cctx.save();
  cctx.globalAlpha = gameMode === 'defense' ? 0.88 : 0.68;
  drawBattlePaths(cctx, currentMap, palette, gameMode);
  cctx.restore();

  if (mapDecor) {
    cctx.fillStyle = 'rgba(63, 47, 36, 0.28)';
    mapDecor.pebbles.forEach((p) => {
      const px = vx(p.x, flipped);
      const py = vy(p.y, flipped);
      if (currentMap === 'puentes' && !hasCustomMask && py > RIVER_TOP - 8 && py < RIVER_BOTTOM + 8) return;
      cctx.fillRect(Math.round(px), Math.round(py), Math.round(p.r * 2), Math.round(p.r * 1.4));
    });
  }

  grassTufts.forEach((g) => {
    const gx = Math.round(vx(g.x, flipped));
    const gy = Math.round(vy(g.y, flipped));
    if (currentMap === 'puentes' && !hasCustomMask && gy > RIVER_TOP - 12 && gy < RIVER_BOTTOM + 12) return;
    cctx.fillStyle = palette.grassLight;
    cctx.fillRect(gx - 3, gy - 4, 2, 4);
    cctx.fillRect(gx + 1, gy - 5, 2, 5);
    if (g.hasFlower) {
      cctx.fillStyle = g.flowerColor;
      cctx.fillRect(gx + 4, gy - 4, 3, 3);
      cctx.fillStyle = '#ffffff';
      cctx.fillRect(gx + 5, gy - 3, 1, 1);
    }
  });

  // Static base for impassable Tiny Swords lakes (Twin Lakes, skipped when custom terrain mask is painted)
  const lakeWaterImg = getSprite(TERRAIN_SPRITES.waterBg);
  (hasCustomMask ? [] : (mapDef.lakes || [])).forEach((lk) => {
    const lx = vx(lk.x, flipped);
    const ly = vy(lk.y, flipped);
    // Warm sandy bank + carved earth lip
    cctx.save();
    cctx.fillStyle = palette.cliffFace;
    cctx.strokeStyle = palette.outline;
    cctx.lineWidth = 2.4;
    cctx.beginPath();
    cctx.ellipse(lx, ly, lk.rx + 4, lk.ry + 4, 0, 0, Math.PI * 2);
    cctx.fill();
    cctx.stroke();
    cctx.restore();

    // Water interior clipped to lake ellipse
    cctx.save();
    cctx.beginPath();
    cctx.ellipse(lx, ly, lk.rx, lk.ry, 0, 0, Math.PI * 2);
    cctx.clip();
    if (lakeWaterImg) {
      const pat = cctx.createPattern(lakeWaterImg, 'repeat');
      cctx.fillStyle = pat || palette.waterBg;
      cctx.fillRect(lx - lk.rx - 2, ly - lk.ry - 2, lk.rx * 2 + 4, lk.ry * 2 + 4);
    } else {
      cctx.fillStyle = palette.waterBg;
      cctx.fill();
    }
    // Inner top cliff shadow for depth
    cctx.strokeStyle = 'rgba(22, 62, 66, 0.42)';
    cctx.lineWidth = 7;
    cctx.beginPath();
    cctx.ellipse(lx, ly + 3, lk.rx - 1, lk.ry - 1, 0, Math.PI, Math.PI * 2);
    cctx.stroke();
    // Crisp shore foam highlight
    cctx.strokeStyle = 'rgba(232, 252, 250, 0.55)';
    cctx.lineWidth = 2.2;
    cctx.beginPath();
    cctx.ellipse(lx, ly, lk.rx - 2, lk.ry - 2, 0, 0, Math.PI * 2);
    cctx.stroke();
    cctx.restore();

    cctx.save();
    cctx.strokeStyle = palette.outline;
    cctx.lineWidth = 2;
    cctx.beginPath();
    cctx.ellipse(lx, ly, lk.rx, lk.ry, 0, 0, Math.PI * 2);
    cctx.stroke();
    cctx.restore();
  });

  // Static base for shallow bog/water slow pools (authentic Tiny Swords waterBg tile)
  const waterPoolImg = getSprite(TERRAIN_SPRITES.waterBg);
  mapDef.muds.forEach((m) => {
    const mx = vx(m.x, flipped);
    const my = vy(m.y, flipped);
    cctx.save();
    cctx.beginPath();
    cctx.ellipse(mx, my, m.rx, m.ry, 0, 0, Math.PI * 2);
    cctx.clip();
    if (waterPoolImg) {
      const pat = cctx.createPattern(waterPoolImg, 'repeat');
      if (pat) {
        cctx.fillStyle = pat;
        cctx.fillRect(mx - m.rx - 2, my - m.ry - 2, m.rx * 2 + 4, m.ry * 2 + 4);
      }
      // Subtle murky tint so slow pools read distinctly from deep ocean
      cctx.fillStyle = 'rgba(20, 48, 44, 0.32)';
      cctx.fillRect(mx - m.rx - 2, my - m.ry - 2, m.rx * 2 + 4, m.ry * 2 + 4);
    } else {
      cctx.fillStyle = '#3f6e6b';
      cctx.fill();
    }
    cctx.restore();
    // Crisp shoreline ring
    cctx.save();
    cctx.strokeStyle = 'rgba(220, 245, 240, 0.45)';
    cctx.lineWidth = 2.2;
    cctx.beginPath();
    cctx.ellipse(mx, my, m.rx - 1.5, m.ry - 1.5, 0, 0, Math.PI * 2);
    cctx.stroke();
    cctx.strokeStyle = palette.outline;
    cctx.lineWidth = 1.6;
    cctx.beginPath();
    cctx.ellipse(mx, my, m.rx, m.ry, 0, 0, Math.PI * 2);
    cctx.stroke();
    cctx.restore();
  });

  // Authentic pixel-art suspension rope bridge (matches preview_campaign_acts.html "rope" style 1:1)
  const drawWoodenBridge = (x1, y1, bw, bh, isH = false) => {
    const x2 = x1 + bw;
    const y2 = y1 + bh;
    const plankTones = ['#b87439', '#a56530', '#c48144', '#9a5d2a'];
    cctx.save();
    if (isH) {
      const steps = Math.max(5, Math.floor((bw - 8) / 7));
      const stepW = (bw - 8) / steps;
      const sagAt = (t) => Math.sin(t * Math.PI) * 3.5;

      cctx.fillStyle = 'rgba(10, 40, 48, 0.36)';
      cctx.fillRect(Math.round(x1 + 3), Math.round(y2 + 1), Math.round(bw - 6), 7);

      cctx.fillStyle = '#5c3c20';
      cctx.fillRect(Math.round(x1 + 2), Math.round(y1 + 5), Math.round(bw - 4), 2);
      cctx.fillRect(Math.round(x1 + 2), Math.round(y2 - 7), Math.round(bw - 4), 2);

      for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps;
        const px = Math.round(x1 + 4 + i * stepW);
        const pw = Math.max(3, Math.round(stepW - 2));
        const sag = Math.round(sagAt(t));
        const py = Math.round(y1 + 4 + sag);
        const ph = Math.round(bh - 8);

        cctx.fillStyle = '#24150c';
        cctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
        cctx.fillStyle = plankTones[i % plankTones.length];
        cctx.fillRect(px, py, pw, ph);
        cctx.fillStyle = '#e3b074';
        cctx.fillRect(px, py, pw, 2);
        cctx.fillStyle = '#6e4320';
        cctx.fillRect(px, py + ph - 2, pw, 2);
      }

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = Math.round(x1 + 3 + i * stepW);
        const sag = sagAt(t);
        const topY = Math.round(y1 - 1 + sag);
        const botY = Math.round(y2 - 3 + sag);
        if (i < steps) {
          const segW = Math.ceil(stepW) + 1;
          cctx.fillStyle = '#24150c';
          cctx.fillRect(px, topY - 1, segW, 4);
          cctx.fillRect(px, botY - 1, segW, 4);
          cctx.fillStyle = (i % 2 === 0) ? '#e5c687' : '#c69e5c';
          cctx.fillRect(px, topY, segW, 2);
          cctx.fillRect(px, botY, segW, 2);
        }
      }

      for (const postX of [Math.round(x1 - 1), Math.round(x2 - 6)]) {
        for (const postY of [Math.round(y1 - 4), Math.round(y2 - 4)]) {
          cctx.fillStyle = '#24150c';
          cctx.fillRect(postX - 1, postY - 1, 8, 9);
          cctx.fillStyle = '#8b5a2b';
          cctx.fillRect(postX, postY, 6, 7);
          cctx.fillStyle = '#c99052';
          cctx.fillRect(postX, postY, 6, 2);
          cctx.fillStyle = '#ead098';
          cctx.fillRect(postX, postY + 3, 6, 2);
        }
      }
    } else {
      const steps = Math.max(5, Math.floor((bh - 8) / 7));
      const stepH = (bh - 8) / steps;

      cctx.fillStyle = 'rgba(10, 40, 48, 0.36)';
      cctx.fillRect(Math.round(x1 + 5), Math.round(y1 + 3), Math.round(bw - 2), Math.round(bh - 6));

      cctx.fillStyle = '#5c3c20';
      cctx.fillRect(Math.round(x1 + 6), Math.round(y1 + 2), 2, Math.round(bh - 4));
      cctx.fillRect(Math.round(x2 - 8), Math.round(y1 + 2), 2, Math.round(bh - 4));

      for (let i = 0; i < steps; i++) {
        const py = Math.round(y1 + 4 + i * stepH);
        const ph = Math.max(3, Math.round(stepH - 2));
        const pinch = Math.round(Math.sin(((i + 0.5) / steps) * Math.PI) * 1.5);
        const px = Math.round(x1 + 4 + pinch);
        const pw = Math.round(bw - 8 - pinch * 2);

        cctx.fillStyle = '#24150c';
        cctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
        cctx.fillStyle = plankTones[i % plankTones.length];
        cctx.fillRect(px, py, pw, ph);
        cctx.fillStyle = '#e3b074';
        cctx.fillRect(px, py, pw, 2);
        cctx.fillStyle = '#6e4320';
        cctx.fillRect(px, py + ph - 1, pw, 1);
      }

      for (let i = 0; i < steps; i++) {
        const py = Math.round(y1 + 3 + i * stepH);
        const segH = Math.ceil(stepH) + 1;
        const pinch = Math.round(Math.sin(((i + 0.5) / steps) * Math.PI) * 1.5);
        const lx = Math.round(x1 + pinch);
        const rx = Math.round(x2 - 4 - pinch);

        cctx.fillStyle = '#24150c';
        cctx.fillRect(lx - 1, py, 4, segH);
        cctx.fillRect(rx - 1, py, 4, segH);
        cctx.fillStyle = (i % 2 === 0) ? '#e5c687' : '#c69e5c';
        cctx.fillRect(lx, py, 2, segH);
        cctx.fillRect(rx, py, 2, segH);
      }

      for (const postY of [Math.round(y1 - 1), Math.round((y1 + y2) / 2 - 3), Math.round(y2 - 6)]) {
        const isMid = postY === Math.round((y1 + y2) / 2 - 3);
        const sz = isMid ? 5 : 6;
        const lx = Math.round(x1 - (isMid ? 1 : 3));
        const rx = Math.round(x2 - (isMid ? 4 : 3));
        for (const postX of [lx, rx]) {
          cctx.fillStyle = '#24150c';
          cctx.fillRect(postX - 1, postY - 1, sz + 2, sz + 3);
          cctx.fillStyle = '#8b5a2b';
          cctx.fillRect(postX, postY, sz, sz + 1);
          cctx.fillStyle = '#c99052';
          cctx.fillRect(postX, postY, sz, 2);
          cctx.fillStyle = '#ead098';
          cctx.fillRect(postX, postY + 3, sz, 2);
        }
      }
    }
    cctx.restore();
  };

  // Custom editor bridges (if saved in SKIRMISH_MAP_DECOR)
  if (customDecor?.bridges?.length) {
    const tileW = WORLD_W / 9;
    const tileH = WORLD_H / 14;
    for (const br of customDecor.bridges) {
      const thick = br.thickness || 1.4;
      if (br.orientation === 'h') {
        const xMin = Math.min(br.c1, br.c2) * tileW;
        const bw = Math.abs(br.c2 - br.c1) * tileW;
        const yTop = (br.r - thick / 2) * tileH;
        const bh = thick * tileH;
        drawWoodenBridge(xMin, yTop, bw, bh, true);
      } else {
        const xMin = (br.c - thick / 2) * tileW;
        const bw = thick * tileW;
        const yTop = Math.min(br.r1, br.r2) * tileH;
        const bh = Math.abs(br.r2 - br.r1) * tileH;
        drawWoodenBridge(xMin, yTop, bw, bh, false);
      }
    }
  } else if (currentMap === 'puentes' && !hasCustomMask) {
    // Default river channel & two bridges (used in Campaign/Defense or until custom mask is painted)
    const riverWaterImg = getSprite(TERRAIN_SPRITES.waterBg);
    cctx.fillStyle = palette.cliffFace;
    cctx.fillRect(0, RIVER_TOP - 6, WORLD_W, (RIVER_BOTTOM - RIVER_TOP) + 12);
    if (riverWaterImg) {
      const pat = cctx.createPattern(riverWaterImg, 'repeat');
      cctx.fillStyle = pat || palette.waterBg;
    } else {
      cctx.fillStyle = palette.waterBg;
    }
    cctx.fillRect(0, RIVER_TOP, WORLD_W, RIVER_BOTTOM - RIVER_TOP);
    cctx.fillStyle = 'rgba(20, 58, 62, 0.35)';
    cctx.fillRect(0, RIVER_TOP, WORLD_W, 8);
    cctx.fillStyle = 'rgba(232, 252, 250, 0.55)';
    cctx.fillRect(0, RIVER_TOP + 1, WORLD_W, 2.5);
    cctx.fillRect(0, RIVER_BOTTOM - 3.5, WORLD_W, 2.5);
    cctx.fillStyle = palette.outline;
    cctx.fillRect(0, RIVER_TOP - 1, WORLD_W, 2);
    cctx.fillRect(0, RIVER_BOTTOM - 1, WORLD_W, 2);

    BRIDGES.forEach((b) => {
      drawWoodenBridge(b.xMin, RIVER_TOP - 11, b.xMax - b.xMin, (RIVER_BOTTOM - RIVER_TOP) + 22, false);
    });
  }

  // Static Central Hill (Tiny Swords plateau + ramps, skipped when custom terrain mask is painted)
  if (currentMap === 'colina' && !hasCustomMask) {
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
  const { currentMap, phase, gameMode } = state;
  const mapDef = getMapDef(currentMap, gameMode);
  const isIsland = mapDef.framing === 'island';
  const t = state.animTime || 0;
  const foamImg = getSprite(TERRAIN_SPRITES.waterFoam);

  // 1. Animated foam around islands (island-framed maps only)
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (isIsland) {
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
  }

  // 2. Single blit of pre-rendered static terrain at DPR resolution
  const staticCanvas = getOrBakeStaticTerrain(state, flipped, dpr);
  ctx.drawImage(staticCanvas, 0, 0, WORLD_W, WORLD_H);

  // 2b. Animated ripples in default Two Bridges channel (when no custom mask is painted)
  const hasCustomMask = Boolean(gameMode !== 'defense' && SKIRMISH_MAP_DECOR[currentMap]?.mask?.length);
  if (currentMap === 'puentes' && !hasCustomMask) {
    const flow = (t * 24) % 48;
    ctx.fillStyle = 'rgba(235, 252, 250, 0.45)';
    for (let wx = -24 + flow; wx < WORLD_W + 24; wx += 48) {
      const onBridge1 = wx > BRIDGES[0].xMin - 8 && wx < BRIDGES[0].xMax + 4;
      const onBridge2 = wx > BRIDGES[1].xMin - 8 && wx < BRIDGES[1].xMax + 4;
      if (!onBridge1 && !onBridge2) ctx.fillRect(Math.round(wx), RIVER_CENTER - 7, 14, 3);
      const wx2 = wx + 22;
      const onB1b = wx2 > BRIDGES[0].xMin - 8 && wx2 < BRIDGES[0].xMax + 4;
      const onB2b = wx2 > BRIDGES[1].xMin - 8 && wx2 < BRIDGES[1].xMax + 4;
      if (!onB1b && !onB2b) ctx.fillRect(Math.round(wx2), RIVER_CENTER + 7, 12, 3);
    }
  }
  ctx.restore();

  // 3. Animated water ripples inside lakes (Twin Lakes)
  const wRock = getSprite(TERRAIN_SPRITES.waterRocks[0]);
  const wrFrame = Math.floor(t * 7) % 16;
  (mapDef.lakes || []).forEach((lk, idx) => {
    const lx = vx(lk.x, flipped);
    const ly = vy(lk.y, flipped);
    const drift = Math.sin(t * 2.1 + idx * 1.9) * 5;
    ctx.save();
    ctx.fillStyle = 'rgba(235, 252, 250, 0.45)';
    ctx.fillRect(Math.round(lx - 18 + drift), Math.round(ly - 8), 16, 2.5);
    ctx.fillRect(Math.round(lx + 4 - drift), Math.round(ly + 10), 14, 2.5);
    if (wRock) {
      ctx.imageSmoothingEnabled = false;
      const f = (wrFrame + idx * 6) % 16;
      ctx.drawImage(wRock, f * 64, 0, 64, 64, lx - 14, ly - 15, 28, 28);
    }
    ctx.restore();
  });

  // Animated bubbles in shallow slow pools (if any)
  mapDef.muds.forEach((m, idx) => {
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

  // 5. Animated ambient decor (sea rocks/duck on island maps, handcrafted biome decor on all maps)
  drawBattleAmbientProps(ctx, currentMap, t, flipped, isIsland, gameMode);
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

  // Organic rock (authentic Tiny Swords boulder sprites, with procedural fallback)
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

