import { CAMPAIGN_BUILDINGS, getStagesByAct, isStageUnlocked } from '../core/defense.js';
import { getLang, tRegion, t } from '../systems/i18n.js';
import { recordStatIncrement } from '../core/achievements.js';
import {
  TERRAIN_SPRITES,
  PAWN_WORK_SPRITES,
  FX_SPRITES,
  getSprite,
  getSpriteLoadVersion,
  getUnitSheetSpec,
  drawSpriteFrame
} from '../render/sprites.js';
import { GRID_COLS, GRID_ROWS, CLOUDS, ACT_LAYOUTS } from './campaignMapData.js';
import {
  getCloudShadowSprite,
  drawTile,
  computeCoastTiles,
  drawOrganicLandMask,
  drawElevatedMask,
  drawCoastWaterFoam,
  updatePatrolList
} from '../render/tilemapRenderer.js';

const campaignStaticCache = { canvas: null, key: '' };
let campWaterPattern = null;
let campWaterPatternCtx = null;
let lastBackdropTimeSec = null;

// Active level-up animations on the campaign map
const activeLevelUpFx = [];

// Interactive Kingdom Rush-style easter eggs (exploding sheep + ducks)
const activeExplosions = [];
const tempBubbles = [];
let tempBubbleSeq = 1;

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
    xPct, yPct, newLevel,
    startTime: performance.now() / 1000,
    duration: 1.5,
    particles
  });
}

// Initialize live patrol states for each Act
for (const act of Object.values(ACT_LAYOUTS)) {
  act._patrolStates = (act.patrols || []).map((p) => ({
    ...p,
    segIdx: 0,
    segT: 0,
    pauseTimer: Math.random() * 1.2,
    moving: false,
    x: p.waypoints[0].c,
    y: p.waypoints[0].r,
    flipX: false
  }));
}

function isActLand(layout, c, r) {
  if (r < 0) return false;
  if (r >= GRID_ROWS) {
    if (!layout.bleedBottom) return false;
    return layout.mask[GRID_ROWS - 1][Math.max(0, Math.min(GRID_COLS - 1, c))] === '1';
  }
  if (c < 0) return Boolean(layout.bleedLeft) && layout.mask[r][0] === '1';
  if (c >= GRID_COLS) return Boolean(layout.bleedRight) && layout.mask[r][GRID_COLS - 1] === '1';
  return layout.mask[r][c] === '1';
}

const ACT_COAST_TILES = {};
for (const [actKey, layout] of Object.entries(ACT_LAYOUTS)) {
  ACT_COAST_TILES[actKey] = computeCoastTiles(layout.mask, GRID_COLS, GRID_ROWS, (c, r) => isActLand(layout, c, r));
}

