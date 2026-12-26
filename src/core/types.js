// =========================================================================
// JSDOC TYPE DEFINITIONS (ZERO RUNTIME COST — IDE INTELLISENSE & @ts-check)
// =========================================================================

/** @typedef {'blue' | 'red'} Team */
/** @typedef {'prep' | 'battle' | 'ended'} GamePhase */
/** @typedef {'skirmish' | 'defense'} GameMode */
/** @typedef {'normal' | 'heroic' | 'iron'} ChallengeMode */
/** @typedef {'pradera' | 'puentes' | 'bosque' | 'colina' | 'ruinas'} MapKey */
/** @typedef {'espadachin' | 'escudero' | 'lancero' | 'arquero' | 'mago' | 'curandero' | 'asesino'} UnitTypeId */

/**
 * @typedef {Object} UnitDef
 * @property {UnitTypeId} id
 * @property {string} name
 * @property {number} cost
 * @property {number} hp
 * @property {number} dmg
 * @property {number} rate
 * @property {number} speed
 * @property {number} range
 * @property {number} w
 * @property {number} h
 * @property {string} icon
 * @property {string} desc
 * @property {UnitTypeId[]} synergiesWith
 */

/**
 * @typedef {Object} MapDef
 * @property {string} name
 * @property {string} icon
 * @property {string} legend
 * @property {Array<{x: number, y: number, r: number}>} rocks
 * @property {Array<{x: number, y: number, r: number}>} bushes
 * @property {Array<{x: number, y: number, rx: number, ry: number}>} [lakes]
 * @property {Array<{x: number, y: number, rx: number, ry: number}>} muds
 */

/**
 * @typedef {Object} Banner
 * @property {number} x
 * @property {number} y
 * @property {number} hp
 * @property {number} maxHp
 * @property {number} hitFlash
 */

/**
 * @typedef {Object} Unit
 * @property {number} id
 * @property {UnitTypeId} type
 * @property {Team} team
 * @property {number} x
 * @property {number} y
 * @property {number} homeX
 * @property {number} homeY
 * @property {number} hp
 * @property {number} maxHp
 * @property {number} dmg
 * @property {number} rate
 * @property {number} speed
 * @property {number} range
 * @property {number} attackTimer
 * @property {number} animPhase
 * @property {number} facing
 * @property {boolean} onHill
 * @property {string | null} [slotId]
 * @property {boolean} [isBoss]
 */

/**
 * @typedef {Object} DefenseState
 * @property {number} stageId
 * @property {ChallengeMode} challengeMode
 * @property {number} wave
 * @property {number} maxWaves
 * @property {number} waveTime
 * @property {Array<Object>} spawnQueue
 * @property {number} towerCooldown
 * @property {number} towerRate
 * @property {number} towerDmg
 * @property {number} towerRange
 * @property {number} troopHpMult
 * @property {number} troopDmgMult
 * @property {number} meleeHpMult
 * @property {number} archerDmgMult
 * @property {number} magicHealMult
 * @property {Record<string, number>} unitMults
 * @property {number} earnedStars
 * @property {number} earnedWarGold
 * @property {UnitTypeId | null} unlockedUnit
 * @property {boolean} awaitingPerk
 * @property {Array<Object>} perkChoices
 */

/**
 * @typedef {Object} GameState
 * @property {GamePhase} phase
 * @property {GameMode} gameMode
 * @property {MapKey} currentMap
 * @property {1 | 2} gameSpeed
 * @property {boolean} isPaused
 * @property {boolean} multiplayer
 * @property {{ blue: boolean, red: boolean }} ready
 * @property {UnitTypeId} selectedUnitType
 * @property {DefenseState} defense
 * @property {number} blueGold
 * @property {number} redGold
 * @property {number} aiSpawnTimer
 * @property {UnitTypeId | null} [aiNextUnit]
 * @property {{ red: Banner, blue: Banner }} banners
 * @property {Unit[]} units
 * @property {Array<Object>} projectiles
 * @property {Array<Object>} effects
 * @property {Array<Object>} particles
 * @property {Array<Object>} floatingTexts
 * @property {number} nextUnitId
 * @property {{ blue: Record<string, boolean>, red: Record<string, boolean> }} activeSynergies
 * @property {{ x: number, y: number, active: boolean }} pointerWorld
 * @property {number} screenShake
 * @property {number} animTime
 * @property {Array<{x: number, y: number, size: number, hasFlower: boolean, flowerColor: string}>} grassTufts
 * @property {{ tiles: Array<Object>, pebbles: Array<Object> }} mapDecor
 */

/**
 * @typedef {Object} StageWaveSpawn
 * @property {UnitTypeId} type
 * @property {number} count
 * @property {number} delay
 * @property {boolean} [isBoss]
 */

/**
 * @typedef {Object} StageWave
 * @property {string} title
 * @property {string} preview
 * @property {number} reward
 * @property {StageWaveSpawn[]} spawns
 */

/**
 * @typedef {Object} StageDef
 * @property {number} id
 * @property {number} act
 * @property {string} name
 * @property {MapKey} map
 * @property {number} startGold
 * @property {number} hpScale
 * @property {number} dmgScale
 * @property {boolean} isBossStage
 * @property {boolean} isSideStage
 * @property {number | null} requiresStage
 * @property {number[]} edges
 * @property {number} x
 * @property {number} y
 * @property {StageWave[]} waves
 */

/**
 * @typedef {Object} CampaignProgress
 * @property {Record<number, number>} stars
 * @property {Record<number, boolean>} heroic
 * @property {Record<number, boolean>} iron
 * @property {Record<string, number>} buildings
 * @property {Record<string, number>} unitUpgrades
 * @property {Record<string, number>} talents
 * @property {number} warGold
 */

/**
 * @typedef {Object} Viewport
 * @property {number} scale
 * @property {number} offsetX
 * @property {number} offsetY
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [dpr]
 */

export {};
