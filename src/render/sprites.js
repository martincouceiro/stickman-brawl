// =========================================================================
// TINY SWORDS SPRITESHEET LOADER (ANIMATIONS, BUILDINGS, TERRAIN & FX)
// =========================================================================

const IMAGE_CACHE = new Map();
let spriteLoadVersion = 0;

function loadImage(src) {
  if (IMAGE_CACHE.has(src)) return IMAGE_CACHE.get(src);
  const img = new Image();
  const entry = { img, loaded: false, failed: false, promise: null };
  entry.promise = new Promise((resolve) => {
    img.onload = () => {
      entry.loaded = true;
      spriteLoadVersion++;
      resolve(entry);
    };
    img.onerror = () => {
      entry.failed = true;
      resolve(entry);
    };
  });
  img.src = src;
  IMAGE_CACHE.set(src, entry);
  return entry;
}

export function whenHomeSpritesReady(timeoutMs = 1400) {
  const essential = [
    TERRAIN_SPRITES.tilemaps.pradera,
    TERRAIN_SPRITES.waterBg,
    TERRAIN_SPRITES.waterFoam,
    TERRAIN_SPRITES.bush1,
    TERRAIN_SPRITES.bush2,
    TERRAIN_SPRITES.sheepIdle,
    TERRAIN_SPRITES.rubberDuck,
    ...TERRAIN_SPRITES.trees,
    BUILDING_SPRITES.blue_castle,
    BUILDING_SPRITES.blue_house1,
    BUILDING_SPRITES.blue_monastery,
    './assets/units/blue/warrior_idle.png',
    './assets/units/red/warrior_idle.png',
    './assets/units/blue/archer_idle.png',
    './assets/units/red/archer_idle.png'
  ];
  const waits = essential.map((src) => {
    const entry = loadImage(src);
    return entry.loaded || entry.failed ? Promise.resolve(entry) : entry.promise;
  });
  return Promise.race([
    Promise.all(waits),
    new Promise((resolve) => setTimeout(resolve, timeoutMs))
  ]);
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
  black_tower: './assets/buildings/black_tower.png',
  black_barracks: './assets/buildings/black_barracks.png',
  black_archery: './assets/buildings/black_archery.png',
  black_monastery: './assets/buildings/black_monastery.png',
  black_house1: './assets/buildings/black_house1.png',
  black_house2: './assets/buildings/black_house2.png',
  black_house3: './assets/buildings/black_house3.png',
  blue_house1: './assets/buildings/blue_house1.png',
  blue_house2: './assets/buildings/blue_house2.png',
  blue_house3: './assets/buildings/blue_house3.png',
  blue_barracks: './assets/buildings/blue_barracks.png',
  blue_archery: './assets/buildings/blue_archery.png',
  blue_monastery: './assets/buildings/blue_monastery.png'
};

export const PAWN_WORK_SPRITES = {
  hammer: './assets/units/blue/pawn_hammer.png',       // 576x192 (3 frames)
  axe: './assets/units/blue/pawn_axe.png',             // 1152x192 (6 frames)
  pickaxe: './assets/units/blue/pawn_pickaxe.png',     // 1152x192 (6 frames)
  meatIdle: './assets/units/blue/pawn_meat_idle.png',  // 1536x192 (8 frames)
  meatRun: './assets/units/blue/pawn_meat_run.png'     // 1152x192 (6 frames)
};

