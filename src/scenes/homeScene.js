// =========================================================================
// LIVE HOME SCREEN SCENE — ORGANIC MEDIEVAL TINY SWORDS ISLAND
// =========================================================================
import {
  TERRAIN_SPRITES,
  PAWN_WORK_SPRITES,
  getSprite,
  getSpriteLoadVersion,
  getUnitSheetSpec,
  drawSpriteFrame
} from '../render/sprites.js';
import {
  GRID_COLS,
  GRID_ROWS,
  LAND_MASK,
  ELEVATED_RECTS,
  MID_HILL_L1_MASK,
  MID_HILL_L2_RECT,
  RAMPS,
  BUILDINGS,
  STATIC_TROOPS,
  TREES,
  BUSHES,
  ROCKS,
  RESOURCES,
  WORKERS,
  PATROLS,
  WATER_PROPS
} from './homeSceneData.js';
import {
  getCloudShadowSprite,
  drawTile,
  computeCoastTiles,
  drawOrganicLandMask,
  drawElevatedMask,
  drawElevatedRect,
  drawCoastWaterFoam,
  updatePatrolList
} from '../render/tilemapRenderer.js';

// Offscreen cache for static terrain (organic coast, clean plateaus, ramps, and rocks)
const homeTerrainCache = {
  canvas: null,
  key: ''
};
let waterPattern = null;
let waterPatternCtx = null;

function isLand(c, r) {
  if (r < 0) return false;
  if (r >= GRID_ROWS) return LAND_MASK[GRID_ROWS - 1][Math.max(0, Math.min(GRID_COLS - 1, c))] === '1';
  if (c < 0) return LAND_MASK[r][0] === '1';
  if (c >= GRID_COLS) return LAND_MASK[r][GRID_COLS - 1] === '1';
  return LAND_MASK[r][c] === '1';
}

// Semi-random cloud system drifting over the island (avoiding Clash & title band: yNorm 0.11..0.41)
function pickCloudBandY(slot) {
  if (slot === 0) return 0.03 + Math.random() * 0.07;
  if (slot === 1) return 0.42 + Math.random() * 0.13;
  if (slot === 2) return 0.57 + Math.random() * 0.14;
  if (slot === 3) return 0.74 + Math.random() * 0.11;
  return 0.87 + Math.random() * 0.09;
}

const cloudSystem = {
  initialized: false,
  items: []
};

function ensureCloudSystem(w) {
  if (cloudSystem.initialized) return;
  cloudSystem.initialized = true;
  cloudSystem.items = [];
  for (let i = 0; i < 5; i++) {
    cloudSystem.items.push({
      slot: i,
      idx: i % 3,
      x: (i / 5) * (w + 180) - 90 + (Math.random() - 0.5) * 60,
      yNorm: pickCloudBandY(i),
      scale: 0.26 + Math.random() * 0.13,
      speed: 6.5 + Math.random() * 6.5,
      alpha: i === 2 ? 0.26 + Math.random() * 0.10 : 0.38 + Math.random() * 0.14
    });
  }
}

function updateAndDrawClouds(ctx, w, h, dt) {
  ensureCloudSystem(w);

  for (const cl of cloudSystem.items) {
    const src = TERRAIN_SPRITES.clouds[cl.idx % TERRAIN_SPRITES.clouds.length];
    const img = getSprite(src);
    const cw = 576 * cl.scale;
    const ch = 256 * cl.scale;

    cl.x += cl.speed * dt;
    if (cl.x - cw * 0.55 > w) {
      cl.idx = Math.floor(Math.random() * TERRAIN_SPRITES.clouds.length);
      cl.scale = 0.26 + Math.random() * 0.13;
      cl.speed = 6.5 + Math.random() * 6.5;
      cl.yNorm = pickCloudBandY(cl.slot);
      cl.alpha = cl.slot === 2 ? 0.24 + Math.random() * 0.10 : 0.36 + Math.random() * 0.16;
      cl.x = -576 * cl.scale * 0.65 - Math.random() * 60;
    }

    if (!img) continue;
    const cy = cl.yNorm * h;
    const shadowImg = getCloudShadowSprite(src, img, '#0a2228');

    ctx.save();
    ctx.globalAlpha = cl.alpha * 0.34;
    const sw = cw * 0.94;
    const sh = ch * 0.94;
    ctx.drawImage(shadowImg, cl.x - sw / 2 + 16, cy - sh / 2 + 24, sw, sh);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = cl.alpha;
    ctx.drawImage(img, cl.x - cw / 2, cy - ch / 2, cw, ch);
    ctx.restore();
  }
}

