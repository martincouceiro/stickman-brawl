import {
  WORLD_W,
  WORLD_H,
  RIVER_TOP,
  RIVER_BOTTOM,
  RIVER_CENTER,
  BRIDGES,
  HILL,
  MAPS,
  UNIT_TYPES
} from './config.js';
import { getDeployBounds, isValidDeploySpot } from './terrain.js';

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

function drawArenaGround(ctx, state) {
  const { currentMap, grassTufts, phase, sandboxMode } = state;

  // Base de pradera
  ctx.fillStyle = currentMap === 'ruinas' ? '#c9c79b' : '#c5d694';
  roundRect(ctx, 12, 14, WORLD_W - 24, WORLD_H - 28, 22);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#9aa86f';
  ctx.stroke();

  // Briznas de hierba
  ctx.strokeStyle = '#a8bc75';
  ctx.lineWidth = 2;
  grassTufts.forEach((g) => {
    if (currentMap === 'puentes' && g.y > RIVER_TOP - 10 && g.y < RIVER_BOTTOM + 10) return;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - 3, g.y - g.size);
    ctx.moveTo(g.x, g.y); ctx.lineTo(g.x + 3, g.y - g.size * 0.85);
    ctx.stroke();
  });

  // Charcos de barro (Ruinas Partidas)
  MAPS[currentMap].muds.forEach((m) => {
    ctx.fillStyle = '#854d0e';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.ellipse(m.x - 4, m.y - 3, m.rx * 0.78, m.ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Mapa "Dos Puentes"
  if (currentMap === 'puentes') {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(14, RIVER_TOP, WORLD_W - 28, RIVER_BOTTOM - RIVER_TOP);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, RIVER_TOP); ctx.lineTo(WORLD_W - 14, RIVER_TOP);
    ctx.moveTo(14, RIVER_BOTTOM); ctx.lineTo(WORLD_W - 14, RIVER_BOTTOM);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    for (let wx = 35; wx < WORLD_W - 35; wx += 42) {
      ctx.beginPath();
      ctx.moveTo(wx, RIVER_CENTER);
      ctx.quadraticCurveTo(wx + 10, RIVER_CENTER - 5, wx + 20, RIVER_CENTER);
      ctx.stroke();
    }

    BRIDGES.forEach((b) => {
      ctx.fillStyle = '#a16207';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 3;
      roundRect(ctx, b.xMin, RIVER_TOP - 9, b.xMax - b.xMin, (RIVER_BOTTOM - RIVER_TOP) + 18, 6);
      ctx.fill(); ctx.stroke();

      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 2;
      for (let py = RIVER_TOP - 1; py < RIVER_BOTTOM + 6; py += 11) {
        ctx.beginPath();
        ctx.moveTo(b.xMin + 2, py); ctx.lineTo(b.xMax - 2, py);
        ctx.stroke();
      }
    });
  }

  // Mapa "Colina Central" (Meseta 2.5D con acantilado y 2 rampas)
  if (currentMap === 'colina') {
    const w = HILL.xMax - HILL.xMin;
    const h = HILL.yMax - HILL.yMin;

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    roundRect(ctx, HILL.xMin - 4, HILL.yMin + 14, w + 8, h + 6, 18);
    ctx.fill();

    ctx.fillStyle = '#78716c';
    ctx.strokeStyle = '#44403c';
    ctx.lineWidth = 3;
    roundRect(ctx, HILL.xMin, HILL.yMin + 10, w, h, 16);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#d9e89e';
    ctx.strokeStyle = '#84a955';
    ctx.lineWidth = 3;
    roundRect(ctx, HILL.xMin, HILL.yMin, w, h, 16);
    ctx.fill(); ctx.stroke();

    HILL.ramps.forEach((r) => {
      ctx.fillStyle = '#c8ba8e';
      ctx.strokeStyle = '#78716c';
      ctx.lineWidth = 2.5;
      roundRect(ctx, r.xMin, r.yMin, r.xMax - r.xMin, r.yMax - r.yMin, 6);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(120,113,108,0.5)';
      ctx.lineWidth = 2;
      for (let rx = r.xMin + 10; rx < r.xMax - 4; rx += 10) {
        ctx.beginPath();
        ctx.moveTo(rx, r.yMin + 4); ctx.lineTo(rx, r.yMax - 4);
        ctx.stroke();
      }
    });

    ctx.fillStyle = 'rgba(63, 98, 18, 0.35)';
    ctx.font = 'bold 11px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲ +20% ALCANCE ▲', WORLD_W / 2, WORLD_H / 2 + 4);
  }

  // Línea divisoria central si no hay río
  if (currentMap !== 'puentes') {
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(26, WORLD_H / 2); ctx.lineTo(WORLD_W - 26, WORLD_H / 2);
    ctx.stroke();
    ctx.restore();
  }

  // Zonas de despliegue
  const blueB = getDeployBounds(currentMap, 'blue');
  ctx.fillStyle = 'rgba(37, 99, 235, 0.07)';
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.25)';
  ctx.lineWidth = 2;
  roundRect(ctx, blueB.xMin, blueB.yMin, blueB.xMax - blueB.xMin, blueB.yMax - blueB.yMin, 14);
  ctx.fill();
  if (phase === 'prep') ctx.stroke();

  if (sandboxMode) {
    const redB = getDeployBounds(currentMap, 'red');
    ctx.fillStyle = 'rgba(220, 38, 38, 0.07)';
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.25)';
    roundRect(ctx, redB.xMin, redB.yMin, redB.xMax - redB.xMin, redB.yMax - redB.yMin, 14);
    ctx.fill(); ctx.stroke();
  }
}

