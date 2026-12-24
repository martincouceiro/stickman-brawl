import { CAMPAIGN_STAGES } from './defense.js';
import { getLang, tRegion, t } from './i18n.js';
import {
  TERRAIN_SPRITES,
  PAWN_WORK_SPRITES,
  FX_SPRITES,
  getSprite,
  getSpriteLoadVersion,
  getUnitSheetSpec
} from './sprites.js';

// Caché offscreen de las islas, puentes, ruta y carteles estáticos del mapa de campaña
const campaignStaticCache = {
  canvas: null,
  key: ''
};
let campWaterPattern = null;
let campWaterPatternCtx = null;

// Animaciones activas de subida de nivel en el mapa de campaña
const activeLevelUpFx = [];

export function triggerCampaignLevelUpFx(xPct, yPct, newLevel) {
  const particles = [];
  for (let i = 0; i < 18; i++) {
    const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
    const spd = 28 + Math.random() * 55;
    particles.push({
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 35,
      size: 2.8 + Math.random() * 2.5,
      color: i % 2 === 0 ? '#fde047' : '#38bdf8'
    });
  }
  activeLevelUpFx.push({
    xPct,
    yPct,
    newLevel,
    startTime: performance.now() / 1000,
    duration: 1.5,
    particles
  });
}

// =========================================================================
// MAPA DE CAMPAÑA — TILEMAP AUTÉNTICO DE TINY SWORDS (ARCHIPIÉLAGO 2.5D)
// =========================================================================
// Cuadrícula virtual: 12 columnas x 25 filas (proporción exacta del tablero)
const GRID_COLS = 12;
const GRID_ROWS = 25;
const SRC_TILE = 64;

