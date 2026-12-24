// =========================================================================
// ESCENA ANIMADA "BLUE VS. RED CLASH" SOBRE LA ESPADA DEL MENÚ PRINCIPAL
// =========================================================================
import { getSprite, getUnitSheetSpec, drawSpriteFrame } from './sprites.js';

const CANVAS_W = 344;
const CANVAS_H = 104;
const CLASH_X = 176;
const CLASH_Y = 58;
const AUTO_CLASH_INTERVAL = 4.6;

const FIGHTERS = [
  { id: 'blue_archer', type: 'arquero',    team: 'blue', baseX: 84,  groundY: 85, drawSize: 78, flipX: false, phase: 0.4, role: 'ranged' },
  { id: 'red_archer',  type: 'arquero',    team: 'red',  baseX: 266, groundY: 85, drawSize: 78, flipX: true,  phase: 1.7, role: 'ranged' },
  { id: 'blue_knight', type: 'espadachin', team: 'blue', baseX: 147, groundY: 88, drawSize: 88, flipX: false, phase: 0.0, role: 'melee'  },
  { id: 'red_knight',  type: 'espadachin', team: 'red',  baseX: 205, groundY: 88, drawSize: 88, flipX: true,  phase: 2.3, role: 'melee'  }
];

const clashState = {
  autoTimer: 1.4,       // Primer choque pronto al abrir el menú
  clashTimer: 0,        // >0 mientras dura la coreografía de ataque
  clashDuration: 0.62,
  impactDone: false,
  intense: false,
  ringLife: 0,
  sparks: [],
  arrows: []
};

export function triggerHomeClash(intense = false) {
  clashState.clashDuration = intense ? 0.68 : 0.6;
  clashState.clashTimer = clashState.clashDuration;
  clashState.impactDone = false;
  clashState.intense = intense;
  clashState.autoTimer = AUTO_CLASH_INTERVAL;
  clashState.arrows = [];
}

function spawnClashImpact(intense) {
  clashState.ringLife = 1.0;
  const count = intense ? 14 : 9;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const speed = (intense ? 95 : 65) + Math.random() * 85;
    clashState.sparks.push({
      x: CLASH_X + (Math.random() - 0.5) * 6,
      y: CLASH_Y + (Math.random() - 0.5) * 6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 28,
      size: intense && i % 3 === 0 ? 5 : 3.5,
      color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#fef08a' : '#f59e0b'),
      life: 0.34 + Math.random() * 0.22,
      maxLife: 0.56
    });
  }

  // Flechas cruzadas de ambos arqueros (azul y rojo)
  clashState.arrows.push(
    { x: 96,  y: 66, vx: 215,  vy: -68, fletch: '#38bdf8', life: 0.44 },
    { x: 254, y: 66, vx: -215, vy: -68, fletch: '#fb7185', life: 0.44 }
  );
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

  // Actualizar temporizadores de choque
  if (clashState.clashTimer > 0) {
    clashState.clashTimer = Math.max(0, clashState.clashTimer - dt);
    const progress = 1 - clashState.clashTimer / clashState.clashDuration;
    if (!clashState.impactDone && progress >= 0.34) {
      clashState.impactDone = true;
      spawnClashImpact(clashState.intense);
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

  // Actualizar chispas
  for (let i = clashState.sparks.length - 1; i >= 0; i--) {
    const p = clashState.sparks[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
    if (p.life <= 0) clashState.sparks.splice(i, 1);
  }

  // Actualizar flechas decorativas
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

  // Curva de embestida (sale rápido al centro y retrocede suave)
  const lungeCurve = isClashing
    ? Math.sin(Math.min(1, clashProgress / 0.72) * Math.PI)
    : 0;

  // 1. Sombras suaves en la base (alineadas al filo superior de la espada)
  for (const f of FIGHTERS) {
    const dir = f.flipX ? -1 : 1;
    const lunge = f.role === 'melee' ? dir * lungeCurve * (clashState.intense ? 13 : 10) : 0;
    const x = f.baseX + lunge;
    ctx.fillStyle = 'rgba(10, 18, 24, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x, f.groundY + 1, f.role === 'melee' ? 16 : 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Dibujar los 4 guerreros animados con sus spritesheets reales
  for (const f of FIGHTERS) {
    const spec = getUnitSheetSpec(f.type, f.team);
    if (!spec) continue;

    const dir = f.flipX ? -1 : 1;
    const lunge = f.role === 'melee' ? dir * lungeCurve * (clashState.intense ? 13 : 10) : 0;

    let clip = spec.idle;
    let frameIdx = Math.floor(timeSec * 8.5 + f.phase) % spec.idle.frames;

    if (isClashing) {
      clip = spec.attack;
      frameIdx = Math.min(clip.frames - 1, Math.floor(clashProgress * clip.frames));
    }

    const img = getSprite(clip.src);
    if (!img) continue;

    const drawX = f.baseX + lunge;
    const drawY = f.groundY - 14;

    ctx.save();
    drawSpriteFrame(ctx, img, frameIdx, spec.frameSize, drawX, drawY, f.drawSize, f.drawSize, f.flipX);

    // Breve destello metálico sobre los caballeros justo al chocar espadas
    if (f.role === 'melee' && clashState.ringLife > 0.45) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (clashState.ringLife - 0.45) * 0.75;
      drawSpriteFrame(ctx, img, frameIdx, spec.frameSize, drawX, drawY, f.drawSize, f.drawSize, f.flipX);
    }
    ctx.restore();
  }

  // 3. Flechas decorativas en vuelo
  for (const a of clashState.arrows) {
    const ang = Math.atan2(a.vy, a.vx);
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(ang);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(6, 0);
    ctx.stroke();
    ctx.fillStyle = a.fletch;
    ctx.fillRect(-8, -2, 3, 4);
    ctx.restore();
  }

  // 4. Destello central de choque de espadas (estrella + onda)
  if (clashState.ringLife > 0) {
    const t = 1 - clashState.ringLife;
    const radius = 6 + t * (clashState.intense ? 26 : 19);

    ctx.save();
    ctx.strokeStyle = `rgba(254, 240, 138, ${clashState.ringLife * 0.85})`;
    ctx.lineWidth = 2.5 * clashState.ringLife;
    ctx.beginPath();
    ctx.arc(CLASH_X, CLASH_Y, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Estrella de 4 puntas estilo pixel/cómic
    const starScale = (clashState.intense ? 15 : 11) * clashState.ringLife;
    ctx.translate(CLASH_X, CLASH_Y);
    ctx.fillStyle = `rgba(255, 253, 232, ${clashState.ringLife})`;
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

  // 5. Chispas pixel-art volando desde el choque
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