// Tiny Swords pixel-art suspension bridge (subtle catenary, weathered planks, braided ropes)
function drawSuspensionBridge(ctx, br, tw, th) {
  ctx.save();
  const isH = br.orientation === 'h';
  const x1 = isH ? br.c1 * tw : (br.c * tw - ((br.thickness || 0.72) * tw) / 2);
  const y1 = isH ? (br.r * th - ((br.thickness || 0.72) * th) / 2) : br.r1 * th;
  const bw = isH ? Math.max(14, (br.c2 - br.c1) * tw) : (br.thickness || 0.72) * tw;
  const bh = isH ? (br.thickness || 0.72) * th : Math.max(14, (br.r2 - br.r1) * th);
  const x2 = x1 + bw;
  const y2 = y1 + bh;
  const plankTones = ['#c78d52', '#b3783f', '#a16834'];

  if (isH) {
    const steps = Math.max(5, Math.floor((bw - 8) / 7));
    const stepW = (bw - 8) / steps;
    const sagAt = (t) => Math.round(Math.sin(t * Math.PI) * 3.2);

    ctx.fillStyle = 'rgba(10, 40, 48, 0.38)';
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const px = Math.round(x1 + 4 + i * stepW);
      const sag = sagAt(t);
      ctx.fillRect(px, Math.round(y2 + sag + 1), Math.max(3, Math.round(stepW - 1)), 5);
    }

    ctx.fillStyle = '#5c3c20';
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const px = Math.round(x1 + 4 + i * stepW);
      const sag = sagAt(t);
      ctx.fillRect(px, Math.round(y1 + 6 + sag), Math.ceil(stepW) + 1, 2);
      ctx.fillRect(px, Math.round(y2 - 8 + sag), Math.ceil(stepW) + 1, 2);
    }

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const px = Math.round(x1 + 4 + i * stepW);
      const pw = Math.max(3, Math.round(stepW - 2));
      const sag = sagAt(t);
      const py = Math.round(y1 + 4 + sag);
      const ph = Math.round(bh - 8);

      ctx.fillStyle = '#24150c';
      ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
      ctx.fillStyle = plankTones[i % plankTones.length];
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#e3b074';
      ctx.fillRect(px, py, pw, 2);
      ctx.fillStyle = '#6e4320';
      ctx.fillRect(px, py + ph - 2, pw, 2);
      ctx.fillStyle = '#3b2414';
      ctx.fillRect(px + 1, py + 2, 1, 1);
      ctx.fillRect(px + 1, py + ph - 3, 1, 1);
    }

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = Math.round(x1 + 3 + i * stepW);
      const sag = sagAt(t);
      const topY = Math.round(y1 - 1 + sag);
      const botY = Math.round(y2 - 3 + sag);

      if (i > 0 && i < steps && i % 2 === 0) {
        ctx.fillStyle = '#24150c';
        ctx.fillRect(px, topY + 2, 2, 5);
        ctx.fillStyle = '#d9b578';
        ctx.fillRect(px, topY + 2, 1, 4);
      }
      if (i < steps) {
        const segW = Math.ceil(stepW) + 1;
        ctx.fillStyle = '#24150c';
        ctx.fillRect(px, topY - 1, segW, 4);
        ctx.fillRect(px, botY - 1, segW, 4);
        ctx.fillStyle = (i % 2 === 0) ? '#e5c687' : '#c69e5c';
        ctx.fillRect(px, topY, segW, 2);
        ctx.fillRect(px, botY, segW, 2);
      }
    }

    for (const postX of [Math.round(x1 - 1), Math.round(x2 - 6)]) {
      for (const postY of [Math.round(y1 - 4), Math.round(y2 - 4)]) {
        ctx.fillStyle = '#24150c';
        ctx.fillRect(postX - 1, postY - 1, 8, 9);
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(postX, postY, 6, 7);
        ctx.fillStyle = '#c99052';
        ctx.fillRect(postX, postY, 6, 2);
        ctx.fillStyle = '#ead098';
        ctx.fillRect(postX, postY + 3, 6, 2);
      }
    }
  } else {
    const steps = Math.max(5, Math.floor((bh - 8) / 7));
    const stepH = (bh - 8) / steps;

    ctx.fillStyle = 'rgba(10, 40, 48, 0.36)';
    ctx.fillRect(Math.round(x1 + 5), Math.round(y1 + 3), Math.round(bw - 2), Math.round(bh - 6));

    ctx.fillStyle = '#5c3c20';
    ctx.fillRect(Math.round(x1 + 6), Math.round(y1 + 2), 2, Math.round(bh - 4));
    ctx.fillRect(Math.round(x2 - 8), Math.round(y1 + 2), 2, Math.round(bh - 4));

    for (let i = 0; i < steps; i++) {
      const py = Math.round(y1 + 4 + i * stepH);
      const ph = Math.max(3, Math.round(stepH - 2));
      const pinch = Math.round(Math.sin(((i + 0.5) / steps) * Math.PI) * 1.5);
      const px = Math.round(x1 + 4 + pinch);
      const pw = Math.round(bw - 8 - pinch * 2);

      ctx.fillStyle = '#24150c';
      ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
      ctx.fillStyle = plankTones[i % plankTones.length];
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#e3b074';
      ctx.fillRect(px, py, pw, 2);
      ctx.fillStyle = '#6e4320';
      ctx.fillRect(px, py + ph - 1, pw, 1);
      ctx.fillStyle = '#3b2414';
      ctx.fillRect(px + 2, py + 1, 1, 1);
      ctx.fillRect(px + pw - 3, py + 1, 1, 1);
    }

    for (let i = 0; i < steps; i++) {
      const py = Math.round(y1 + 3 + i * stepH);
      const segH = Math.ceil(stepH) + 1;
      const pinch = Math.round(Math.sin(((i + 0.5) / steps) * Math.PI) * 1.5);
      const lx = Math.round(x1 + pinch);
      const rx = Math.round(x2 - 4 - pinch);

      ctx.fillStyle = '#24150c';
      ctx.fillRect(lx - 1, py, 4, segH);
      ctx.fillRect(rx - 1, py, 4, segH);
      ctx.fillStyle = (i % 2 === 0) ? '#e5c687' : '#c69e5c';
      ctx.fillRect(lx, py, 2, segH);
      ctx.fillRect(rx, py, 2, segH);
    }

    for (const postY of [Math.round(y1 - 1), Math.round((y1 + y2) / 2 - 3), Math.round(y2 - 6)]) {
      const isMid = postY === Math.round((y1 + y2) / 2 - 3);
      const sz = isMid ? 5 : 6;
      const lx = Math.round(x1 - (isMid ? 1 : 3));
      const rx = Math.round(x2 - (isMid ? 4 : 3));
      for (const postX of [lx, rx]) {
        ctx.fillStyle = '#24150c';
        ctx.fillRect(postX - 1, postY - 1, sz + 2, sz + 3);
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(postX, postY, sz, sz + 1);
        ctx.fillStyle = '#c99052';
        ctx.fillRect(postX, postY, sz, 2);
        ctx.fillStyle = '#ead098';
        ctx.fillRect(postX, postY + 3, sz, 2);
      }
    }
  }
  ctx.restore();
}

function drawSmoothPath(ctx, pts) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 2) {
    ctx.lineTo(pts[1][0], pts[1][1]);
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = (pts[i][0] + pts[i + 1][0]) / 2;
      const yc = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
  }
}