// Definición de las 5 islas con plataformas planas (level 0) y mesetas con acantilado (level 1)
// Coordenadas en tiles (c: 0..11, r: 0..24) alineadas con los 10 niveles de CAMPAIGN_STAGES
const ARCHIPELAGO_ISLANDS = [
  // 1. PRADERA DEL ALBA (Niveles 1 [50%,92%] y 2 [28%,83%]) — Tierras Verdes del Sur
  {
    biome: 'pradera',
    label: 'Pradera del Alba',
    labelPos: { x: 80, y: 92 },
    // Plataforma continental sur conectada hacia el norte
    baseRects: [
      { c: 1, r: 21, w: 8, h: 3 },
      { c: 1, r: 19, w: 6, h: 3 }
    ],
    elevatedRects: [
      { c: 2, r: 20, w: 3, h: 1, onWater: false }
    ],
    islets: [{ c: 10, r: 23 }],
    trees: [{ c: 1.5, r: 20.6, idx: 0 }, { c: 8.2, r: 22.7, idx: 1 }],
    bushes: [{ c: 5.5, r: 21.7, type: 'bush1' }, { c: 2.3, r: 23.2, type: 'bush3' }],
    rocks: [{ c: 8.1, r: 21.6, idx: 0 }],
    resources: [
      { kind: 'sheep', c: 3.6, r: 22.5, flip: false },
      { kind: 'sheep', c: 4.3, r: 22.8, flip: true },
      { kind: 'wood', c: 7.4, r: 23.2 }
    ],
    workers: [{ action: 'axe', c: 7.6, r: 22.9, flip: false }],
    guards: [{ type: 'espadachin', team: 'blue', c: 4.2, r: 23.4, flip: false }]
  },
  // 2. PUENTES DE PIEDRAGRIS (Niveles 3 [68%,74%] y 4 [34%,65%]) — Paso Fluvial
  {
    biome: 'puentes',
    label: 'Piedragris',
    labelPos: { x: 18, y: 74 },
    baseRects: [
      { c: 5, r: 17, w: 6, h: 3 },
      { c: 1, r: 15, w: 5, h: 3 }
    ],
    elevatedRects: [
      { c: 7, r: 17, w: 3, h: 1, onWater: false },
      { c: 2, r: 15, w: 3, h: 1, onWater: false }
    ],
    bridge: { c1: 6.1, r1: 18.0, c2: 5.0, r2: 16.8 },
    islets: [{ c: 10, r: 15 }],
    trees: [{ c: 9.8, r: 17.5, idx: 1 }, { c: 2.2, r: 15.5, idx: 0 }],
    bushes: [{ c: 6.5, r: 19.3, type: 'bush2' }, { c: 5.2, r: 15.6, type: 'bush3' }],
    rocks: [{ c: 9.4, r: 19.4, idx: 2 }],
    resources: [{ kind: 'wood', c: 4.6, r: 17.4 }],
    workers: [{ action: 'hammer', c: 5.0, r: 17.3, flip: true }],
    guards: [{ type: 'lancero', team: 'red', c: 9.6, r: 19.3, flip: true }]
  },
  // 3. SENDAS DE SOMBRA (Niveles 5 [66%,56%] y 6 [30%,47%]) — Bosque Antiguo
  {
    biome: 'bosque',
    label: 'Sendas de Sombra',
    labelPos: { x: 80, y: 47 },
    baseRects: [
      { c: 4, r: 12, w: 7, h: 4 },
      { c: 1, r: 10, w: 6, h: 3 }
    ],
    elevatedRects: [
      { c: 6, r: 12, w: 3, h: 2, onWater: false },
      { c: 2, r: 10, w: 3, h: 1, onWater: false }
    ],
    islets: [{ c: 0, r: 14 }],
    trees: [
      { c: 9.8, r: 13.5, idx: 0 },
      { c: 5.2, r: 13.3, idx: 1 },
      { c: 1.5, r: 11.2, idx: 0 },
      { c: 4.3, r: 10.5, idx: 1 }
    ],
    bushes: [
      { c: 9.8, r: 14.8, type: 'bush3' },
      { c: 2.8, r: 12.4, type: 'bush1' },
      { c: 5.4, r: 11.1, type: 'bush2' }
    ],
    rocks: [{ c: 9.6, r: 12.6, idx: 1 }],
    resources: [{ kind: 'gold', c: 4.5, r: 12.4 }],
    workers: [{ action: 'pickaxe', c: 4.0, r: 12.4, flip: false }],
    guards: [{ type: 'arquero', team: 'red', c: 5.5, r: 14.3, flip: true }]
  },
  // 4. MURALLA DEL DESFILADERO (Niveles 7 [68%,38%] y 8 [34%,29%]) — Paso de Montaña
  {
    biome: 'colina',
    label: 'Desfiladero',
    labelPos: { x: 18, y: 38 },
    baseRects: [
      { c: 4, r: 8, w: 7, h: 3 },
      { c: 1, r: 6, w: 7, h: 3 }
    ],
    elevatedRects: [
      { c: 6, r: 8, w: 4, h: 2, onWater: false },
      { c: 2, r: 6, w: 4, h: 2, onWater: false }
    ],
    ramps: [{ c: 5, r: 8, side: 'left' }],
    islets: [{ c: 10, r: 6 }],
    trees: [{ c: 9.8, r: 8.7, idx: 1 }, { c: 2.2, r: 6.7, idx: 0 }],
    bushes: [{ c: 6.4, r: 9.3, type: 'bush3' }, { c: 6.3, r: 6.8, type: 'bush2' }],
    rocks: [{ c: 9.2, r: 9.5, idx: 3 }, { c: 5.5, r: 7.4, idx: 2 }],
    resources: [
      { kind: 'gold', c: 6.4, r: 7.5 },
      { kind: 'sheep', c: 3.1, r: 7.4, flip: false }
    ],
    workers: [{ action: 'pickaxe', c: 5.9, r: 7.5, flip: false }],
    guards: [{ type: 'escudero', team: 'red', c: 6.5, r: 8.7, flip: false }]
  },
  // 5. CIUDADELA DE CENIZA (Niveles 9 [66%,20%] y 10 [50%,10%]) — Fortaleza del Norte
  {
    biome: 'ruinas',
    label: 'Ciudadela de Ceniza',
    labelPos: { x: 24, y: 17 },
    baseRects: [
      { c: 4, r: 4, w: 7, h: 3 },
      { c: 1, r: 1, w: 10, h: 4 }
    ],
    elevatedRects: [
      { c: 3, r: 1, w: 6, h: 2, onWater: false },
      { c: 6, r: 4, w: 3, h: 1, onWater: false }
    ],
    ramps: [{ c: 2, r: 1, side: 'left' }, { c: 9, r: 1, side: 'right' }],
    islets: [{ c: 0, r: 4 }, { c: 11, r: 2 }],
    trees: [{ c: 3.5, r: 1.6, idx: 1 }, { c: 8.5, r: 1.6, idx: 0 }],
    bushes: [{ c: 9.8, r: 5.4, type: 'bush3' }, { c: 5.5, r: 4.6, type: 'bush3' }],
    rocks: [{ c: 8.4, r: 2.5, idx: 3 }, { c: 3.5, r: 2.4, idx: 2 }, { c: 6.4, r: 6.4, idx: 1 }],
    resources: [{ kind: 'gold', c: 9.8, r: 4.6 }],
    workers: [{ action: 'hammer', c: 3.9, r: 2.6, flip: false }],
    guards: [
      { type: 'mago', team: 'red', c: 4.4, r: 2.5, flip: false },
      { type: 'espadachin', team: 'red', c: 7.8, r: 2.5, flip: true }
    ]
  }
];

