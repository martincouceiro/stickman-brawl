// =========================================================================
// CARGADOR DE SPRITESHEETS TINY SWORDS (ANIMACIONES, EDIFICIOS, TERRENO Y FX)
// =========================================================================

const IMAGE_CACHE = new Map();
let spriteLoadVersion = 0;

function loadImage(src) {
  if (IMAGE_CACHE.has(src)) return IMAGE_CACHE.get(src);
  const img = new Image();
  img.src = src;
  const entry = { img, loaded: false, failed: false };
  img.onload = () => {
    entry.loaded = true;
    spriteLoadVersion++;
  };
  img.onerror = () => { entry.failed = true; };
  IMAGE_CACHE.set(src, entry);
  return entry;
}

export function getSpriteLoadVersion() {
  return spriteLoadVersion;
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
  black_castle: './assets/buildings/black_castle.png',
  blue_house1: './assets/buildings/blue_house1.png',
  blue_house2: './assets/buildings/blue_house2.png',
  blue_house3: './assets/buildings/blue_house3.png',
  blue_barracks: './assets/buildings/blue_barracks.png',
  blue_archery: './assets/buildings/blue_archery.png',
  blue_monastery: './assets/buildings/blue_monastery.png'
};

export const PAWN_WORK_SPRITES = {
  hammer: './assets/units/blue/pawn_hammer.png',   // 576x192 (3 frames)
  axe: './assets/units/blue/pawn_axe.png',         // 1152x192 (6 frames)
  pickaxe: './assets/units/blue/pawn_pickaxe.png'  // 1152x192 (6 frames)
};

export const TERRAIN_SPRITES = {
  bush1: './assets/terrain/bush1.png', // 1024x128 (8 frames de 128)
  bush2: './assets/terrain/bush2.png', // 1024x128 (8 frames de 128)
  bush3: './assets/terrain/bush3.png', // 1024x128 (8 frames de 128)
  trees: [
    './assets/terrain/tree1.png',      // 1536x256 (8 frames de 192x256)
    './assets/terrain/tree2.png'       // 1536x256 (8 frames de 192x256)
  ],
  rocks: [
    './assets/terrain/rock1.png',
    './assets/terrain/rock2.png',
    './assets/terrain/rock3.png',
    './assets/terrain/rock4.png'
  ],
  waterRocks: [
    './assets/terrain/water_rock1.png', // 1024x64 (16 frames de 64)
    './assets/terrain/water_rock2.png',
    './assets/terrain/water_rock3.png'
  ],
  clouds: [
    './assets/terrain/cloud1.png',      // 576x256
    './assets/terrain/cloud2.png',
    './assets/terrain/cloud3.png'
  ],
  tilemaps: {
    pradera: './assets/terrain/tilemap_1.png', // 576x384 (9x6 tiles de 64)
    puentes: './assets/terrain/tilemap_2.png',
    bosque: './assets/terrain/tilemap_3.png',
    colina: './assets/terrain/tilemap_4.png',
    ruinas: './assets/terrain/tilemap_5.png'
  },
  waterFoam: './assets/terrain/water_foam.png',   // 3072x192 (16 frames de 192)
  waterBg: './assets/terrain/water_bg.png',       // 64x64
  rubberDuck: './assets/terrain/rubber_duck.png', // 96x32 (3 frames de 32)
  goldStone: './assets/terrain/gold_stone.png',   // 128x128
  woodPile: './assets/terrain/wood_pile.png',     // 64x64
  sheepIdle: './assets/terrain/sheep_idle.png',   // 768x128 (6 frames de 128)
  ruinWall: './assets/terrain/ruin_wall.png',     // 160x112
  mudPuddle: './assets/terrain/mud_puddle.png'    // 192x128
};

export const FX_SPRITES = {
  arrow: './assets/fx/arrow.png',             // 64x64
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
        idle: { src: `./assets/units/${t}/wizard_idle.png`, frames: 6 },
        run: { src: `./assets/units/${t}/wizard_run.png`, frames: 4 },
        attack: { src: `./assets/units/${t}/wizard_attack.png`, frames: 11 }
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
    case 'goblin':
      return {
        frameSize: 192,
        drawSize: 44,
        idle: { src: './assets/units/enemies/goblin_idle.png', frames: 4 },
        run: { src: './assets/units/enemies/goblin_run6.png', frames: 6 },
        attack: { src: './assets/units/enemies/goblin_attack4.png', frames: 4 }
      };
    case 'esqueleto':
      return {
        frameSize: 192,
        drawSize: 50,
        idle: { src: './assets/units/enemies/skeleton_idle.png', frames: 4 },
        run: { src: './assets/units/enemies/skeleton_run6.png', frames: 6 },
        attack: { src: './assets/units/enemies/skeleton_attack4.png', frames: 4 }
      };
    case 'ogro':
      return {
        frameSize: 192,
        drawSize: 68,
        idle: { src: './assets/units/enemies/ogre_idle.png', frames: 4 },
        run: { src: './assets/units/enemies/ogre_run6.png', frames: 6 },
        attack: { src: './assets/units/enemies/ogre_attack4.png', frames: 4 }
      };
    default:
      return null;
  }
}

export function preloadAllSprites() {
  Object.values(BUILDING_SPRITES).forEach(loadImage);
  Object.values(PAWN_WORK_SPRITES).forEach(loadImage);
  loadImage(TERRAIN_SPRITES.bush1);
  loadImage(TERRAIN_SPRITES.bush2);
  loadImage(TERRAIN_SPRITES.bush3);
  TERRAIN_SPRITES.trees.forEach(loadImage);
  TERRAIN_SPRITES.rocks.forEach(loadImage);
  TERRAIN_SPRITES.waterRocks.forEach(loadImage);
  TERRAIN_SPRITES.clouds.forEach(loadImage);
  Object.values(TERRAIN_SPRITES.tilemaps).forEach(loadImage);
  loadImage(TERRAIN_SPRITES.waterFoam);
  loadImage(TERRAIN_SPRITES.waterBg);
  loadImage(TERRAIN_SPRITES.rubberDuck);
  loadImage(TERRAIN_SPRITES.goldStone);
  loadImage(TERRAIN_SPRITES.woodPile);
  loadImage(TERRAIN_SPRITES.sheepIdle);
  loadImage(TERRAIN_SPRITES.ruinWall);
  loadImage(TERRAIN_SPRITES.mudPuddle);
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
  ['goblin', 'esqueleto', 'ogro'].forEach((enemyId) => {
    const spec = getUnitSheetSpec(enemyId, 'red');
    if (spec) {
      loadImage(spec.idle.src);
      loadImage(spec.run.src);
      loadImage(spec.attack.src);
    }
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
