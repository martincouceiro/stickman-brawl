// =========================================================================
// ESCENA ANIMADA "BLUE VS. RED CLASH" SOBRE LA ESPADA DEL MENÚ PRINCIPAL
// =========================================================================
import { FX_SPRITES, getSprite, getUnitSheetSpec, drawSpriteFrame } from './sprites.js';

const CANVAS_W = 344;
const CANVAS_H = 104;
const CLASH_X = 176;
const CLASH_Y = 58;
const AUTO_CLASH_INTERVAL = 4.6;

// Secuencia rotativa de choques suaves en bucle (sin saturar la pantalla)
const IDLE_BEATS = ['both_clash', 'blue_strike', 'red_strike'];

const FIGHTERS = [
  { id: 'blue_archer', type: 'arquero',    team: 'blue', baseX: 84,  groundY: 85, drawSize: 78, flipX: false, phase: 0.4, role: 'ranged' },
  { id: 'red_archer',  type: 'arquero',    team: 'red',  baseX: 266, groundY: 85, drawSize: 78, flipX: true,  phase: 1.7, role: 'ranged' },
  { id: 'blue_knight', type: 'espadachin', team: 'blue', baseX: 147, groundY: 88, drawSize: 88, flipX: false, phase: 0.0, role: 'melee'  },
  { id: 'red_knight',  type: 'espadachin', team: 'red',  baseX: 205, groundY: 88, drawSize: 88, flipX: true,  phase: 2.3, role: 'melee'  }
].map((f) => ({
  ...f,
  spec: getUnitSheetSpec(f.type, f.team),
  guardSpec: f.role === 'melee' ? getUnitSheetSpec('escudero', f.team) : null
}));

const clashState = {
  autoTimer: 1.5,       // Primer choque pronto al abrir el menú
  beatIdx: 0,
  mode: 'both_clash',   // 'both_clash' | 'blue_strike' | 'red_strike' | 'combo'
  clashTimer: 0,
  clashDuration: 0.62,
  hitStopTimer: 0,      // Breve congelación (~55ms) al impactar espadas
  impact1Done: false,
  impact2Done: false,
  dustSpawned: false,
  ringLife: 0,
  ringX: CLASH_X,
  ringColor: '#fef08a',
  sparks: [],
  dust: [],
  arrows: []
};

export function triggerHomeClash(intense = false) {
  if (intense) {
    clashState.mode = 'combo';
    clashState.clashDuration = 1.05;
  } else {
    clashState.mode = IDLE_BEATS[clashState.beatIdx % IDLE_BEATS.length];
    clashState.beatIdx = (clashState.beatIdx + 1) % IDLE_BEATS.length;
    clashState.clashDuration = clashState.mode === 'both_clash' ? 0.62 : 0.66;
  }
  clashState.clashTimer = clashState.clashDuration;
  clashState.hitStopTimer = 0;
  clashState.impact1Done = false;
  clashState.impact2Done = false;
  clashState.dustSpawned = false;
  clashState.autoTimer = AUTO_CLASH_INTERVAL;
}

function spawnFootDust(x, y, pushDir) {
  for (let i = 0; i < 4; i++) {
    clashState.dust.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y - 1 + (Math.random() - 0.5) * 3,
      vx: -pushDir * (18 + Math.random() * 24) + (Math.random() - 0.5) * 10,
      vy: -12 - Math.random() * 18,
      size: 2.5 + Math.random() * 2,
      life: 0.26 + Math.random() * 0.14,
      maxLife: 0.4
    });
  }
}

function spawnArrows(mode) {
  if (mode === 'both_clash' || mode === 'combo') {
    clashState.arrows.push(
      { x: 96,  y: 66, vx: 215,  vy: -68, life: 0.45 },
      { x: 254, y: 66, vx: -215, vy: -68, life: 0.45 }
    );
  } else if (mode === 'blue_strike') {
    clashState.arrows.push({ x: 96, y: 66, vx: 225, vy: -72, life: 0.48 });
  } else if (mode === 'red_strike') {
    clashState.arrows.push({ x: 254, y: 66, vx: -225, vy: -72, life: 0.48 });
  }
}

function spawnClashImpact(impactX, intense, isGuardBlock = false) {
  clashState.ringLife = 1.0;
  clashState.ringX = impactX;
  clashState.ringColor = isGuardBlock ? '#bae6fd' : '#fef08a';
  clashState.hitStopTimer = intense ? 0.065 : 0.05;

  const count = intense ? 14 : (isGuardBlock ? 8 : 10);
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const speed = (intense ? 96 : 64) + Math.random() * 82;
    let color = i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#fef08a' : '#f59e0b');
    if (isGuardBlock && i % 2 === 1) color = '#7dd3fc';
    clashState.sparks.push({
      x: impactX + (Math.random() - 0.5) * 6,
      y: CLASH_Y + (Math.random() - 0.5) * 6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 28,
      size: intense && i % 3 === 0 ? 5 : 3.5,
      color,
      life: 0.34 + Math.random() * 0.22,
      maxLife: 0.56
    });
  }
}

