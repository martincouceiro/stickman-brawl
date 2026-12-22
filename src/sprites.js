// =========================================================================
// CARGADOR DE SPRITESHEETS TINY SWORDS (ANIMACIONES, EDIFICIOS, TERRENO Y FX)
// =========================================================================

const IMAGE_CACHE = new Map();

function loadImage(src) {
  if (IMAGE_CACHE.has(src)) return IMAGE_CACHE.get(src);
  const img = new Image();
  img.src = src;
  const entry = { img, loaded: false, failed: false };
  img.onload = () => { entry.loaded = true; };
  img.onerror = () => { entry.failed = true; };
  IMAGE_CACHE.set(src, entry);
  return entry;
}

export function getSprite(src) {
  const entry = IMAGE_CACHE.get(src);
  if (!entry || !entry.loaded) return null;
  return entry.img;
}

export const BUILDING_SPRITES = {
  blue_tower: './assets/buildings/blue_tower.png',
  red_tower: './assets/buildings/red_tower.png',
  blue_castle: './assets/buildings/blue_castle.png',
  red_castle: './assets/buildings/red_castle.png',
  black_castle: './assets/buildings/black_castle.png'
};

export const TERRAIN_SPRITES = {
  bush1: './assets/terrain/bush1.png', // 1024x128 (8 frames de 128)
  bush2: './assets/terrain/bush2.png', // 1024x128 (8 frames de 128)
  rocks: [
    './assets/terrain/rock1.png',
    './assets/terrain/rock2.png',
    './assets/terrain/rock3.png',
    './assets/terrain/rock4.png'
  ]
};

export const FX_SPRITES = {
  arrow: './assets/fx/arrow.png',             // 64x64
  dust: './assets/fx/dust.png',               // 512x64 (8 frames de 64)
  explosion: './assets/fx/explosion.png',     // 1536x192 (8 frames de 192)
  healEffect: './assets/fx/heal_effect.png'   // 2112x192 (11 frames de 192)
};

// Mapeo de las 7 clases a los spritesheets de Tiny Swords
export function getUnitSheetSpec(typeId, team) {
  const t = team === 'red' ? 'red' : 'blue';
  switch (typeId) {
    case 'espadachin':
      return {
        frameSize: 192,
        drawSize: 74,
        idle: { src: `./assets/units/${t}/warrior_idle.png`, frames: 8 },
        run: { src: `./assets/units/${t}/warrior_run.png`, frames: 6 },
        attack: { src: `./assets/units/${t}/warrior_attack1.png`, frames: 4 }
      };
    case 'escudero':
      return {
        frameSize: 192,
        drawSize: 80,
        idle: { src: `./assets/units/${t}/warrior_guard.png`, frames: 6 },
        run: { src: `./assets/units/${t}/warrior_run.png`, frames: 6 },
        attack: { src: `./assets/units/${t}/warrior_attack2.png`, frames: 4 }
      };
    case 'lancero':
      return {
        frameSize: 320,
        drawSize: 112,
        idle: { src: `./assets/units/${t}/lancer_idle.png`, frames: 12 },
        run: { src: `./assets/units/${t}/lancer_run.png`, frames: 6 },
        attack: { src: `./assets/units/${t}/lancer_attack.png`, frames: 3 }
      };
    case 'arquero':
      return {
        frameSize: 192,
        drawSize: 72,
        idle: { src: `./assets/units/${t}/archer_idle.png`, frames: 6 },
        run: { src: `./assets/units/${t}/archer_run.png`, frames: 4 },
        attack: { src: `./assets/units/${t}/archer_shoot.png`, frames: 8 }
      };
    case 'mago':
      return {
        frameSize: 192,
        drawSize: 76,
        idle: { src: './assets/units/purple/monk_idle.png', frames: 6 },
        run: { src: './assets/units/purple/monk_run.png', frames: 4 },
        attack: { src: './assets/units/purple/monk_heal.png', frames: 11 }
      };
    case 'asesino':
      return {
        frameSize: 192,
        drawSize: 70,
        idle: { src: `./assets/units/${t}/pawn_knife_idle.png`, frames: 8 },
        run: { src: `./assets/units/${t}/pawn_knife_run.png`, frames: 6 },
        attack: { src: `./assets/units/${t}/pawn_knife_attack.png`, frames: 4 }
      };
    case 'curandero':
      return {
        frameSize: 192,
        drawSize: 74,
        idle: { src: `./assets/units/${t}/monk_idle.png`, frames: 6 },
        run: { src: `./assets/units/${t}/monk_run.png`, frames: 4 },
        attack: { src: `./assets/units/${t}/monk_heal.png`, frames: 11 }
      };
    default:
      return null;
  }
}

export function preloadAllSprites() {
  Object.values(BUILDING_SPRITES).forEach(loadImage);
  loadImage(TERRAIN_SPRITES.bush1);
  loadImage(TERRAIN_SPRITES.bush2);
  TERRAIN_SPRITES.rocks.forEach(loadImage);
  Object.values(FX_SPRITES).forEach(loadImage);

  const unitTypes = ['espadachin', 'escudero', 'lancero', 'arquero', 'mago', 'asesino', 'curandero'];
  unitTypes.forEach((typeId) => {
    ['blue', 'red'].forEach((team) => {
      const spec = getUnitSheetSpec(typeId, team);
      if (spec) {
        loadImage(spec.idle.src);
        loadImage(spec.run.src);
        loadImage(spec.attack.src);
      }
    });
  });
}

export function drawSpriteFrame(ctx, img, frameIndex, frameSize, dx, dy, drawW, drawH, flipX = false) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(dx, dy);
  if (flipX) ctx.scale(-1, 1);
  ctx.drawImage(
    img,
    frameIndex * frameSize,
    0,
    frameSize,
    frameSize,
    -drawW / 2,
    -drawH / 2,
    drawW,
    drawH
  );
  ctx.restore();
}
