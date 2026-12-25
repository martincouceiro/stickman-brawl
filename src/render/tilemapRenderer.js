// =========================================================================
// SHARED TINY SWORDS TILEMAP, CLOUD SHADOW, FOAM & PATH HELPERS
// =========================================================================

export const SRC_TILE = 64;

const cloudShadowCache = new Map();

export function getCloudShadowSprite(src, img, fillColor = '#0c1f24') {
  const key = `${src}|${fillColor}`;
  if (cloudShadowCache.has(key)) return cloudShadowCache.get(key);
  const off = document.createElement('canvas');
  off.width = img.naturalWidth || 576;
  off.height = img.naturalHeight || 256;
  const octx = off.getContext('2d');
  octx.drawImage(img, 0, 0);
  octx.globalCompositeOperation = 'source-in';
  octx.fillStyle = fillColor;
  octx.fillRect(0, 0, off.width, off.height);
  cloudShadowCache.set(key, off);
  return off;
}

export function drawTile(ctx, sheet, sc, sr, dx, dy, tw, th, overlap = 0.5) {
  ctx.drawImage(
    sheet,
    sc * SRC_TILE,
    sr * SRC_TILE,
    SRC_TILE,
    SRC_TILE,
    Math.floor(dx),
    Math.floor(dy),
    Math.ceil(tw) + overlap,
    Math.ceil(th) + overlap
  );
}

export function computeCoastTiles(mask, cols, rows, isLandFn) {
  const coast = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (mask[r][c] !== '1') continue;
      if (
        !isLandFn(c - 1, r) || !isLandFn(c + 1, r) || !isLandFn(c, r - 1) || !isLandFn(c, r + 1) ||
        !isLandFn(c - 1, r - 1) || !isLandFn(c + 1, r - 1) || !isLandFn(c - 1, r + 1) || !isLandFn(c + 1, r + 1)
      ) {
        coast.push({ c, r });
      }
    }
  }
  return coast;
}

export function drawOrganicLandMask(ctx, sheet, mask, cols, rows, isLandFn, tw, th) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (mask[r][c] !== '1') continue;
      const up = isLandFn(c, r - 1);
      const down = isLandFn(c, r + 1);
      const left = isLandFn(c - 1, r);
      const right = isLandFn(c + 1, r);

      let sc = 1;
      if (!left && !right) sc = 3;
      else if (!left) sc = 0;
      else if (!right) sc = 2;

      let sr = 1;
      if (!up && !down) sr = 3;
      else if (!up) sr = 0;
      else if (!down) sr = 2;

      drawTile(ctx, sheet, sc, sr, c * tw, r * th, tw, th);
    }
  }
}

function isElevatedMaskSet(mask, c, r, cols, rows, bleedHorizontal) {
  if (r < 0 || r >= rows) return false;
  if (c < 0) return bleedHorizontal && mask[r][0] === '1';
  if (c >= cols) return bleedHorizontal && mask[r][cols - 1] === '1';
  return mask[r][c] === '1';
}

export function drawElevatedMask(ctx, sheet, mask, tw, th, options = {}) {
  const rows = options.rows ?? mask.length;
  const cols = options.cols ?? (mask[0] ? mask[0].length : 0);
  const cliffScale = options.cliffScale ?? 1;
  const bleedHorizontal = Boolean(options.bleedHorizontal);
  const cliffH = th * cliffScale;
  const isSet = (c, r) => isElevatedMaskSet(mask, c, r, cols, rows, bleedHorizontal);

  // 1. Cliff faces first, slightly padded under adjacent elevated grass to prevent seams
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols; c++) {
      if (mask[r][c] !== '1' || mask[r + 1][c] === '1') continue;
      const leftHasCliff = isSet(c - 1, r) && !isSet(c - 1, r + 1);
      const rightHasCliff = isSet(c + 1, r) && !isSet(c + 1, r + 1);
      const leftHasGrass = isSet(c - 1, r + 1);
      const rightHasGrass = isSet(c + 1, r + 1);
      const leftSolid = leftHasCliff || leftHasGrass;
      const rightSolid = rightHasCliff || rightHasGrass;

      let sc = 6;
      if (!leftSolid && !rightSolid) sc = 8;
      else if (!leftSolid) sc = 5;
      else if (!rightSolid) sc = 7;

      const padL = leftHasGrass ? tw * 0.16 : 0;
      const padR = rightHasGrass ? tw * 0.16 : 0;
      drawTile(ctx, sheet, sc, 4, c * tw - padL, (r + 1) * th, tw + padL + padR, cliffH);
    }
  }

  // 2. Elevated grass top surface
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (mask[r][c] !== '1') continue;
      const up = isSet(c, r - 1);
      const down = isSet(c, r + 1);
      const left = isSet(c - 1, r);
      const right = isSet(c + 1, r);

      let sc = 6;
      if (!left && !right) sc = 8;
      else if (!left) sc = 5;
      else if (!right) sc = 7;

      let sr = 1;
      if (!up && !down) sr = 3;
      else if (!up) sr = 0;
      else if (!down) sr = 2;

      drawTile(ctx, sheet, sc, sr, c * tw, r * th, tw, th);
    }
  }
}