// Rocas animadas en el agua + patitos de goma flotando (¡como en la web de Tiny Swords!)
const WATER_PROPS = [
  { kind: 'rock', idx: 0, x: 12, y: 89 },
  { kind: 'rock', idx: 1, x: 86, y: 84 },
  { kind: 'rock', idx: 2, x: 14, y: 66 },
  { kind: 'rock', idx: 0, x: 88, y: 62 },
  { kind: 'rock', idx: 1, x: 89, y: 39 },
  { kind: 'rock', idx: 2, x: 11, y: 27 },
  { kind: 'rock', idx: 0, x: 13, y: 11 },
  { kind: 'rock', idx: 1, x: 88, y: 12 },
  { kind: 'duck', x: 82, y: 78, flip: false },
  { kind: 'duck', x: 86, y: 79.5, flip: true },
  { kind: 'duck', x: 16, y: 53, flip: false }
];

const CLOUDS = [
  { idx: 0, x: 15, y: 7, scale: 0.28, speed: 4.2, alpha: 0.48 },
  { idx: 1, x: 74, y: 32, scale: 0.25, speed: 3.1, alpha: 0.42 },
  { idx: 2, x: 22, y: 59, scale: 0.26, speed: 3.6, alpha: 0.44 },
  { idx: 0, x: 68, y: 84, scale: 0.24, speed: 2.9, alpha: 0.40 }
];

function drawTile(ctx, sheet, srcCol, srcRow, dx, dy, tw, th) {
  ctx.drawImage(
    sheet,
    srcCol * SRC_TILE,
    srcRow * SRC_TILE,
    SRC_TILE,
    SRC_TILE,
    Math.floor(dx),
    Math.floor(dy),
    Math.ceil(tw) + 0.5,
    Math.ceil(th) + 0.5
  );
}

function drawFlatNineSlice(ctx, sheet, rect, tw, th) {
  const { c, r, w, h } = rect;
  for (let dr = 0; dr < h; dr++) {
    for (let dc = 0; dc < w; dc++) {
      let sc = 1;
      let sr = 1;
      if (w === 1 && h === 1) {
        sc = 3; sr = 3;
      } else if (w === 1) {
        sc = 3;
        sr = dr === 0 ? 0 : dr === h - 1 ? 2 : 1;
      } else if (h === 1) {
        sr = 3;
        sc = dc === 0 ? 0 : dc === w - 1 ? 2 : 1;
      } else {
        sc = dc === 0 ? 0 : dc === w - 1 ? 2 : 1;
        sr = dr === 0 ? 0 : dr === h - 1 ? 2 : 1;
      }
      drawTile(ctx, sheet, sc, sr, (c + dc) * tw, (r + dr) * th, tw, th);
    }
  }
}