function drawRock(ctx, rk, currentMap) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(rk.x, rk.y + rk.r * 0.45, rk.r * 1.05, rk.r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = currentMap === 'ruinas' ? '#94a3b8' : '#78716c';
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(rk.x, rk.y - 4, rk.r, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = currentMap === 'ruinas' ? '#cbd5e1' : '#a8a29e';
  ctx.beginPath();
  ctx.ellipse(rk.x - rk.r * 0.2, rk.y - rk.r * 0.35, rk.r * 0.55, rk.r * 0.38, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawBush(ctx, b) {
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = '#15803d';
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(b.x - b.r * 0.28, b.y - b.r * 0.22, b.r * 0.55, 0, Math.PI * 2);
  ctx.arc(b.x + b.r * 0.25, b.y - b.r * 0.15, b.r * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGhostPreview(ctx, state) {
  const { pointerWorld, phase, currentMap, sandboxMode, selectedUnitType } = state;
  if (!pointerWorld.active || phase === 'ended') return;

  let team = null;
  if (isValidDeploySpot(currentMap, pointerWorld.x, pointerWorld.y, 'blue')) team = 'blue';
  else if (sandboxMode && isValidDeploySpot(currentMap, pointerWorld.x, pointerWorld.y, 'red')) team = 'red';
  if (!team) return;

  const def = UNIT_TYPES[selectedUnitType];
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = team === 'blue' ? '#2563eb' : '#dc2626';
  ctx.fillStyle = team === 'blue' ? 'rgba(37, 99, 235, 0.22)' : 'rgba(220, 38, 38, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pointerWorld.x, pointerWorld.y, def.w * 0.75, 8, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  roundRect(ctx, pointerWorld.x - def.w / 2, pointerWorld.y - def.h, def.w, def.h, def.w / 2);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawBanner(ctx, banner, team) {
  const isBlue = team === 'blue';
  const color = banner.hitFlash > 0.2 ? '#ffffff' : (isBlue ? '#2563eb' : '#dc2626');

  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.beginPath();
  ctx.ellipse(banner.x, banner.y + 3, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.5;
  roundRect(ctx, banner.x - 16, banner.y - 10, 32, 12, 4);
  ctx.fill(); ctx.stroke();

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(banner.x, banner.y - 10); ctx.lineTo(banner.x, banner.y - 58);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(banner.x, banner.y - 56);
  ctx.lineTo(banner.x + 30, banner.y - 46);
  ctx.lineTo(banner.x, banner.y - 32);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  const bw = 62;
  const bh = 7;
  const bx = banner.x - bw / 2;
  const by = isBlue ? banner.y + 12 : banner.y - 72;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  roundRect(ctx, bx - 1.5, by - 1.5, bw + 3, bh + 3, 3);
  ctx.fill();
  ctx.fillStyle = isBlue ? '#3b82f6' : '#ef4444';
  roundRect(ctx, bx, by, bw * Math.max(0, banner.hp / banner.maxHp), bh, 2);
  ctx.fill();
}

function drawHeadgear(ctx, u, w, h, primary, accent) {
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
    ctx.moveTo(-u.facing * 5, -h + 1);
    ctx.lineTo(-u.facing * 12, -h - 8);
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

function drawFloatingWeapon(ctx, u, w, h, accent) {
  const f = u.facing;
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
    ctx.translate(u.lookX * (swing * 4), u.lookY * (swing * 4) + 2);
    ctx.fillStyle = u.shieldFlash > 0.2 ? '#ffffff' : '#64748b';
    roundRect(ctx, -6, -10, 12, 18, 3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-3, -6, 6, 10);
  } else if (u.type === 'lancero') {
    const ang = Math.atan2(u.lookY, u.lookX);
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
    const ang = Math.atan2(u.lookY, u.lookX);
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

function drawCapsuleUnit(ctx, u) {
  const def = UNIT_TYPES[u.type];
  const isBlue = u.team === 'blue';
  const primaryColor = u.type === 'asesino'
    ? (isBlue ? '#1e293b' : '#3b151e')
    : (isBlue ? '#2563eb' : '#dc2626');
  const accentColor = isBlue ? '#60a5fa' : '#f87171';
  const hillY = u.onHill ? 10 : 0;

  ctx.save();
  const isStealthed = u.inBush && u.revealTimer <= 0;
  if (isStealthed) {
    ctx.globalAlpha = isBlue ? 0.55 : 0.35;
  }

  // 1. Sombra ovalada en el suelo
  const shadowScale = Math.max(0.45, 1 - u.z / 160);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(u.x, u.y + 2 - hillY, (def.w * 0.62) * shadowScale, 5.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const wobble = u.isMoving ? Math.sin(u.walkPhase) * 0.14 : Math.sin(u.walkPhase * 0.5) * 0.03;
  const bounce = u.isMoving ? Math.abs(Math.sin(u.walkPhase)) * 4.5 : 0;
  const lunge = Math.sin(u.attackAnim * Math.PI) * 6;

  ctx.save();
  ctx.translate(u.x + u.lookX * lunge, u.y - hillY - u.z - bounce + u.lookY * lunge);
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
    const faceOffsetX = u.lookX * 2.5;
    const faceOffsetY = u.lookY * 1.4;
    ctx.fillStyle = '#fde6c4';
    ctx.beginPath();
    ctx.ellipse(faceOffsetX, -h + 10.5 + faceOffsetY, w * 0.34, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#1e1b18';
    ctx.stroke();

    ctx.fillStyle = '#1e1b18';
    const eyeX = faceOffsetX + u.lookX * 1.6;
    const eyeY = -h + 10.2 + faceOffsetY + u.lookY * 1.2;
    ctx.beginPath();
    ctx.arc(eyeX - 2.3, eyeY, 1.5, 0, Math.PI * 2);
    ctx.arc(eyeX + 2.3, eyeY, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Casco / Sombrero
  drawHeadgear(ctx, u, w, h, primaryColor, accentColor);

  // 4. Arma flotante
  drawFloatingWeapon(ctx, u, w, h, accentColor);

  ctx.restore();

  // Insignia de terreno elevado o sigilo
  if (u.onHill) {
    ctx.fillStyle = '#65a30d';
    ctx.font = 'bold 10px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲', u.x, u.y - hillY - u.z - h - 18);
  } else if (isStealthed) {
    ctx.fillStyle = '#14532d';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌿', u.x, u.y - u.z - h - 18);
  }

  // Barra de vida fina solo si está herido
  if (u.hp < u.maxHp) {
    const bw = 24;
    const bh = 4;
    const bx = u.x - bw / 2;
    const by = u.y - hillY - u.z - h - 14;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, bx - 1, by - 1, bw + 2, bh + 2, 2);
    ctx.fill();
    ctx.fillStyle = isBlue ? '#38bdf8' : '#fb7185';
    roundRect(ctx, bx, by, bw * Math.max(0, u.hp / u.maxHp), bh, 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawProjectiles(ctx, projectiles) {
  projectiles.forEach((p) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.type === 'arrow') {
      ctx.rotate(p.angle || 0);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-8, 0); ctx.lineTo(8, 0);
      ctx.stroke();
    } else if (p.type === 'orb') {
      ctx.fillStyle = '#c084fc';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawEffects(ctx, effects) {
  effects.forEach((e) => {
    const alpha = e.life / e.maxLife;
    ctx.save();
    if (e.type === 'slash') {
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 16, e.angle - 0.9, e.angle + 0.9);
      ctx.stroke();
    } else if (e.type === 'aoe') {
      const r = e.radius * (1 - alpha * 0.45);
      ctx.strokeStyle = `rgba(168, 85, 247, ${alpha})`;
      ctx.fillStyle = `rgba(168, 85, 247, ${alpha * 0.25})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (e.type === 'heal') {
      ctx.fillStyle = `rgba(34, 197, 94, ${alpha})`;
      ctx.font = 'bold 18px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', e.x, e.y - (1 - alpha) * 18);
    } else if (e.type === 'invalidX') {
      ctx.strokeStyle = `rgba(220, 38, 38, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(e.x - 9, e.y - 9); ctx.lineTo(e.x + 9, e.y + 9);
      ctx.moveTo(e.x + 9, e.y - 9); ctx.lineTo(e.x - 9, e.y + 9);
      ctx.stroke();
    }
    ctx.restore();
  });
}

function drawParticles(ctx, particles) {
  particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawFloatingTexts(ctx, floatingTexts) {
  floatingTexts.forEach((t) => {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.font = 'bold 13px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  });
  ctx.globalAlpha = 1;
}

export function renderGame(ctx, canvas, viewport, state) {
  const rect = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width, rect.height);
  ctx.fillStyle = '#d8cfb4';
  ctx.fillRect(0, 0, rect.width, rect.height);

  const shakeX = state.screenShake > 0 ? (Math.random() - 0.5) * state.screenShake * 2 : 0;
  const shakeY = state.screenShake > 0 ? (Math.random() - 0.5) * state.screenShake * 2 : 0;

  ctx.save();
  ctx.translate(viewport.offsetX + shakeX, viewport.offsetY + shakeY);
  ctx.scale(viewport.scale, viewport.scale);

  drawArenaGround(ctx, state);
  drawGhostPreview(ctx, state);

  // Ordenar estandartes, rocas, arbustos y unidades por Y (Y-sorting 2.5D)
  const mapData = MAPS[state.currentMap];
  const renderables = [
    { kind: 'banner', team: 'red', y: state.banners.red.y, obj: state.banners.red },
    { kind: 'banner', team: 'blue', y: state.banners.blue.y, obj: state.banners.blue },
    ...mapData.rocks.map((rk) => ({ kind: 'rock', y: rk.y + rk.r * 0.4, obj: rk })),
    ...mapData.bushes.map((b) => ({ kind: 'bush', y: b.y + b.r * 0.25, obj: b })),
    ...state.units.map((u) => ({ kind: 'unit', y: u.y, obj: u }))
  ].sort((a, b) => a.y - b.y);

  renderables.forEach((item) => {
    if (item.kind === 'banner') drawBanner(ctx, item.obj, item.team);
    else if (item.kind === 'rock') drawRock(ctx, item.obj, state.currentMap);
    else if (item.kind === 'bush') drawBush(ctx, item.obj);
    else drawCapsuleUnit(ctx, item.obj);
  });

  drawProjectiles(ctx, state.projectiles);
  drawEffects(ctx, state.effects);
  drawParticles(ctx, state.particles);
  drawFloatingTexts(ctx, state.floatingTexts);

  ctx.restore();
}