export function drawElevatedRect(ctx, sheet, rect, tw, th) {
  const { c, r, w, h, bleedLeft, bleedRight } = rect;

  for (let dr = 0; dr < h; dr++) {
    for (let dc = 0; dc < w; dc++) {
      let sc = 6;
      if (w === 1 && !bleedLeft && !bleedRight) sc = 8;
      else if (dc === 0 && !bleedLeft) sc = 5;
      else if (dc === w - 1 && !bleedRight) sc = 7;

      let sr = 1;
      if (h === 1) sr = 3;
      else if (dr === 0) sr = 0;
      else if (dr === h - 1) sr = 2;

      drawTile(ctx, sheet, sc, sr, (c + dc) * tw, (r + dr) * th, tw, th);
    }
  }

  for (let dc = 0; dc < w; dc++) {
    let sc = 6;
    if (w === 1 && !bleedLeft && !bleedRight) sc = 8;
    else if (dc === 0 && !bleedLeft) sc = 5;
    else if (dc === w - 1 && !bleedRight) sc = 7;
    drawTile(ctx, sheet, sc, 4, (c + dc) * tw, (r + h) * th, tw, th);
  }
}

export function drawTilemapFoamRect(ctx, foamImg, x, y, w, h, cols, rows, t) {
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

export function drawTilemapPlateau(ctx, sheet, x, y, w, h, cols, rows, cliffRow = 5, cliffH = 26) {
  const tw = w / cols;
  const th = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sc = c === 0 ? 5 : c === cols - 1 ? 7 : 6;
      const sr = r === 0 ? 0 : r === rows - 1 ? 2 : 1;
      drawTile(ctx, sheet, sc, sr, x + c * tw, y + r * th, tw, th, 0.6);
    }
  }

  if (cliffH > 0) {
    for (let c = 0; c < cols; c++) {
      const sc = c === 0 ? 5 : c === cols - 1 ? 7 : 6;
      drawTile(ctx, sheet, sc, cliffRow, x + c * tw, y + h - 4, tw, cliffH, 0.6);
    }
  }
}

export function drawSmoothPath(ctx, pts) {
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

export function drawCoastWaterFoam(ctx, foamImg, coastTiles, tw, th, t) {
  if (!foamImg || !coastTiles || coastTiles.length === 0) return;
  const frame = Math.floor(t * 9) % 16;
  const sx = frame * 192;
  // water_foam.png uses 192x192 frames over 64x64 tiles (native 3:1 scale)
  const foamW = tw * 3.05;
  const foamH = th * 3.05;

  for (const tile of coastTiles) {
    const cx = (tile.c + 0.5) * tw;
    const cy = (tile.r + 0.5) * th;
    ctx.drawImage(foamImg, sx, 0, 192, 192, cx - foamW / 2, cy - foamH / 2, foamW, foamH);
  }
}

export function updatePatrolList(patrols, dt) {
  for (const p of (patrols || [])) {
    if (p.pauseTimer > 0) {
      p.pauseTimer = Math.max(0, p.pauseTimer - dt);
      p.moving = false;
      continue;
    }

    const from = p.waypoints[p.segIdx];
    const to = p.waypoints[(p.segIdx + 1) % p.waypoints.length];
    const dist = Math.max(0.01, Math.hypot(to.c - from.c, to.r - from.r));
    p.segT += (p.speed * dt) / dist;
    p.moving = true;

    if (p.segT >= 1) {
      p.segT = 0;
      p.segIdx = (p.segIdx + 1) % p.waypoints.length;
      p.x = to.c;
      p.y = to.r;
      if (to.noPause) {
        p.pauseTimer = 0;
        p.moving = true;
      } else {
        p.pauseTimer = p.pauseDur;
        p.moving = false;
      }
    } else {
      p.x = from.c + (to.c - from.c) * p.segT;
      p.y = from.r + (to.r - from.r) * p.segT;
      if (Math.abs(to.c - from.c) > 0.04) {
        p.flipX = to.c < from.c;
      }
    }
  }
}