function drawElevatedNineSlice(ctx, sheet, rect, tw, th) {
  const { c, r, w, h, onWater } = rect;
  const cliffRow = onWater ? 5 : 4;

  // 1. Parte superior de la meseta (cols 5..8, rows 0..3)
  for (let dr = 0; dr < h; dr++) {
    for (let dc = 0; dc < w; dc++) {
      let sc = 6;
      let sr = 1;
      if (w === 1 && h === 1) {
        sc = 8; sr = 3;
      } else if (w === 1) {
        sc = 8;
        sr = dr === 0 ? 0 : dr === h - 1 ? 2 : 1;
      } else if (h === 1) {
        sr = 3;
        sc = dc === 0 ? 5 : dc === w - 1 ? 7 : 6;
      } else {
        sc = dc === 0 ? 5 : dc === w - 1 ? 7 : 6;
        sr = dr === 0 ? 0 : dr === h - 1 ? 2 : 1;
      }
      drawTile(ctx, sheet, sc, sr, (c + dc) * tw, (r + dr) * th, tw, th);
    }
  }

  // 2. Cara frontal del acantilado de piedra justo debajo de la meseta
  for (let dc = 0; dc < w; dc++) {
    const sc = w === 1 ? 8 : dc === 0 ? 5 : dc === w - 1 ? 7 : 6;
    drawTile(ctx, sheet, sc, cliffRow, (c + dc) * tw, (r + h) * th, tw, th);
  }
}

function drawWaterFoamForRect(ctx, foamImg, rect, tw, th, t) {
  if (!foamImg) return;
  const frame = Math.floor(t * 9) % 16;
  const sx = frame * 192;
  const foamW = tw * 2.25;
  const foamH = th * 2.25;

  // Dibujar espuma animada alrededor del perímetro de la isla
  for (let dr = 0; dr < rect.h; dr++) {
    for (let dc = 0; dc < rect.w; dc++) {
      const isEdge = dr === 0 || dr === rect.h - 1 || dc === 0 || dc === rect.w - 1;
      if (!isEdge) continue;
      const cx = (rect.c + dc + 0.5) * tw;
      const cy = (rect.r + dr + 0.5) * th;
      ctx.drawImage(foamImg, sx, 0, 192, 192, cx - foamW / 2, cy - foamH / 2, foamW, foamH);
    }
  }
}

function drawWoodenBridge(ctx, bridge, tw, th) {
  const p1x = bridge.c1 * tw;
  const p1y = bridge.r1 * th;
  const p2x = bridge.c2 * tw;
  const p2y = bridge.r2 * th;
  const angle = Math.atan2(p2y - p1y, p2x - p1x);
  const len = Math.hypot(p2x - p1x, p2y - p1y) + 12;

  ctx.save();
  ctx.translate((p1x + p2x) / 2, (p1y + p2y) / 2);
  ctx.rotate(angle);

  ctx.fillStyle = 'rgba(18, 62, 66, 0.32)';
  ctx.fillRect(-len / 2, -6, len, 20);

  ctx.fillStyle = '#c48a4f';
  ctx.strokeStyle = '#261409';
  ctx.lineWidth = 2.2;
  ctx.fillRect(-len / 2, -9, len, 18);
  ctx.strokeRect(-len / 2, -9, len, 18);

  ctx.strokeStyle = '#5c3618';
  ctx.lineWidth = 1.4;
  for (let px = -len / 2 + 7; px < len / 2; px += 7) {
    ctx.beginPath();
    ctx.moveTo(px, -8);
    ctx.lineTo(px, 8);
    ctx.stroke();
  }

  ctx.fillStyle = '#7c4c2b';
  ctx.fillRect(-len / 2, -11, len, 3.5);
  ctx.fillRect(-len / 2, 7.5, len, 3.5);
  ctx.restore();
}