function drawRegionBanner(ctx, actId, biome, w) {
  const actShort = t(`act_short_${actId}`);
  const regionName = tRegion(biome);
  const label = `${actShort} · ${regionName}`.toUpperCase();

  ctx.save();
  ctx.font = '800 10px Cinzel, Georgia, serif';
  const textW = ctx.measureText(label).width;
  const ribbonImg = getSprite(TERRAIN_SPRITES.ribbonYellow);
  const by = 24;

  if (ribbonImg) {
    const bh = 32;
    const capW = Math.round(97 * (bh / 98));
    const midW = Math.max(40, Math.ceil(textW + 18));
    const totalW = capW * 2 + midW;
    const cx = Math.round(w / 2);
    const x0 = Math.round(cx - totalW / 2);
    const y0 = Math.round(by - bh / 2);

    ctx.imageSmoothingEnabled = false;
    ctx.shadowColor = 'rgba(18, 12, 6, 0.42)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.drawImage(ribbonImg, 0, 0, 97, 98, x0, y0, capW, bh);
    ctx.drawImage(ribbonImg, 97, 0, 64, 98, x0 + capW, y0, midW, bh);
    ctx.drawImage(ribbonImg, 161, 0, 97, 98, x0 + capW + midW, y0, capW, bh);

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#2b170b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, by - 1.5);
  }
  ctx.restore();
}