function syncCanvasResolution(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(CANVAS_W * dpr);
  const targetH = Math.round(CANVAS_H * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  return dpr;
}

export function renderHomeClash(canvas, timeSec, dt) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = syncCanvasResolution(canvas);

  // Actualizar hit-stop y temporizadores de choque
  if (clashState.hitStopTimer > 0) {
    clashState.hitStopTimer = Math.max(0, clashState.hitStopTimer - dt);
  } else if (clashState.clashTimer > 0) {
    clashState.clashTimer = Math.max(0, clashState.clashTimer - dt);
    const progress = 1 - clashState.clashTimer / clashState.clashDuration;

    // Polvo en los pies al iniciar la embestida
    if (!clashState.dustSpawned && progress >= 0.08) {
      clashState.dustSpawned = true;
      if (clashState.mode === 'both_clash' || clashState.mode === 'combo') {
        spawnFootDust(147, 88, 1);
        spawnFootDust(205, 88, -1);
      } else if (clashState.mode === 'blue_strike') {
        spawnFootDust(147, 88, 1);
      } else if (clashState.mode === 'red_strike') {
        spawnFootDust(205, 88, -1);
      }
    }

    if (clashState.mode === 'combo') {
      if (!clashState.impact1Done && progress >= 0.22) {
        clashState.impact1Done = true;
        spawnClashImpact(CLASH_X, false, false);
        spawnArrows('both_clash');
      }
      if (!clashState.impact2Done && progress >= 0.66) {
        clashState.impact2Done = true;
        spawnFootDust(152, 88, 1);
        spawnFootDust(200, 88, -1);
        spawnClashImpact(CLASH_X, true, false);
        spawnArrows('both_clash');
      }
    } else if (!clashState.impact1Done && progress >= 0.36) {
      clashState.impact1Done = true;
      if (clashState.mode === 'blue_strike') {
        spawnClashImpact(CLASH_X + 12, false, true);
        spawnFootDust(207, 88, 1);
      } else if (clashState.mode === 'red_strike') {
        spawnClashImpact(CLASH_X - 12, false, true);
        spawnFootDust(145, 88, -1);
      } else {
        spawnClashImpact(CLASH_X, false, false);
      }
      spawnArrows(clashState.mode);
    }
  } else {
    clashState.autoTimer -= dt;
    if (clashState.autoTimer <= 0) {
      triggerHomeClash(false);
    }
  }

  if (clashState.ringLife > 0) {
    clashState.ringLife = Math.max(0, clashState.ringLife - dt * 3.4);
  }

  // Actualizar polvo de pisadas
  for (let i = clashState.dust.length - 1; i >= 0; i--) {
    const d = clashState.dust[i];
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 45 * dt;
    d.life -= dt;
    if (d.life <= 0) clashState.dust.splice(i, 1);
  }

  // Actualizar chispas
  for (let i = clashState.sparks.length - 1; i >= 0; i--) {
    const p = clashState.sparks[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
    if (p.life <= 0) clashState.sparks.splice(i, 1);
  }

  // Actualizar flechas oficiales en vuelo
  for (let i = clashState.arrows.length - 1; i >= 0; i--) {
    const a = clashState.arrows[i];
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.vy += 195 * dt;
    a.life -= dt;
    if (a.life <= 0 || a.x < 70 || a.x > 280) clashState.arrows.splice(i, 1);
  }

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.imageSmoothingEnabled = false;

  const isClashing = clashState.clashTimer > 0;
  const clashProgress = isClashing ? 1 - clashState.clashTimer / clashState.clashDuration : 0;

  // Calcular desplazamiento y pose de cada luchador según el beat activo
  function getFighterPose(f) {
    const dir = f.flipX ? -1 : 1;
    const { spec, guardSpec } = f;
    if (!spec) return null;

    let clip = spec.idle;
    let frameIdx = Math.floor(timeSec * 8.5 + f.phase) % spec.idle.frames;
    let offsetX = 0;

    if (!isClashing) {
      return { spec, clip, frameIdx, offsetX };
    }

    const mode = clashState.mode;

    if (f.role === 'ranged') {
      const fires =
        mode === 'both_clash' ||
        mode === 'combo' ||
        (mode === 'blue_strike' && f.team === 'blue') ||
        (mode === 'red_strike' && f.team === 'red');
      if (fires) {
        const subP = mode === 'combo' ? (clashProgress * 2) % 1 : clashProgress;
        clip = spec.attack;
        frameIdx = Math.min(clip.frames - 1, Math.floor(subP * clip.frames));
      }
      return { spec, clip, frameIdx, offsetX };
    }

    // Guerreros cuerpo a cuerpo
    if (mode === 'combo') {
      const hit2 = clashProgress >= 0.48;
      const subP = hit2 ? (clashProgress - 0.48) / 0.52 : clashProgress / 0.48;
      const lunge = Math.sin(Math.min(1, subP / 0.78) * Math.PI);
      offsetX = dir * lunge * (hit2 ? 14 : 10);
      clip = hit2 && guardSpec ? guardSpec.attack : spec.attack;
      frameIdx = Math.min(clip.frames - 1, Math.floor(subP * clip.frames));
    } else if (mode === 'both_clash') {
      const lunge = Math.sin(Math.min(1, clashProgress / 0.72) * Math.PI);
      offsetX = dir * lunge * 11;
      clip = spec.attack;
      frameIdx = Math.min(clip.frames - 1, Math.floor(clashProgress * clip.frames));
    } else {
      const isAttacker =
        (mode === 'blue_strike' && f.team === 'blue') ||
        (mode === 'red_strike' && f.team === 'red');
      if (isAttacker) {
        const lunge = Math.sin(Math.min(1, clashProgress / 0.76) * Math.PI);
        offsetX = dir * lunge * 16;
        clip = guardSpec ? guardSpec.attack : spec.attack;
        frameIdx = Math.min(clip.frames - 1, Math.floor(clashProgress * clip.frames));
      } else {
        // El defensor alza el escudo oficial (warrior_guard.png) y retrocede levemente al bloquear
        const recoilP = Math.max(0, (clashProgress - 0.34) / 0.55);
        const recoil = recoilP > 0 && recoilP < 1 ? Math.sin(recoilP * Math.PI) : 0;
        offsetX = -dir * recoil * 5;
        clip = guardSpec ? guardSpec.idle : spec.idle;
        frameIdx = Math.min(clip.frames - 1, Math.floor(clashProgress * clip.frames));
      }
    }

    return { spec, clip, frameIdx, offsetX };
  }

  const poses = FIGHTERS.map((f) => ({ f, pose: getFighterPose(f) }));

  // 1. Sombras suaves en la base (alineadas al filo superior de la espada)
  for (const { f, pose } of poses) {
    const x = f.baseX + (pose ? pose.offsetX : 0);
    ctx.fillStyle = 'rgba(10, 18, 24, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x, f.groundY + 1, f.role === 'melee' ? 16 : 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Polvo pixel-art en los pies al embestir o bloquear
  for (const d of clashState.dust) {
    const alpha = Math.max(0, Math.min(1, d.life / d.maxLife)) * 0.72;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#efe2be';
    ctx.fillRect(Math.round(d.x - d.size / 2), Math.round(d.y - d.size / 2), Math.ceil(d.size), Math.ceil(d.size));
    ctx.restore();
  }

  // 3. Dibujar los 4 guerreros animados con sus spritesheets reales
  for (const { f, pose } of poses) {
    if (!pose) continue;
    const img = getSprite(pose.clip.src);
    if (!img) continue;

    const drawX = f.baseX + pose.offsetX;
    const drawY = f.groundY - 14;

    ctx.save();
    drawSpriteFrame(ctx, img, pose.frameIdx, pose.spec.frameSize, drawX, drawY, f.drawSize, f.drawSize, f.flipX);

    // Breve destello metálico sobre los caballeros justo al chocar espadas o bloquear
    if (f.role === 'melee' && clashState.ringLife > 0.45) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (clashState.ringLife - 0.45) * 0.72;
      drawSpriteFrame(ctx, img, pose.frameIdx, pose.spec.frameSize, drawX, drawY, f.drawSize, f.drawSize, f.flipX);
    }
    ctx.restore();
  }

  // 4. Flechas oficiales Tiny Swords en vuelo
  const arrowImg = getSprite(FX_SPRITES.arrow);
  for (const a of clashState.arrows) {
    const ang = Math.atan2(a.vy, a.vx);
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(ang);
    if (arrowImg) {
      ctx.drawImage(arrowImg, -14, -14, 28, 28);
    } else {
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Destello de impacto (estrella + onda)
  if (clashState.ringLife > 0) {
    const intense = clashState.mode === 'combo' && clashState.impact2Done;
    const t = 1 - clashState.ringLife;
    const radius = 6 + t * (intense ? 26 : 19);

    ctx.save();
    ctx.strokeStyle = clashState.ringColor;
    ctx.globalAlpha = clashState.ringLife * 0.85;
    ctx.lineWidth = 2.5 * clashState.ringLife;
    ctx.beginPath();
    ctx.arc(clashState.ringX, CLASH_Y, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Estrella de 4 puntas estilo pixel/cómic
    const starScale = (intense ? 15 : 11) * clashState.ringLife;
    ctx.translate(clashState.ringX, CLASH_Y);
    ctx.globalAlpha = clashState.ringLife;
    ctx.fillStyle = '#fffde8';
    ctx.beginPath();
    ctx.moveTo(0, -starScale);
    ctx.lineTo(starScale * 0.24, -starScale * 0.24);
    ctx.lineTo(starScale, 0);
    ctx.lineTo(starScale * 0.24, starScale * 0.24);
    ctx.lineTo(0, starScale);
    ctx.lineTo(-starScale * 0.24, starScale * 0.24);
    ctx.lineTo(-starScale, 0);
    ctx.lineTo(-starScale * 0.24, -starScale * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 6. Chispas pixel-art volando desde el choque
  for (const p of clashState.sparks) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.life * 7);
    ctx.fillStyle = '#1d140c';
    ctx.fillRect(-p.size / 2 - 1, -p.size / 2 - 1, p.size + 2, p.size + 2);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
    ctx.restore();
  }

  ctx.restore();
}