function drawCurvedRoute(ctx, w, h, unlockedStage) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < CAMPAIGN_STAGES.length - 1; i++) {
    const a = CAMPAIGN_STAGES[i];
    const b = CAMPAIGN_STAGES[i + 1];
    const ax = (a.x / 100) * w;
    const ay = (a.y / 100) * h;
    const bx = (b.x / 100) * w;
    const by = (b.y / 100) * h;

    const mx = (ax + bx) / 2 + (i % 2 === 0 ? -16 : 16);
    const my = (ay + by) / 2;
    const isUnlockedSeg = b.id <= unlockedStage;

    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(mx, my, bx, by);

    ctx.setLineDash([7, 8]);
    ctx.strokeStyle = 'rgba(26, 20, 16, 0.58)';
    ctx.lineWidth = 6.2;
    ctx.stroke();

    ctx.strokeStyle = isUnlockedSeg ? '#fde68a' : 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 3.2;
    ctx.stroke();
  }
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawRegionBanner(ctx, island, w, h) {
  const bx = (island.labelPos.x / 100) * w;
  const by = (island.labelPos.y / 100) * h;
  const label = tRegion(island.id);

  ctx.save();
  ctx.font = '700 9.5px Cinzel, Georgia, serif';
  const textW = ctx.measureText(label).width;
  const bw = textW + 18;
  const bh = 22;

  // Sombra suave de pergamino medieval
  ctx.fillStyle = 'rgba(28, 16, 8, 0.35)';
  roundRectPath(ctx, bx - bw / 2 + 1.5, by - bh / 2 + 2.5, bw, bh, 7);
  ctx.fill();

  // Pergamino cálido con doble borde estilo mapa de fantasía
  ctx.fillStyle = 'rgba(252, 240, 210, 0.96)';
  ctx.strokeStyle = '#3b200e';
  ctx.lineWidth = 2;
  roundRectPath(ctx, bx - bw / 2, by - bh / 2, bw, bh, 7);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(180, 128, 62, 0.55)';
  ctx.lineWidth = 1;
  roundRectPath(ctx, bx - bw / 2 + 2.5, by - bh / 2 + 2.5, bw - 5, bh - 5, 5);
  ctx.stroke();

  ctx.fillStyle = '#3b200e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx, by + 0.5);
  ctx.restore();
}

