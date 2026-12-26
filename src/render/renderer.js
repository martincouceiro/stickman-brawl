import {
  WORLD_W,
  SKIRMISH_SUDDEN_DEATH_TIME,
  getMapDef,
  UNIT_TYPES,
  DEFENSE_SLOTS
} from '../core/config.js';
import { SKIRMISH_MAP_DECOR } from '../core/skirmishMapsData.js';
import { isValidDeploySpot, isUnderTree, isInsideBush, hasHighGround } from '../core/terrain.js';
import {
  BUILDING_SPRITES,
  TERRAIN_SPRITES,
  FX_SPRITES,
  getSprite,
  getUnitSheetSpec,
  drawSpriteFrame
} from './sprites.js';
import {
  MAP_PALETTES,
  vx,
  vy,
  roundRect,
  drawArenaGround,
  drawRock,
  drawBush
} from './rendererTerrain.js';

let cachedWaterPattern = null;
let cachedWaterPatternCtx = null;

function drawTinyHealthBar(ctx, bx, by, bw, bh, ratio, fillColor, hiColor, isLarge = false) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const pad = isLarge ? 2.5 : 1.5;

  // Pixel-art dark border + carved wood frame (Tiny Swords style)
  ctx.fillStyle = '#1e1b18';
  roundRect(ctx, bx - pad - 1, by - pad - 1, bw + (pad + 1) * 2, bh + (pad + 1) * 2, isLarge ? 4 : 2.5);
  ctx.fill();

  if (isLarge) {
    ctx.fillStyle = '#d4a36a';
    roundRect(ctx, bx - pad, by - pad, bw + pad * 2, bh + pad * 2, 3);
    ctx.fill();
  }

  // Dark recessed background
  ctx.fillStyle = '#241714';
  roundRect(ctx, bx - 0.5, by - 0.5, bw + 1, bh + 1, 2);
  ctx.fill();

  // Health fill + top highlight
  const fw = bw * clamped;
  if (fw > 0.5) {
    ctx.fillStyle = fillColor;
    roundRect(ctx, bx, by, fw, bh, 1.5);
    ctx.fill();

    ctx.fillStyle = hiColor;
    ctx.fillRect(bx + 1, by + 0.5, Math.max(0, fw - 2), Math.max(1.2, bh * 0.32));
  }
}