function drawBranchingRoutes(ctx, w, h, actId, prog, layout) {
  const stages = getStagesByAct(actId);
  const wpMap = layout.edgeWaypoints || {};
  for (const st of stages) {
    if (!st.edges || st.edges.length === 0) continue;
    for (const targetId of st.edges) {
      const target = stages.find((s) => s.id === targetId);
      if (!target) continue;
      const pts = [[(st.x / 100) * w, (st.y / 100) * h]];
      const customWps = wpMap[`${st.id}-${target.id}`];
      if (customWps && customWps.length) {
        for (const wp of customWps) {
          pts.push([(wp[0] / 100) * w, (wp[1] / 100) * h]);
        }
      } else {
        const x1 = (st.x / 100) * w, y1 = (st.y / 100) * h;
        const x2 = (target.x / 100) * w, y2 = (target.y / 100) * h;
        pts.push([(x1 + x2) / 2 + (target.isSideStage ? 16 : -14), (y1 + y2) / 2]);
      }
      pts.push([(target.x / 100) * w, (target.y / 100) * h]);

      const unlocked = isStageUnlocked(target, prog);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.setLineDash(target.isSideStage ? [5, 7] : [7, 6]);

      ctx.strokeStyle = 'rgba(28, 16, 8, 0.58)';
      ctx.lineWidth = target.isSideStage ? 4.5 : 6;
      drawSmoothPath(ctx, pts);
      ctx.stroke();

      ctx.strokeStyle = target.isSideStage
        ? (unlocked ? '#bae6fd' : 'rgba(186, 230, 253, 0.45)')
        : (unlocked ? '#fde047' : 'rgba(229, 210, 164, 0.55)');
      ctx.lineWidth = target.isSideStage ? 2.5 : 3.5;
      drawSmoothPath(ctx, pts);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawSpecialBuildingCourtyards(ctx, w, h, actId, layout, tw, th) {
  const actBuildings = CAMPAIGN_BUILDINGS.filter((b) => b.act === actId);
  const isStone = layout.biome === 'ruinas';
  const padInner = isStone ? 'rgba(136, 130, 118, 0.56)' : 'rgba(209, 174, 114, 0.52)';
  const padMid = isStone ? 'rgba(104, 98, 90, 0.32)' : 'rgba(180, 144, 88, 0.28)';
  const stoneColor = isStone ? 'rgba(175, 170, 160, 0.65)' : 'rgba(226, 200, 148, 0.62)';
  const stoneEdge = 'rgba(42, 28, 16, 0.28)';
  const pebbles = [
    [-0.58, 0.15, 5, 3], [0.52, 0.18, 5, 3], [-0.28, 0.58, 6, 3],
    [0.24, 0.54, 5, 3], [0.0, 0.72, 4, 2]
  ];

  for (const bld of actBuildings) {
    const bx = (bld.x / 100) * w;
    const by = (bld.y / 100) * h + th * 0.24;
    const bwFactor = bld.id === 'bastion' ? 1.44 : 1.22;
    const rx = tw * (bwFactor * 0.56);
    const ry = th * 0.34;
    const grad = ctx.createRadialGradient(bx, by, rx * 0.15, bx, by, rx);
    grad.addColorStop(0, padInner);
    grad.addColorStop(0.68, padMid);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.save();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [ox, oy, pw, ph] of pebbles) {
      const px = Math.round(bx + ox * rx);
      const py = Math.round(by + oy * ry);
      ctx.fillStyle = stoneEdge;
      ctx.fillRect(px - 1, py, pw + 1, ph + 1);
      ctx.fillStyle = stoneColor;
      ctx.fillRect(px, py, pw, ph);
    }
    ctx.restore();
  }
}

function getOrBakeActStatic(w, h, actId, prog, dpr) {
  const spriteVer = getSpriteLoadVersion();
  const scaleDpr = Math.min(2, Math.max(1, dpr));
  const starsSig = Object.keys(prog?.stars || {}).sort().join(',');
  const key = `${Math.round(w)}x${Math.round(h)}|${actId}|${starsSig}|${spriteVer}|${scaleDpr}|${getLang()}`;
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

  const layout = ACT_LAYOUTS[actId] || ACT_LAYOUTS[1];
  const tw = w / GRID_COLS;
  const th = h / GRID_ROWS;
  const sheet = getSprite(TERRAIN_SPRITES.tilemaps[layout.biome]);
  const isL = (col, row) => isActLand(layout, col, row);

  if (sheet) {
    drawOrganicLandMask(cctx, sheet, layout.mask, GRID_COLS, GRID_ROWS, isL, tw, th);

    const cliffScale = layout.cliffHeightScale || 1;
    const drawRamp = (rm) => {
      const sc = rm.side === 'left' ? 0 : 3;
      const tuckX = rm.side === 'left' ? tw * 0.14 : -tw * 0.14;
      drawTile(cctx, sheet, sc, 4, rm.c * tw + tuckX, rm.r * th, tw, th);
      drawTile(cctx, sheet, sc, 5, rm.c * tw + tuckX, (rm.r + 1) * th, tw, th * cliffScale);
    };
    for (const rm of (layout.ramps || [])) {
      if (rm.behind) drawRamp(rm);
    }
    for (const em of (layout.elevatedMasks || [])) {
      drawElevatedMask(cctx, sheet, em, tw, th, { cols: GRID_COLS, rows: GRID_ROWS, cliffScale, bleedHorizontal: false });
    }
    for (const rm of (layout.ramps || [])) {
      if (!rm.behind) drawRamp(rm);
    }
  }

  for (const br of (layout.bridges || [])) {
    drawSuspensionBridge(cctx, br, tw, th);
  }

  if (layout.shadowCorridors && layout.shadowCorridors.length) {
    cctx.save();
    for (const sc of layout.shadowCorridors) {
      const cx = sc.c * tw;
      const cy = sc.r * th;
      const rx = sc.rx * tw;
      const ry = sc.ry * th;
      const grad = cctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.15, cx, cy, Math.max(rx, ry));
      grad.addColorStop(0, 'rgba(11, 26, 28, 0.44)');
      grad.addColorStop(0.65, 'rgba(14, 34, 34, 0.26)');
      grad.addColorStop(1, 'rgba(14, 34, 34, 0)');
      cctx.fillStyle = grad;
      cctx.beginPath();
      cctx.ellipse(cx, cy, rx, ry, -0.45, 0, Math.PI * 2);
      cctx.fill();
    }
    cctx.restore();
  }

  drawBranchingRoutes(cctx, w, h, actId, prog, layout);
  drawSpecialBuildingCourtyards(cctx, w, h, actId, layout, tw, th);

  for (const r of (layout.rocks || [])) {
    const img = getSprite(TERRAIN_SPRITES.rocks[r.idx % TERRAIN_SPRITES.rocks.length]);
    if (!img) continue;
    const sz = tw * 0.6;
    cctx.drawImage(img, r.c * tw - sz / 2, r.r * th - sz / 2, sz, sz);
  }
  for (const res of (layout.resources || [])) {
    if (res.kind === 'gold') {
      const list = TERRAIN_SPRITES.goldStones;
      const img = getSprite(list[(res.idx || 0) % list.length]);
      if (img) cctx.drawImage(img, res.c * tw - tw * 0.48, res.r * th - th * 0.48, tw * 0.96, tw * 0.96);
    } else if (res.kind === 'wood') {
      const img = getSprite(TERRAIN_SPRITES.woodPile);
      if (img) cctx.drawImage(img, res.c * tw - tw * 0.34, res.r * th - th * 0.34, tw * 0.68, tw * 0.68);
    } else if (res.kind === 'meat') {
      const img = getSprite(TERRAIN_SPRITES.meatResource);
      if (img) cctx.drawImage(img, res.c * tw - tw * 0.34, res.r * th - th * 0.34, tw * 0.68, tw * 0.68);
    } else if (res.kind === 'stump') {
      const list = TERRAIN_SPRITES.stumps;
      const img = getSprite(list[(res.idx || 0) % list.length]);
      if (img) {
        const sw = tw * 0.80;
        const sh = sw * (256 / 192);
        cctx.drawImage(img, res.c * tw - sw / 2, res.r * th - sh * 0.72, sw, sh);
      }
    }
  }

  campaignStaticCache.key = key;
  return c;
}

function updatePatrols(layout, dt) {
  updatePatrolList(layout._patrolStates, dt);
}

function spawnTempBubble(x, y, text, durSec = 1.6) {
  tempBubbles.push({
    id: `egg_${tempBubbleSeq++}`,
    x, y, text,
    endSec: performance.now() / 1000 + durSec
  });
}

// Interactive easter eggs when clicking sheep or ducks on the campaign map
export function handleCampaignMapClick(boardEl, actId, clientX, clientY) {
  if (!boardEl) return false;
  const rect = boardEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  const mx = clientX - rect.left;
  const my = clientY - rect.top;
  const tw = rect.width / GRID_COLS;
  const th = rect.height / GRID_ROWS;
  const nowSec = performance.now() / 1000;
  const layout = ACT_LAYOUTS[actId] || ACT_LAYOUTS[1];

  for (const res of (layout.resources || [])) {
    if (res.kind !== 'sheep') continue;
    if (res._respawnAt && nowSec < res._respawnAt) continue;
    const sx = res.c * tw;
    const sy = res.r * th;
    if (Math.hypot(mx - sx, my - sy) <= tw * 0.62) {
      res._clicks = (res._clicks || 0) + 1;
      res._hopUntil = nowSec + 0.25;
      if (res._clicks >= 5) {
        res._clicks = 0;
        res._respawnAt = nowSec + 8.0;
        const particles = [];
        for (let i = 0; i < 14; i++) {
          const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.3;
          const spd = 24 + Math.random() * 48;
          particles.push({ vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 22, r: 2.5 + Math.random() * 2.5 });
        }
        activeExplosions.push({ x: sx, y: sy, startSec: nowSec, dur: 0.65, particles });
        spawnTempBubble(sx, sy - tw * 0.45, t('map_egg_sheep_boom'), 1.8);
        recordStatIncrement('sheepExplosions', 1);
      } else {
        spawnTempBubble(sx, sy - tw * 0.35, t(`map_egg_sheep_${res._clicks}`), 1.2);
      }
      return true;
    }
  }

  for (const wp of (layout.waterProps || [])) {
    if (wp.kind !== 'duck') continue;
    const dx = wp.c * tw;
    const dy = wp.r * th;
    if (Math.hypot(mx - dx, my - dy) <= tw * 0.62) {
      wp._clicks = (wp._clicks || 0) + 1;
      wp._hopUntil = nowSec + 0.3;
      const msg = wp._clicks % 5 === 0 ? t('map_egg_duck_boss') : t('map_egg_duck_quack');
      spawnTempBubble(dx, dy - tw * 0.35, msg, 1.5);
      return true;
    }
  }
  return false;
}

export function renderCampaignBackdrop(canvas, prog, timeSec = 0, actId = 1, fgCanvas = null, speechLayer = null) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dt = lastBackdropTimeSec === null ? 0.016 : Math.min(0.05, Math.max(0, timeSec - lastBackdropTimeSec));
  lastBackdropTimeSec = timeSec;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 400;
  const h = canvas.clientHeight || 520;
  if (w <= 0 || h <= 0) return;

  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  let fgCtx = null;
  if (fgCanvas) {
    if (fgCanvas.width !== targetW || fgCanvas.height !== targetH) {
      fgCanvas.width = targetW;
      fgCanvas.height = targetH;
    }
    fgCtx = fgCanvas.getContext('2d');
    if (fgCtx) {
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fgCtx.clearRect(0, 0, w, h);
      fgCtx.imageSmoothingEnabled = false;
    }
  }
  const topCtx = fgCtx || ctx;

  const layout = ACT_LAYOUTS[actId] || ACT_LAYOUTS[1];
  updatePatrols(layout, dt);

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  const tw = w / GRID_COLS;
  const th = h / GRID_ROWS;

  // 1. Tiny Swords ocean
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

  // 2. Animated 3:1 foam along precomputed Act coastlines
  drawCoastWaterFoam(ctx, getSprite(TERRAIN_SPRITES.waterFoam), ACT_COAST_TILES[actId], tw, th, timeSec);

  // 3. Baked static terrain (islands, plateaus, ramps, bridges, shadows, routes, courtyards, rocks)
  const staticCanvas = getOrBakeActStatic(w, h, actId, prog, dpr);
  ctx.drawImage(staticCanvas, 0, 0, w, h);

  // 4. Water rocks and rubber ducks
  for (const wp of (layout.waterProps || [])) {
    const x = wp.c * tw;
    const y = wp.r * th;
    if (wp.kind === 'rock') {
      const img = getSprite(TERRAIN_SPRITES.waterRocks[wp.idx % TERRAIN_SPRITES.waterRocks.length]);
      if (!img) continue;
      const frame = Math.floor(timeSec * 8 + wp.r + wp.c) % 16;
      const sz = tw * 0.85 * (wp.scale || 1);
      ctx.drawImage(img, frame * 64, 0, 64, 64, x - sz / 2, y - sz / 2, sz, sz);
    } else if (wp.kind === 'duck') {
      const img = getSprite(TERRAIN_SPRITES.rubberDuck);
      if (!img) continue;
      const frame = Math.floor(timeSec * 4.5 + wp.c) % 3;
      const hop = (wp._hopUntil && timeSec < wp._hopUntil) ? -Math.sin(((wp._hopUntil - timeSec) / 0.3) * Math.PI) * 8 : 0;
      const bob = Math.sin(timeSec * 2.5 + wp.c) * 2 + hop;
      const sz = tw * 0.55;
      ctx.save();
      ctx.translate(x, y + bob);
      if (wp.flip) ctx.scale(-1, 1);
      ctx.drawImage(img, frame * 32, 0, 32, 32, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
  }

  // 5. Y-sorted entities (built structures, decorative buildings, trees, bushes, sheep, pawns, guards, patrols)
  const drawables = [];

  // 5a. Built special structures of the Act (with real shadow and golden shimmer)
  for (const bld of CAMPAIGN_BUILDINGS) {
    if (bld.act !== actId) continue;
    const lvl = Math.min(3, Math.max(0, Number(prog?.buildings?.[bld.id] || 0)));
    if (lvl <= 0) continue;
    const spriteSrc = bld.sprites[Math.min(lvl - 1, bld.sprites.length - 1)];
    const img = getSprite(spriteSrc);
    if (!img || !img.naturalWidth) continue;
    const defaultBw = (bld.id === 'bastion' && lvl >= 3) ? 1.46 : (bld.id === 'monasterio' ? 1.28 : 1.22);
    const bw = defaultBw * tw;
    const bh = bw * (img.naturalHeight / img.naturalWidth);
    const bx = (bld.x / 100) * w;
    const by = (bld.y / 100) * h;
    drawables.push({
      y: by + bh * 0.32,
      draw: () => {
        ctx.fillStyle = 'rgba(18, 30, 22, 0.28)';
        ctx.beginPath();
        ctx.ellipse(bx, by + bh * 0.34, bw * 0.44, bh * 0.13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(img, bx - bw / 2, by - bh / 2, bw, bh);
        const pulse = 0.45 + 0.55 * Math.sin(timeSec * 3.2 + bx);
        const sx = bx + bw * 0.28;
        const sy = by - bh * 0.30;
        ctx.save();
        ctx.globalAlpha = 0.45 + pulse * 0.55;
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(sx - 1), Math.round(sy - 4), 2, 8);
        ctx.fillRect(Math.round(sx - 4), Math.round(sy - 1), 8, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(sx - 1), Math.round(sy - 1), 2, 2);
        ctx.restore();
      }
    });
  }

  for (const b of (layout.buildings || [])) {
    const img = getSprite(b.sprite);
    if (!img || !img.naturalWidth) continue;
    const bw = (b.bw || 1.15) * tw;
    const bh = bw * (img.naturalHeight / img.naturalWidth);
    const bx = b.c * tw;
    const by = b.r * th;
    drawables.push({
      y: by + bh * 0.32,
      draw: () => {
        ctx.fillStyle = 'rgba(18, 30, 22, 0.24)';
        ctx.beginPath();
        ctx.ellipse(bx, by + bh * 0.34, bw * 0.42, bh * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(bx, by);
        if (b.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, -bw / 2, -bh / 2, bw, bh);
        ctx.restore();
      }
    });
  }

  for (const tr of (layout.trees || [])) {
    const img = getSprite(TERRAIN_SPRITES.trees[tr.idx % TERRAIN_SPRITES.trees.length]);
    if (!img || !img.naturalHeight) continue;
    const sw = tw * 1.25 * (tr.scale || 1);
    const sh = sw * (img.naturalHeight / 192);
    if (tr.fg && fgCtx) {
      const frame = Math.floor(timeSec * 6.5 + tr.c + tr.r) % 8;
      fgCtx.drawImage(img, frame * 192, 0, 192, img.naturalHeight, tr.c * tw - sw / 2, tr.r * th - sh * 0.78, sw, sh);
      continue;
    }
    drawables.push({
      y: tr.r * th,
      draw: () => {
        const frame = Math.floor(timeSec * 6.5 + tr.c + tr.r) % 8;
        ctx.drawImage(img, frame * 192, 0, 192, img.naturalHeight, tr.c * tw - sw / 2, tr.r * th - sh * 0.78, sw, sh);
      }
    });
  }

  for (const bu of (layout.bushes || [])) {
    const img = getSprite(TERRAIN_SPRITES[bu.type]);
    if (!img) continue;
    const sz = tw * 0.78 * (bu.scale || 1);
    drawables.push({
      y: bu.r * th,
      draw: () => {
        const frame = Math.floor(timeSec * 6 + bu.c) % 8;
        ctx.drawImage(img, frame * 128, 0, 128, 128, bu.c * tw - sz / 2, bu.r * th - sz * 0.6, sz, sz);
      }
    });
  }

  for (const res of (layout.resources || [])) {
    if (res.kind !== 'sheep') continue;
    if (res._respawnAt && timeSec < res._respawnAt) continue;
    const img = getSprite(res.grass ? TERRAIN_SPRITES.sheepGrass : TERRAIN_SPRITES.sheepIdle);
    if (!img) continue;
    const frames = res.grass ? 12 : 6;
    const sz = tw * 0.85;
    const hop = (res._hopUntil && timeSec < res._hopUntil) ? -Math.sin(((res._hopUntil - timeSec) / 0.25) * Math.PI) * 7 : 0;
    drawables.push({
      y: res.r * th,
      draw: () => {
        const frame = Math.floor(timeSec * 6 + res.c * 2) % frames;
        ctx.save();
        ctx.translate(res.c * tw, res.r * th + hop);
        if (res.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, frame * 128, 0, 128, 128, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
    });
  }

  for (const wk of (layout.workers || [])) {
    const img = getSprite(PAWN_WORK_SPRITES[wk.action]);
    if (!img) continue;
    const frames = wk.action === 'hammer' ? 3 : (wk.action === 'meatIdle' ? 8 : 6);
    const sz = tw * 1.18;
    drawables.push({
      y: wk.r * th,
      draw: () => {
        const frame = Math.floor(timeSec * 8 + wk.c) % frames;
        ctx.save();
        ctx.translate(wk.c * tw, wk.r * th);
        if (wk.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, frame * 192, 0, 192, 192, -sz / 2, -sz * 0.65, sz, sz);
        ctx.restore();
      }
    });
  }

  for (const gd of (layout.guards || [])) {
    const spec = getUnitSheetSpec(gd.type, gd.team);
    if (!spec) continue;
    const img = getSprite(spec.idle.src);
    if (!img) continue;
    const sz = tw * (spec.frameSize === 320 ? 1.85 : 1.22);
    drawables.push({
      y: gd.r * th,
      draw: () => {
        const frame = Math.floor(timeSec * 8 + gd.c) % spec.idle.frames;
        ctx.save();
        ctx.translate(gd.c * tw, gd.r * th);
        if (gd.flip) ctx.scale(-1, 1);
        ctx.drawImage(img, frame * spec.frameSize, 0, spec.frameSize, spec.frameSize, -sz / 2, -sz * 0.65, sz, sz);
        ctx.restore();
      }
    });
  }

  for (const p of (layout._patrolStates || [])) {
    const x = p.x * tw, y = p.y * th;
    const drawPatrol = (targetCtx) => {
      targetCtx.fillStyle = 'rgba(15, 25, 20, 0.26)';
      targetCtx.beginPath();
      targetCtx.ellipse(x, y + 1, tw * 0.22, th * 0.07, 0, 0, Math.PI * 2);
      targetCtx.fill();
      if (p.kind === 'pawnMeat') {
        const src = p.moving ? PAWN_WORK_SPRITES.meatRun : PAWN_WORK_SPRITES.meatIdle;
        const img = getSprite(src);
        if (!img) return;
        const frames = p.moving ? 6 : 8;
        const f = Math.floor(timeSec * 8) % frames;
        drawSpriteFrame(targetCtx, img, f, 192, x, y - tw * 0.22, tw * 1.18, tw * 1.18, p.flipX);
      } else {
        const spec = getUnitSheetSpec(p.type, p.team);
        if (!spec) return;
        const anim = p.moving ? spec.run : spec.idle;
        const img = getSprite(anim.src);
        if (!img) return;
        const f = Math.floor(timeSec * 8) % anim.frames;
        const sz = tw * (spec.frameSize === 320 ? 1.95 : 1.22);
        drawSpriteFrame(targetCtx, img, f, spec.frameSize, x, y - sz * 0.16, sz, sz, p.flipX);
      }
    };
    if (p.fg && fgCtx) {
      drawPatrol(fgCtx);
    } else {
      drawables.push({ y, draw: () => drawPatrol(ctx) });
    }
  }

  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // 6. Sheep explosions (Kingdom Rush-style easter egg)
  const expImg = getSprite(FX_SPRITES.explosion);
  for (let i = activeExplosions.length - 1; i >= 0; i--) {
    const ex = activeExplosions[i];
    const age = timeSec - ex.startSec;
    if (age >= ex.dur) {
      activeExplosions.splice(i, 1);
      continue;
    }
    const p = age / ex.dur;
    if (expImg) {
      const ef = Math.min(7, Math.floor(p * 8));
      const esz = tw * 1.9;
      topCtx.drawImage(expImg, ef * 192, 0, 192, 192, ex.x - esz / 2, ex.y - esz * 0.55, esz, esz);
    }
    topCtx.save();
    topCtx.globalAlpha = Math.max(0, 1 - p);
    topCtx.fillStyle = '#fffbeb';
    for (const pt of ex.particles) {
      topCtx.beginPath();
      topCtx.arc(ex.x + pt.vx * age, ex.y + pt.vy * age + 42 * age * age, pt.r, 0, Math.PI * 2);
      topCtx.fill();
    }
    topCtx.restore();
  }

  // 7. Ambient speech bubbles + easter eggs on top DOM layer
  if (speechLayer) {
    const activeSpeakers = [];
    for (const gd of (layout.guards || [])) {
      if (gd.speech) activeSpeakers.push({ id: `gd_${actId}_${gd.c}_${gd.r}`, x: gd.c * tw, y: gd.r * th - tw * 0.45, speech: gd.speech });
    }
    for (const wk of (layout.workers || [])) {
      if (wk.speech) activeSpeakers.push({ id: `wk_${actId}_${wk.c}_${wk.r}`, x: wk.c * tw, y: wk.r * th - tw * 0.45, speech: wk.speech });
    }
    for (let i = 0; i < (layout._patrolStates || []).length; i++) {
      const p = layout._patrolStates[i];
      if (p.speech) activeSpeakers.push({ id: `pt_${actId}_${i}`, x: p.x * tw, y: p.y * th - tw * 0.55, speech: p.speech });
    }
    const positionBubble = (el, targetX, targetY) => {
      const bw = el.offsetWidth || 56;
      const halfW = bw / 2 + 6;
      const cx = Math.max(halfW, Math.min(w - halfW, targetX));
      const tailX = Math.max(10, Math.min(bw - 10, bw / 2 + (targetX - cx)));
      el.style.left = `${cx}px`;
      el.style.top = `${Math.max(28, targetY)}px`;
      el.style.setProperty('--tail-x', `${tailX}px`);
    };
    const seenIds = new Set();
    for (const sp of activeSpeakers) {
      const period = sp.speech.period || 10;
      const showDur = sp.speech.showDur || 3.5;
      const tLocal = (timeSec + (sp.speech.phase || 0)) % period;
      let el = speechLayer.querySelector(`[data-sp="${sp.id}"]`);
      if (tLocal > showDur) {
        if (el) el.remove();
        continue;
      }
      seenIds.add(sp.id);
      const fadeIn = Math.min(1, tLocal / 0.22);
      const fadeOut = Math.min(1, (showDur - tLocal) / 0.30);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
      const cycleIdx = Math.floor((timeSec + (sp.speech.phase || 0)) / period);
      const text = t(sp.speech.keys[cycleIdx % sp.speech.keys.length]);
      if (!el) {
        el = document.createElement('div');
        el.className = 'campaign-speech-bubble';
        el.dataset.sp = sp.id;
        speechLayer.appendChild(el);
      }
      if (el.textContent !== text) el.textContent = text;
      positionBubble(el, sp.x, sp.y);
      el.style.opacity = alpha.toFixed(2);
    }
    for (let i = tempBubbles.length - 1; i >= 0; i--) {
      const tb = tempBubbles[i];
      if (timeSec >= tb.endSec) {
        tempBubbles.splice(i, 1);
        continue;
      }
      seenIds.add(tb.id);
      let el = speechLayer.querySelector(`[data-sp="${tb.id}"]`);
      if (!el) {
        el = document.createElement('div');
        el.className = 'campaign-speech-bubble';
        el.dataset.sp = tb.id;
        el.textContent = tb.text;
        speechLayer.appendChild(el);
      }
      positionBubble(el, tb.x, tb.y);
      el.style.opacity = Math.min(1, (tb.endSec - timeSec) / 0.25).toFixed(2);
    }
    speechLayer.querySelectorAll('.campaign-speech-bubble').forEach((node) => {
      if (!seenIds.has(node.dataset.sp)) node.remove();
    });
  }

  // 8. Soft clouds with proportional drop shadows
  for (const cl of CLOUDS) {
    const src = TERRAIN_SPRITES.clouds[cl.idx % TERRAIN_SPRITES.clouds.length];
    const img = getSprite(src);
    const cw = 576 * cl.scale;
    const ch = 256 * cl.scale;
    cl.x += cl.speed * dt;
    if (cl.x - cw * 0.55 > w) cl.x = -cw * 0.6;
    if (!img) continue;
    const cy = cl.yNorm * h;
    const shadowImg = getCloudShadowSprite(src, img);
    ctx.save();
    ctx.globalAlpha = cl.alpha * 0.30;
    ctx.drawImage(shadowImg, cl.x - cw * 0.47 + 12, cy - ch * 0.47 + 18, cw * 0.94, ch * 0.94);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = cl.alpha;
    ctx.drawImage(img, cl.x - cw / 2, cy - ch / 2, cw, ch);
    ctx.restore();
  }

  // 9. Level-up effect when upgrading a building
  const nowSec = performance.now() / 1000;
  for (let i = activeLevelUpFx.length - 1; i >= 0; i--) {
    const fx = activeLevelUpFx[i];
    const age = nowSec - fx.startTime;
    if (age >= fx.duration) {
      activeLevelUpFx.splice(i, 1);
      continue;
    }
    const p = age / fx.duration;
    const fxX = (fx.xPct / 100) * w;
    const fxY = (fx.yPct / 100) * h;
    topCtx.save();
    topCtx.globalAlpha = Math.max(0, 1 - p);
    for (const pt of fx.particles) {
      topCtx.fillStyle = pt.color;
      topCtx.fillRect(fxX + pt.vx * age, fxY + pt.vy * age + 40 * age * age, pt.size, pt.size);
    }
    topCtx.font = '800 13px Cinzel, serif';
    topCtx.textAlign = 'center';
    topCtx.fillStyle = '#fef08a';
    topCtx.strokeStyle = '#231d19';
    topCtx.lineWidth = 3;
    const txt = t('canvas_level_up', { n: fx.newLevel });
    topCtx.strokeText(txt, fxX, fxY - 18 - p * 26);
    topCtx.fillText(txt, fxX, fxY - 18 - p * 26);
    topCtx.restore();
  }

  // 10. Official Tiny Swords ribbon ALWAYS above trees and clouds
  drawRegionBanner(topCtx, actId, layout.biome, w);

  ctx.restore();
}