function getOrBakeHomeTerrain(w, h, dpr, showStaticProps = true) {
  const spriteVer = getSpriteLoadVersion();
  const scaleDpr = Math.min(2, Math.max(1, dpr));
  const key = `${Math.round(w)}x${Math.round(h)}|${spriteVer}|${scaleDpr}|${showStaticProps ? 1 : 0}`;
  if (homeTerrainCache.canvas && homeTerrainCache.key === key) {
    return homeTerrainCache.canvas;
  }

  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(w * scaleDpr));
  off.height = Math.max(1, Math.round(h * scaleDpr));
  const octx = off.getContext('2d');
  octx.scale(scaleDpr, scaleDpr);
  octx.imageSmoothingEnabled = false;

  const tw = w / GRID_COLS;
  const th = h / GRID_ROWS;
  const sheet = getSprite(TERRAIN_SPRITES.tilemaps.pradera);

  if (sheet) {
    drawOrganicLandMask(octx, sheet, LAND_MASK, GRID_COLS, GRID_ROWS, isLand, tw, th);

    for (const rect of ELEVATED_RECTS) {
      drawElevatedRect(octx, sheet, rect, tw, th);
    }
    drawElevatedMask(octx, sheet, MID_HILL_L1_MASK, tw, th, { cols: GRID_COLS, rows: GRID_ROWS, bleedHorizontal: true });
    drawElevatedRect(octx, sheet, MID_HILL_L2_RECT, tw, th);

    for (const rm of RAMPS) {
      const sc = rm.side === 'left' ? 0 : 3;
      // Tuck ramp slightly into plateau to close the transparent edge margin
      const tuckX = rm.side === 'left' ? tw * 0.14 : -tw * 0.14;
      drawTile(octx, sheet, sc, 4, rm.c * tw + tuckX, rm.r * th, tw, th);
      drawTile(octx, sheet, sc, 5, rm.c * tw + tuckX, (rm.r + 1) * th, tw, th);
    }
  } else {
    octx.fillStyle = '#74b857';
    octx.fillRect(tw, th * 2, tw * 9, th * 13);
  }

  if (showStaticProps) {
    for (const r of ROCKS) {
      const img = getSprite(TERRAIN_SPRITES.rocks[r.idx % TERRAIN_SPRITES.rocks.length]);
      if (!img) continue;
      const size = tw * (r.scale || 0.68);
      octx.drawImage(img, r.c * tw - size / 2, r.r * th - size / 2, size, size);
    }

    for (const res of RESOURCES) {
      if (res.kind === 'stump') {
        const list = TERRAIN_SPRITES.stumps;
        const img = getSprite(list[(res.idx || 0) % list.length]);
        if (img) {
          const sw = tw * 0.95;
          const sh = sw * (256 / 192);
          octx.drawImage(img, res.c * tw - sw / 2, res.r * th - sh * 0.72, sw, sh);
        }
      } else if (res.kind === 'wood') {
        const img = getSprite(TERRAIN_SPRITES.woodPile);
        if (img) {
          const s = tw * 0.84;
          octx.drawImage(img, res.c * tw - s / 2, res.r * th - s / 2, s, s);
        }
      } else if (res.kind === 'gold') {
        const list = TERRAIN_SPRITES.goldStones;
        const img = getSprite(list[(res.idx || 0) % list.length]);
        if (img) {
          const s = tw * 1.12;
          octx.drawImage(img, res.c * tw - s / 2, res.r * th - s / 2, s, s);
        }
      }
    }
  }

  homeTerrainCache.canvas = off;
  homeTerrainCache.key = key;
  return off;
}

function updatePatrols(dt) {
  updatePatrolList(PATROLS, dt);
}

const COAST_TILES = computeCoastTiles(LAND_MASK, GRID_COLS, GRID_ROWS, isLand);

function drawWaterFoam(ctx, foamImg, tw, th, t) {
  drawCoastWaterFoam(ctx, foamImg, COAST_TILES, tw, th, t);
}