function drawDefenseSlots(ctx, state, t, dragPreview) {
  if (state.gameMode !== 'defense') return;
  const slots = DEFENSE_SLOTS[state.currentMap] || DEFENSE_SLOTS.pradera;
  const isPrep = state.phase === 'prep';
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
  const selectedDef = UNIT_TYPES[state.selectedUnitType];
  const canAffordDuringBattle =
    !isPrep && state.phase === 'battle' && selectedDef && state.blueGold >= selectedDef.cost;

  // Track pads occupied by living blue units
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

  // Pad closest to pointer (highlighted on hover/touch)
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
        // During battle with available gold: highlight free pads for instant reinforcement
        ctx.globalAlpha = isHovered ? 0.92 : 0.55 + pulse * 0.2;
        ctx.fillStyle = isHovered ? 'rgba(254, 243, 199, 0.72)' : 'rgba(214, 198, 165, 0.36)';
        ctx.strokeStyle = isHovered ? '#f59e0b' : '#2563eb';
        ctx.lineWidth = isHovered ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, 15.5, 8.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Occupied pad or no gold: subtle stone marker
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

    // Soft shadow beneath pad
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(20, 14, 8, 0.24)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 2, 16.5, 9.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Carved stone base (Tiny Swords style, blended with grass and road)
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

    // Pulsing inner ring on free pads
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
  // In Defend the Tower, tactical pads already display a clean preview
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

  // Subtle tower range ring during prep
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

  // Shadow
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
    // Procedural fallback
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

  // Tower health bar (Tiny Swords carved wood style)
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

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 38, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark stone arch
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

  // Pulsing crimson vortex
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

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(bxCenter, byCenter + 4, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Two-tier stone pedestal
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.4;
  roundRect(ctx, bxCenter - 19, byCenter - 9, 38, 12, 4);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  roundRect(ctx, bxCenter - 13, byCenter - 15, 26, 8, 3);
  ctx.fill(); ctx.stroke();

  // Flagpole with golden finial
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

  // Banner waving in the wind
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

  // Heraldic stripe
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bxCenter + 4, byCenter - 45);
  ctx.lineTo(bxCenter + 21, byCenter - 45 + wave * 0.6);
  ctx.stroke();

  // Health bar above banner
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

  // 1. Oval ground shadow
  const shadowScale = Math.max(0.45, 1 - u.z / 160) * unitScale;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.beginPath();
  ctx.ellipse(ux, uy + 2 - hillY, (def.w * 0.68) * shadowScale, 5.8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle team ring under purple Mage (or Bosses) for instant team readability
  if (u.type === 'mago' || u.isBoss) {
    ctx.strokeStyle = isBlue ? 'rgba(56, 189, 248, 0.85)' : 'rgba(248, 113, 113, 0.85)';
    ctx.lineWidth = u.isBoss ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.ellipse(ux, uy + 2 - hillY, 15 * unitScale, 6.2 * unitScale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cyan Arcane Circle aura
  if (u.shield > 0) {
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.85)';
    ctx.fillStyle = 'rgba(6, 182, 212, 0.20)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ux, uy - hillY - u.z - 16 * unitScale, 20 * unitScale, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  // Attempt to render animated Tiny Swords sprite
  const spec = getUnitSheetSpec(u.type, u.team);
  let anim = spec ? spec.idle : null;
  let frameIdx = 0;
  if (spec) {
    if (u.attackAnim > 0.05) {
      anim = spec.attack;
      if (anim.frames === 2) {
        // Show strike pose immediately and return to guard at the end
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
    // Lively procedural animation (walk bounce + breathing) for 1-frame sprites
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

    // Subtle orbiting arcane orb to distinguish Mage from Healer at a glance
    if (u.type === 'mago') {
      const f = facing < 0 ? -1 : 1;
      const orbPhase = t * 3.8 + u.id * 1.3;
      const orbX = drawX + f * (13 + Math.cos(orbPhase) * 2.5) * unitScale;
      const orbY = drawY - (10 + Math.sin(orbPhase) * 3.5) * unitScale;
      ctx.save();
      ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
      ctx.beginPath();
      ctx.arc(orbX, orbY, 5.2 * unitScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(orbX, orbY, 2.8 * unitScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(orbX - 0.8 * unitScale, orbY - 0.8 * unitScale, 1.1 * unitScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Arcane flash at the Mage staff tip when casting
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

    // Golden crown for Bosses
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
      ctx.font = '700 9.5px Cinzel, Georgia, serif';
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

  // Cyan Arcane Circle aura
  if (u.shield > 0) {
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.85)';
    ctx.fillStyle = 'rgba(6, 182, 212, 0.20)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -def.h / 2, def.w * 0.98, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  // 2. Capsule body
  const w = def.w;
  const h = def.h;
  ctx.fillStyle = u.hitFlash > 0.2 ? '#ffffff' : primaryColor;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.2;
  roundRect(ctx, -w / 2, -h, w, h, w / 2);
  ctx.fill(); ctx.stroke();

  // Face and eyes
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

  // 3. Helmet / Hat
  drawHeadgear(ctx, u, w, h, primaryColor, accentColor, facing);

  // 4. Floating weapon
  drawFloatingWeapon(ctx, u, w, h, accentColor, facing, lookX, lookY);

  // Golden crown for Bosses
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

  // High-ground or stealth badge
  const barYOffset = h * unitScale + (u.isBoss ? 22 : 14);
  if (u.onHill) {
    ctx.fillStyle = '#65a30d';
    ctx.font = '700 9.5px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲', ux, uy - hillY - u.z - barYOffset - 4);
  } else if (isStealthed) {
    ctx.fillStyle = '#14532d';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌿', ux, uy - u.z - barYOffset - 4);
  }

  // Health bar (always visible for Bosses, or when injured)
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
      // Fast halo without shadowBlur (10x faster on mobile)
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
        ctx.font = '800 17px Cinzel, Georgia, serif';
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
    ctx.font = '700 12.5px Cinzel, Georgia, serif';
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

  const mapData = getMapDef(state.currentMap, state.gameMode);
  const viewW = viewport.width || canvas.width;
  const viewH = viewport.height || canvas.height;
  ctx.clearRect(0, 0, viewW, viewH);
  if (mapData.framing === 'island') {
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
  } else {
    // Tile the exact same Tiny Swords grass tile seamlessly across the full viewport (no flat borders)
    const sheet = getSprite(TERRAIN_SPRITES.tilemaps[state.currentMap] || TERRAIN_SPRITES.tilemaps.pradera);
    if (sheet) {
      const tileW = (WORLD_W / 9) * viewport.scale;
      const tileH = (700 / 14) * viewport.scale;
      const startX = ((viewport.offsetX % tileW) - tileW) % tileW;
      const startY = ((viewport.offsetY % tileH) - tileH) % tileH;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (let y = startY; y < viewH + tileH; y += tileH) {
        for (let x = startX; x < viewW + tileW; x += tileW) {
          ctx.drawImage(sheet, 64, 64, 64, 64, x, y, tileW + 0.8, tileH + 0.8);
        }
      }
      ctx.restore();
    } else {
      ctx.fillStyle = palette.grassMain;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  const shakeX = state.screenShake > 0 ? (Math.random() - 0.5) * state.screenShake * 2 : 0;
  const shakeY = state.screenShake > 0 ? (Math.random() - 0.5) * state.screenShake * 2 : 0;

  ctx.save();
  ctx.translate(viewport.offsetX + shakeX, viewport.offsetY + shakeY);
  ctx.scale(viewport.scaleX || viewport.scale, viewport.scaleY || viewport.scale);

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

    // Live terrain-modifier badge when hovering a valid spot under a tree, bush, or cliff
    if (dp.valid && !dp.overTrash) {
      const unitType = dp.unitType || state.selectedUnitType;
      const inTr = isUnderTree(state.currentMap, dp.x, dp.y, state.gameMode);
      const inBu = isInsideBush(state.currentMap, dp.x, dp.y, state.gameMode);
      const onHi = hasHighGround(state.currentMap, dp.x, dp.y, state.gameMode);
      const tags = [];
      if (inTr) tags.push(unitType === 'arquero' ? '🌲 +15% · -30%🏹' : '🌲 -30%🏹');
      if (inBu) tags.push('🌿 Sigilo');
      if (onHi) tags.push('▲ +20%');
      if (tags.length) {
        const label = tags.join(' · ');
        ctx.setLineDash([]);
        ctx.font = '800 10px system-ui, sans-serif';
        const tw = ctx.measureText(label).width + 12;
        const bx = Math.max(8, Math.min(WORLD_W - tw - 8, dpx - tw / 2));
        const by = dpy - 34;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 1.4;
        roundRect(ctx, bx, by, tw, 18, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#dcfce7';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + tw / 2, by + 9.5);
      }
    }
    ctx.restore();
  }

  const visibleUnits =
    isMultiplayer && state.phase === 'prep'
      ? state.units.filter((u) => u.team === viewerTeam)
      : state.units;

  const hasCustomSkirmishDecor = state.gameMode !== 'defense' && Boolean(SKIRMISH_MAP_DECOR[state.currentMap]);
  const renderables = [
    { kind: 'banner', team: 'red', y: vy(state.banners.red.y, flipped), obj: state.banners.red },
    { kind: 'banner', team: 'blue', y: vy(state.banners.blue.y, flipped), obj: state.banners.blue },
    ...(hasCustomSkirmishDecor ? [] : mapData.rocks.map((rk) => ({ kind: 'rock', y: vy(rk.y, flipped) + rk.r * 0.4, obj: rk }))),
    ...(hasCustomSkirmishDecor ? [] : mapData.bushes.map((b) => ({ kind: 'bush', y: vy(b.y, flipped) + b.r * 0.25, obj: b }))),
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

  // Subtle Sudden Death overtime badge in Skirmish/1v1
  if (state.gameMode !== 'defense' && state.phase === 'battle' && (state.battleTime || 0) >= SKIRMISH_SUDDEN_DEATH_TIME) {
    const pulse = 0.85 + 0.15 * Math.sin(t * 6);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(153, 27, 27, 0.9)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8;
    roundRect(ctx, WORLD_W / 2 - 96, 12, 192, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 11px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚔️ SUDDEN DEATH · +50% DMG', WORLD_W / 2, 28);
    ctx.restore();
  }

  // Subtle Tiny Swords clouds drifting gently over the battlefield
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