function getOrBakeCampaignStatic(w, h, unlockedStage, dpr = 1) {
  const spriteVer = getSpriteLoadVersion();
  const scaleDpr = Math.min(2, Math.max(1, dpr));
  const key = `${Math.round(w)}x${Math.round(h)}|${unlockedStage}|${spriteVer}|${scaleDpr}|${getLang()}`;
  if (campaignStaticCache.canvas && campaignStaticCache.key === key) {
    return campaignStaticCache.canvas;
  }

  if (!campaignStaticCache.canvas) {
    campaignStaticCache.canvas = document.createElement('canvas');
  }
  const c = campaignStaticCache.canvas;
  c.width = Math.max(1, Math.round(w * scaleDpr));
  c.height = Math.max(1, Math.round(h * scaleDpr));
  const cctx = c.getContext('2d');
  cctx.setTransform(scaleDpr, 0, 0, scaleDpr, 0, 0);
  cctx.clearRect(0, 0, w, h);
  cctx.imageSmoothingEnabled = false;

  const tw = w / GRID_COLS;
  const th = h / GRID_ROWS;

  // Islas reales construidas con los Tilemaps de Tiny Swords
  for (const island of ARCHIPELAGO_ISLANDS) {
    const sheet = getSprite(TERRAIN_SPRITES.tilemaps[island.biome]);
    if (!sheet) continue;

    for (const r of island.baseRects) {
      drawFlatNineSlice(cctx, sheet, r, tw, th);
    }
    if (island.islets) {
      for (const isl of island.islets) {
        drawTile(cctx, sheet, 3, 3, isl.c * tw, isl.r * th, tw, th);
      }
    }
    if (island.bridge) {
      drawWoodenBridge(cctx, island.bridge, tw, th);
    }
    for (const er of island.elevatedRects) {
      drawElevatedNineSlice(cctx, sheet, er, tw, th);
    }
    if (island.ramps) {
      for (const rm of island.ramps) {
        const sc = rm.side === 'left' ? 0 : 3;
        drawTile(cctx, sheet, sc, 4, rm.c * tw, rm.r * th, tw, th);
        drawTile(cctx, sheet, sc, 5, rm.c * tw, (rm.r + 1) * th, tw, th);
      }
    }
  }

  // Ruta curva entre los 10 niveles
  drawCurvedRoute(cctx, w, h, unlockedStage);

  // Rocas, vetas de oro, pilas de madera y carteles de bioma (estáticos)
  for (const island of ARCHIPELAGO_ISLANDS) {
    for (const r of island.rocks) {
      const img = getSprite(TERRAIN_SPRITES.rocks[r.idx % TERRAIN_SPRITES.rocks.length]);
      if (!img) continue;
      const sz = tw * 0.58;
      cctx.drawImage(img, r.c * tw - sz / 2, r.r * th - sz / 2, sz, sz);
    }
    if (island.resources) {
      for (const res of island.resources) {
        const rx = res.c * tw;
        const ry = res.r * th;
        if (res.kind === 'gold') {
          const img = getSprite(TERRAIN_SPRITES.goldStone);
          if (img) cctx.drawImage(img, rx - tw * 0.45, ry - th * 0.45, tw * 0.9, tw * 0.9);
        } else if (res.kind === 'wood') {
          const img = getSprite(TERRAIN_SPRITES.woodPile);
          if (img) cctx.drawImage(img, rx - tw * 0.35, ry - th * 0.35, tw * 0.72, tw * 0.72);
        }
      }
    }
    drawRegionBanner(cctx, island, w, h);
  }

  campaignStaticCache.key = key;
  return c;
}