export function renderHomeScene(ctx, canvas, timeSec, dt, options = {}) {
  if (!ctx || !canvas) return;
  const showEntities = options.showEntities !== false;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || canvas.width / dpr;
  const h = canvas.clientHeight || canvas.height / dpr;
  if (w <= 0 || h <= 0) return;

  if (showEntities) updatePatrols(dt);

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const tw = w / GRID_COLS;
  const th = h / GRID_ROWS;

  // 1. Base Tiny Swords ocean
  const waterImg = getSprite(TERRAIN_SPRITES.waterBg);
  if (waterImg) {
    if (!waterPattern || waterPatternCtx !== ctx) {
      waterPattern = ctx.createPattern(waterImg, 'repeat');
      waterPatternCtx = ctx;
    }
    ctx.fillStyle = waterPattern || '#47aba9';
  } else {
    ctx.fillStyle = '#47aba9';
  }
  ctx.fillRect(0, 0, w, h);

  // 2. Animated foam hugging every cove and cape along the coast
  drawWaterFoam(ctx, getSprite(TERRAIN_SPRITES.waterFoam), tw, th, timeSec);

  // 3. Baked terrain (organic coast, clean plateaus, ramps, and rocks)
  const terrain = getOrBakeHomeTerrain(w, h, dpr, showEntities);
  ctx.drawImage(terrain, 0, 0, w, h);

  if (showEntities) {
    // 4. Animated water rocks and floating rubber ducks
    for (const wp of WATER_PROPS) {
      const x = wp.c * tw;
      const y = wp.r * th;
      if (wp.kind === 'rock') {
        const img = getSprite(TERRAIN_SPRITES.waterRocks[wp.idx % TERRAIN_SPRITES.waterRocks.length]);
        if (!img) continue;
        const frame = Math.floor(timeSec * 8 + wp.r) % 16;
        const size = tw * 0.88;
        ctx.drawImage(img, frame * 64, 0, 64, 64, x - size / 2, y - size / 2, size, size);
      } else if (wp.kind === 'duck') {
        const img = getSprite(TERRAIN_SPRITES.rubberDuck);
        if (!img) continue;
        const frame = Math.floor(timeSec * 4.5 + wp.c) % 3;
        const bob = Math.sin(timeSec * 2.6 + wp.c) * 2;
        const size = tw * 0.56;
        ctx.save();
        ctx.translate(x, y + bob);
        if (wp.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, frame * 32, 0, 32, 32, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }

    // 5. Y-sorted queue for true 2.5D depth
    const drawables = [];

    // Buildings with native 1:1 aspect ratio
    for (const b of BUILDINGS) {
      const img = getSprite(b.sprite);
      if (!img || !img.naturalWidth) continue;
      const bw = b.bw * tw;
      const bh = bw * (img.naturalHeight / img.naturalWidth);
      const bx = b.c * tw;
      const by = b.r * th;

      drawables.push({
        y: by + bh * 0.32,
        draw: () => {
          ctx.fillStyle = 'rgba(18, 30, 22, 0.24)';
          ctx.beginPath();
          ctx.ellipse(bx, by + bh * 0.36, bw * 0.44, bh * 0.13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(img, bx - bw / 2, by - bh / 2, bw, bh);
        }
      });
    }

    // Rooftop guards (castle, tower, barracks) and beside archery
    for (const st of STATIC_TROOPS) {
      drawables.push({
        y: (st.sortY || st.r) * th,
        draw: () => {
          const spec = getUnitSheetSpec(st.type, st.team);
          if (!spec) return;
          const img = getSprite(spec.idle.src);
          if (!img) return;
          const frame = Math.floor(timeSec * 8 + st.phase) % spec.idle.frames;
          const size = tw * (st.roof ? 1.18 : 1.48);
          const x = st.c * tw;
          const y = st.r * th;
          if (!st.roof) {
            ctx.fillStyle = 'rgba(15, 25, 20, 0.28)';
            ctx.beginPath();
            ctx.ellipse(x, y + 2, tw * 0.24, th * 0.08, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          drawSpriteFrame(ctx, img, frame, spec.frameSize, x, y - size * 0.16, size, size, st.flip);
        }
      });
    }

    // Wind-swaying trees (supports 192x256 for tree1/2 and 192x192 for tree3/4)
    for (const tr of TREES) {
      drawables.push({
        y: tr.r * th,
        draw: () => {
          const img = getSprite(TERRAIN_SPRITES.trees[tr.idx % TERRAIN_SPRITES.trees.length]);
          if (!img || !img.naturalHeight) return;
          const frameH = img.naturalHeight;
          const frame = Math.floor(timeSec * 6.5 + tr.c * 1.7 + tr.r) % 8;
          const sizeW = tw * 1.38 * (tr.scale || 1);
          const sizeH = sizeW * (frameH / 192);
          ctx.save();
          ctx.translate(tr.c * tw, tr.r * th);
          if (tr.flip) ctx.scale(-1, 1);
          ctx.drawImage(img, frame * 192, 0, 192, frameH, -sizeW / 2, -sizeH * 0.78, sizeW, sizeH);
          ctx.restore();
        }
      });
    }

    // Animated bushes (bush1..bush4)
    for (const bu of BUSHES) {
      drawables.push({
        y: bu.r * th,
        draw: () => {
          const img = getSprite(TERRAIN_SPRITES[bu.type]);
          if (!img) return;
          const frame = Math.floor(timeSec * 6 + bu.c) % 8;
          const size = tw * 0.94 * (bu.scale || 1);
          ctx.drawImage(img, frame * 128, 0, 128, 128, bu.c * tw - size / 2, bu.r * th - size * 0.62, size, size);
        }
      });
    }

    // Grazing sheep (idle and eating grass)
    for (const res of RESOURCES) {
      if (res.kind !== 'sheep') continue;
      drawables.push({
        y: res.r * th,
        draw: () => {
          const src = res.grass ? TERRAIN_SPRITES.sheepGrass : TERRAIN_SPRITES.sheepIdle;
          const img = getSprite(src);
          if (!img) return;
          const totalFrames = res.grass ? 12 : 6;
          const frame = Math.floor(timeSec * 6 + res.phase) % totalFrames;
          const size = tw * 0.9;
          drawSpriteFrame(ctx, img, frame, 128, res.c * tw, res.r * th - size * 0.16, size, size, res.flip);
        }
      });
    }

    // Working pawns (axe, hammer, and pickaxe)
    for (const wk of WORKERS) {
      drawables.push({
        y: wk.r * th,
        draw: () => {
          const src = PAWN_WORK_SPRITES[wk.action];
          const img = getSprite(src);
          if (!img) return;
          const frames = wk.action === 'hammer' ? 3 : 6;
          const frame = Math.floor(timeSec * 8 + wk.phase) % frames;
          const size = tw * 1.46;
          const x = wk.c * tw;
          const y = wk.r * th;
          ctx.fillStyle = 'rgba(15, 25, 20, 0.25)';
          ctx.beginPath();
          ctx.ellipse(x, y + 2, tw * 0.24, th * 0.08, 0, 0, Math.PI * 2);
          ctx.fill();
          drawSpriteFrame(ctx, img, frame, 192, x, y - size * 0.15, size, size, wk.flip);
        }
      });
    }

    // Patrols respecting elevation levels and using ramps (including pawn carrying meat)
    for (const p of PATROLS) {
      drawables.push({
        y: p.y * th,
        draw: () => {
          const x = p.x * tw;
          const y = p.y * th;

          if (p.pawnMeat) {
            const src = p.moving ? PAWN_WORK_SPRITES.meatRun : PAWN_WORK_SPRITES.meatIdle;
            const img = getSprite(src);
            if (!img) return;
            const frames = p.moving ? 6 : 8;
            const frame = Math.floor(timeSec * (p.moving ? 9 : 7)) % frames;
            const size = tw * 1.46;
            ctx.fillStyle = 'rgba(15, 25, 20, 0.25)';
            ctx.beginPath();
            ctx.ellipse(x, y + 2, tw * 0.24, th * 0.08, 0, 0, Math.PI * 2);
            ctx.fill();
            drawSpriteFrame(ctx, img, frame, 192, x, y - size * 0.15, size, size, p.flipX);
            return;
          }

          const spec = getUnitSheetSpec(p.type, p.team);
          if (!spec) return;
          const clip = p.moving ? spec.run : spec.idle;
          const img = getSprite(clip.src);
          if (!img) return;
          const fps = p.moving ? 10 : 8;
          const frame = Math.floor(timeSec * fps) % clip.frames;
          const scale = spec.frameSize === 320 ? 2.25 : 1.5;
          const size = tw * scale;
          ctx.fillStyle = 'rgba(15, 25, 20, 0.28)';
          ctx.beginPath();
          ctx.ellipse(x, y + 2, tw * 0.26, th * 0.08, 0, 0, Math.PI * 2);
          ctx.fill();
          drawSpriteFrame(ctx, img, frame, spec.frameSize, x, y - tw * 0.24, size, size, p.flipX);
        }
      });
    }

    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();
  }

  // 6. Semi-random clouds with accurate drop shadows
  updateAndDrawClouds(ctx, w, h, dt);

  ctx.restore();
}