export const TERRAIN_SPRITES = {
  bush1: './assets/terrain/bush1.png', // 1024x128 (8 frames of 128)
  bush2: './assets/terrain/bush2.png', // 1024x128 (8 frames of 128)
  bush3: './assets/terrain/bush3.png', // 1024x128 (8 frames of 128)
  bush4: './assets/terrain/bush4.png', // 1024x128 (8 frames of 128)
  trees: [
    './assets/terrain/tree1.png',      // 1536x256 (8 frames of 192x256)
    './assets/terrain/tree2.png',      // 1536x256 (8 frames of 192x256)
    './assets/terrain/tree3.png',      // 1536x192 (8 frames of 192x192)
    './assets/terrain/tree4.png'       // 1536x192 (8 frames of 192x192)
  ],
  stump1: './assets/terrain/stump1.png',
  stumps: [
    './assets/terrain/stump1.png',
    './assets/terrain/stump2.png',
    './assets/terrain/stump3.png',
    './assets/terrain/stump4.png'
  ],
  rocks: [
    './assets/terrain/rock1.png',
    './assets/terrain/rock2.png',
    './assets/terrain/rock3.png',
    './assets/terrain/rock4.png'
  ],
  waterRocks: [
    './assets/terrain/water_rock1.png', // 1024x64 (16 frames of 64)
    './assets/terrain/water_rock2.png',
    './assets/terrain/water_rock3.png',
    './assets/terrain/water_rock4.png'
  ],
  clouds: [
    './assets/terrain/cloud1.png',      // 576x256
    './assets/terrain/cloud2.png',
    './assets/terrain/cloud3.png'
  ],
  tilemaps: {
    pradera: './assets/terrain/tilemap_1.png', // 576x384 (9x6 tiles of 64)
    puentes: './assets/terrain/tilemap_2.png',
    bosque: './assets/terrain/tilemap_3.png',
    colina: './assets/terrain/tilemap_4.png',
    ruinas: './assets/terrain/tilemap_5.png'
  },
  waterFoam: './assets/terrain/water_foam.png',   // 3072x192 (16 frames of 192)
  waterBg: './assets/terrain/water_bg.png',       // 64x64
  rubberDuck: './assets/terrain/rubber_duck.png', // 96x32 (3 frames of 32)
  goldStone: './assets/terrain/gold_stone.png',   // 128x128
  goldStones: [
    './assets/terrain/gold_stone.png',
    './assets/terrain/gold_stone2.png',
    './assets/terrain/gold_stone3.png',
    './assets/terrain/gold_stone4.png',
    './assets/terrain/gold_stone5.png',
    './assets/terrain/gold_stone6.png'
  ],
  woodPile: './assets/terrain/wood_pile.png',     // 64x64
  meatResource: './assets/terrain/meat_resource.png', // 64x64
  sheepIdle: './assets/terrain/sheep_idle.png',   // 768x128 (6 frames of 128)
  sheepGrass: './assets/terrain/sheep_grass.png', // 1536x128 (12 frames of 128)
  ruinWall: './assets/terrain/ruin_wall.png',     // 160x112
  mudPuddle: './assets/terrain/mud_puddle.png',   // 192x128
  ribbonYellow: './assets/ui/frames/ts_ribbon_yellow.png' // 258x98 (3-slice: 97 | 64 | 97)
};

export const FX_SPRITES = {
  arrow: './assets/fx/arrow.png',             // 64x64
  explosion: './assets/fx/explosion.png',     // 1536x192 (8 frames of 192)
  healEffect: './assets/fx/heal_effect.png'   // 2112x192 (11 frames of 192)
};

// Mapping of the 7 unit classes to Tiny Swords spritesheets
export function getUnitSheetSpec(typeId, team) {
  const t = team === 'red' ? 'red' : (team === 'black' ? 'black' : 'blue');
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
        idle: { src: t === 'black' ? './assets/units/black/monk_idle.png' : `./assets/units/${t}/wizard_idle.png`, frames: 6 },
        run: { src: t === 'black' ? './assets/units/black/monk_run.png' : `./assets/units/${t}/wizard_run.png`, frames: 4 },
        attack: { src: t === 'black' ? './assets/units/black/monk_heal.png' : `./assets/units/${t}/wizard_attack.png`, frames: 11 }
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
  Object.values(PAWN_WORK_SPRITES).forEach(loadImage);
  loadImage(TERRAIN_SPRITES.bush1);
  loadImage(TERRAIN_SPRITES.bush2);
  loadImage(TERRAIN_SPRITES.bush3);
  loadImage(TERRAIN_SPRITES.bush4);
  TERRAIN_SPRITES.stumps.forEach(loadImage);
  TERRAIN_SPRITES.trees.forEach(loadImage);
  TERRAIN_SPRITES.rocks.forEach(loadImage);
  TERRAIN_SPRITES.waterRocks.forEach(loadImage);
  TERRAIN_SPRITES.clouds.forEach(loadImage);
  Object.values(TERRAIN_SPRITES.tilemaps).forEach(loadImage);
  loadImage(TERRAIN_SPRITES.waterFoam);
  loadImage(TERRAIN_SPRITES.waterBg);
  loadImage(TERRAIN_SPRITES.rubberDuck);
  TERRAIN_SPRITES.goldStones.forEach(loadImage);
  loadImage(TERRAIN_SPRITES.woodPile);
  loadImage(TERRAIN_SPRITES.meatResource);
  loadImage(TERRAIN_SPRITES.sheepIdle);
  loadImage(TERRAIN_SPRITES.sheepGrass);
  loadImage(TERRAIN_SPRITES.ruinWall);
  loadImage(TERRAIN_SPRITES.mudPuddle);
  loadImage(TERRAIN_SPRITES.ribbonYellow);
  Object.values(FX_SPRITES).forEach(loadImage);

  const unitTypes = ['espadachin', 'escudero', 'lancero', 'arquero', 'mago', 'asesino', 'curandero'];
  unitTypes.forEach((typeId) => {
    ['blue', 'red', 'black'].forEach((team) => {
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