export function renderCampaignBackdrop(canvas, unlockedStage, timeSec) {
  if (!canvas) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w <= 0 || h <= 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const tw = w / GRID_COLS;
  const th = h / GRID_ROWS;

  // 1. Fondo exacto del mar Tiny Swords (patrón cacheado)
  const waterImg = getSprite(TERRAIN_SPRITES.waterBg);
  if (waterImg) {
    if (!campWaterPattern || campWaterPatternCtx !== ctx) {
      campWaterPattern = ctx.createPattern(waterImg, 'repeat');
      campWaterPatternCtx = ctx;
    }
    ctx.fillStyle = campWaterPattern || '#47aba9';
  } else {
    ctx.fillStyle = '#47aba9';
  }
  ctx.fillRect(0, 0, w, h);

  const foamImg = getSprite(TERRAIN_SPRITES.waterFoam);
  const scroller = canvas.parentElement?.parentElement;
  const visTop = scroller ? scroller.scrollTop - 80 : 0;
  const visBot = scroller ? scroller.scrollTop + scroller.clientHeight + 80 : h;

  // 2. Espuma animada en el mar solo para islas visibles en el viewport
  for (const island of ARCHIPELAGO_ISLANDS) {
    for (const r of island.baseRects) {
      const y0 = r.r * th;
      const y1 = (r.r + r.h) * th;
      if (y1 < visTop || y0 > visBot) continue;
      drawWaterFoamForRect(ctx, foamImg, r, tw, th, timeSec);
    }
    if (island.islets) {
      for (const isl of island.islets) {
        const y0 = isl.r * th;
        if (y0 + th < visTop || y0 > visBot) continue;
        drawWaterFoamForRect(ctx, foamImg, { c: isl.c, r: isl.r, w: 1, h: 1 }, tw, th, timeSec);
      }
    }
  }

  // 3. Rocas marinas animadas y patitos de goma flotando en el mar
  for (let i = 0; i < WATER_PROPS.length; i++) {
    const p = WATER_PROPS[i];
    const px = (p.x / 100) * w;
    const py = (p.y / 100) * h;

    if (p.kind === 'rock') {
      const rImg = getSprite(TERRAIN_SPRITES.waterRocks[p.idx % TERRAIN_SPRITES.waterRocks.length]);
      if (!rImg) continue;
      const frame = Math.floor(timeSec * 8 + i * 2) % 16;
      const sz = tw * 0.95;
      ctx.drawImage(rImg, frame * 64, 0, 64, 64, px - sz / 2, py - sz / 2, sz, sz);
    } else if (p.kind === 'duck') {
      const dImg = getSprite(TERRAIN_SPRITES.rubberDuck);
      if (!dImg) continue;
      const frame = Math.floor(timeSec * 4 + i) % 3;
      const bobY = Math.sin(timeSec * 2.6 + i) * 2;
      const sz = 22;
      ctx.save();
      ctx.translate(px, py + bobY);
      if (p.flip) ctx.scale(-1, 1);
      ctx.drawImage(dImg, frame * 32, 0, 32, 32, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
  }

  // 4. Blit único de las 5 islas, puentes, ruta y carteles pre-renderizados a resolución DPR
  const staticLayer = getOrBakeCampaignStatic(w, h, unlockedStage, dpr);
  ctx.drawImage(staticLayer, 0, 0, w, h);

  // 5. Elementos animados sobre las islas (arbustos, árboles, ovejas, peones, guardias)
  for (let idx = 0; idx < ARCHIPELAGO_ISLANDS.length; idx++) {
    const island = ARCHIPELAGO_ISLANDS[idx];

    for (let i = 0; i < island.bushes.length; i++) {
      const b = island.bushes[i];
      const img = getSprite(TERRAIN_SPRITES[b.type]);
      if (!img) continue;
      const frame = Math.floor(timeSec * 6 + i * 2 + idx) % 8;
      const sz = tw * 0.95;
      ctx.drawImage(img, frame * 128, 0, 128, 128, b.c * tw - sz / 2, b.r * th - sz / 2, sz, sz);
    }

    for (let i = 0; i < island.trees.length; i++) {
      const tr = island.trees[i];
      const img = getSprite(TERRAIN_SPRITES.trees[tr.idx % TERRAIN_SPRITES.trees.length]);
      if (!img) continue;
      const frame = Math.floor(timeSec * 5 + i * 2.3 + idx) % 8;
      const drawW = tw * 1.45;
      const drawH = drawW * (256 / 192);
      ctx.drawImage(
        img,
        frame * 192,
        0,
        192,
        256,
        tr.c * tw - drawW / 2,
        tr.r * th - drawH * 0.78,
        drawW,
        drawH
      );
    }

    if (island.resources) {
      for (let i = 0; i < island.resources.length; i++) {
        const res = island.resources[i];
        if (res.kind !== 'sheep') continue;
        const img = getSprite(TERRAIN_SPRITES.sheepIdle);
        if (!img) continue;
        const frame = Math.floor(timeSec * 5 + i * 2) % 6;
        const sz = tw * 0.92;
        ctx.save();
        ctx.translate(res.c * tw, res.r * th);
        if (res.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, frame * 128, 0, 128, 128, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
    }

    if (island.workers) {
      for (let i = 0; i < island.workers.length; i++) {
        const wk = island.workers[i];
        const img = getSprite(PAWN_WORK_SPRITES[wk.action]);
        if (!img) continue;
        const frames = wk.action === 'hammer' ? 3 : 6;
        const frame = Math.floor(timeSec * 7 + i * 1.7 + idx) % frames;
        const sz = 44;
        ctx.save();
        ctx.translate(wk.c * tw, wk.r * th);
        if (wk.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, frame * 192, 0, 192, 192, -sz / 2, -sz * 0.62, sz, sz);
        ctx.restore();
      }
    }

    for (let i = 0; i < island.guards.length; i++) {
      const g = island.guards[i];
      const spec = getUnitSheetSpec(g.type, g.team);
      if (!spec) continue;
      const img = getSprite(spec.idle.src);
      if (!img) continue;
      const frame = Math.floor(timeSec * 7 + i * 2.1 + idx) % spec.idle.frames;
      const sz = spec.drawSize * 0.56;
      ctx.save();
      ctx.translate(g.c * tw, g.r * th);
      if (g.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, frame * spec.frameSize, 0, spec.frameSize, spec.frameSize, -sz / 2, -sz * 0.65, sz, sz);
      ctx.restore();
    }
  }

  // 7. Nubes auténticas de Tiny Swords cruzando suavemente el cielo
  ctx.save();
  for (const c of CLOUDS) {
    const img = getSprite(TERRAIN_SPRITES.clouds[c.idx % TERRAIN_SPRITES.clouds.length]);
    if (!img) continue;
    const cw = 576 * c.scale;
    const ch = 256 * c.scale;
    const cx = (((c.x / 100) * w + timeSec * c.speed) % (w + cw * 1.6)) - cw;
    const cy = (c.y / 100) * h - ch / 2;
    ctx.globalAlpha = c.alpha;
    ctx.drawImage(img, cx, cy, cw, ch);
  }
  ctx.restore();

  // 8. Animación de subida de nivel (Level-Up FX) sobre edificios recién mejorados
  const healImg = getSprite(FX_SPRITES.healEffect);
  const hammerImg = getSprite(PAWN_WORK_SPRITES.hammer);
  for (let i = activeLevelUpFx.length - 1; i >= 0; i--) {
    const fx = activeLevelUpFx[i];
    const age = Math.max(0, timeSec - fx.startTime);
    if (age >= fx.duration) {
      activeLevelUpFx.splice(i, 1);
      continue;
    }
    const p = Math.max(0, age / fx.duration);
    const cx = (fx.xPct / 100) * w;
    const cy = (fx.yPct / 100) * h;

    ctx.save();
    // Onda expansiva dorada
    ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - p).toFixed(2)})`;
    ctx.lineWidth = 4 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 14 + p * 46, 0, Math.PI * 2);
    ctx.stroke();

    // Efecto de destello ascendente Tiny Swords (11 frames de 192)
    if (healImg && p < 0.78) {
      const f = Math.min(10, Math.floor((p / 0.78) * 11));
      ctx.drawImage(healImg, f * 192, 0, 192, 192, cx - 44, cy - 56, 88, 88);
    }

    // Peón martillando junto al edificio durante la mejora
    if (hammerImg && p < 0.85) {
      const hf = Math.floor(age * 11) % 3;
      ctx.drawImage(hammerImg, hf * 192, 0, 192, 192, cx + 8, cy - 22, 46, 46);
    }

    // Partículas doradas y celestes
    for (const pt of fx.particles) {
      const px = cx + pt.vx * age;
      const py = cy + pt.vy * age + 40 * age * age;
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(px, py, pt.size * (1 - p * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }

    // Texto flotante de subida de nivel
    const lvlText = `⬆️ ${t('canvas_level_up', { n: fx.newLevel })}`;
    ctx.globalAlpha = Math.min(1, (1 - p) * 2.2);
    ctx.font = '800 14px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#261409';
    ctx.strokeText(lvlText, cx, cy - 26 - p * 34);
    ctx.fillStyle = '#fde047';
    ctx.fillText(lvlText, cx, cy - 26 - p * 34);
    ctx.restore();
  }
}
