import { GAME_CONFIG } from '../../config/gameConfig';
import { GameWorldState } from '../../types/game';
import { spawnExplorationEnemies } from './enemySystem';
import { generateRandomizedLoot } from './lootSystem';

/**
 * Creates a completely fresh roguelike run state.
 * Resets all run-specific state (position, stats, randomized loot, enemies, boss)
 * while preserving persistent PlayerIdentity and GameSettings outside the world state.
 */
export function createFreshRunState(): GameWorldState {
  let nextEntityId = 1;

  const spacecraft = { ...GAME_CONFIG.SPACECRAFT_POS };

  const enemySpawn = spawnExplorationEnemies(spacecraft, nextEntityId);
  nextEntityId = enemySpawn.nextEntityId;

  const lootSpawn = generateRandomizedLoot(spacecraft, enemySpawn.enemies, nextEntityId);
  nextEntityId = lootSpawn.nextEntityId;

  return {
    phase: 'EXPLORATION',
    activeBossType: 'NONE',
    pendingBossType: 'NONE',
    briefingsShown: {
      OCTA_842: false,
      BB_55: false,
      FINAL_BOSS: false,
    },
    octaDefeated: false,
    bb55Defeated: false,
    finalBossDefeated: false,
    deathCause: null,
    player: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: GAME_CONFIG.PLAYER_RADIUS_M,
      aimAngle: 0,
      health: GAME_CONFIG.INITIAL_HEALTH,
      maxHealth: GAME_CONFIG.MAX_HEALTH,
      oxygen: GAME_CONFIG.INITIAL_OXYGEN,
      maxOxygen: GAME_CONFIG.MAX_OXYGEN,
      oxygenTickAccumulator: 0,
      ammo: GAME_CONFIG.INITIAL_AMMO,
      fireCooldown: 0,
      contactDamageCooldown: 0,
      invulnerableFlashTimer: 0,
      recoilFlashTimer: 0,
    },
    spacecraft,
    bullets: [],
    enemies: enemySpawn.enemies,
    asteroids: [],
    energyStrikes: [],
    energyStrikeSpawnTimer: 0,
    loot: lootSpawn.items,
    boss: {
      name: GAME_CONFIG.BOSS_NAME,
      active: false,
      x: 0,
      y: 0,
      baseY: 0,
      radius: GAME_CONFIG.BOSS_RADIUS_M,
      hp: GAME_CONFIG.BOSS_MAX_HP,
      maxHp: GAME_CONFIG.BOSS_MAX_HP,
      tentacleTimer: 0,
      bubbleTimer: 0,
      triggeredThresholds: [],
      tentacles: [],
      bubbles: [],
      hitFlashTimer: 0,
      swayPhase: 0,
    },
    bb55: {
      name: GAME_CONFIG.BB55_NAME,
      active: false,
      hp: GAME_CONFIG.BB55_MAX_HP,
      maxHp: GAME_CONFIG.BB55_MAX_HP,
      cloneTimer: 0,
      cloningPhase: 'IDLE',
      cloningElapsed: 0,
      entities: [],
      cloneCycleCount: 0,
    },
    finalBoss: {
      active: false,
      hp: GAME_CONFIG.FINAL_BOSS_MAX_HP,
      maxHp: GAME_CONFIG.FINAL_BOSS_MAX_HP,
      headX: 0,
      headY: 0,
      headRadius: GAME_CONFIG.FINAL_BOSS_HEAD_RADIUS_M,
      entranceCorner: 'TOP_LEFT',
      entranceElapsed: 0,
      entranceDuration: GAME_CONFIG.FINAL_BOSS_ENTRANCE_DURATION_SEC,
      isCentered: false,
      segments: [],
      attackTimer: 0,
      nextAttackInterval: GAME_CONFIG.FINAL_BOSS_ATTACK_MIN_INTERVAL_SEC,
      lastAttackType: null,
      consecutiveAttackCount: 0,
      activeLaser: null,
      spikes: [],
      spikeFlashTimer: 0,
      hitFlashTimer: 0,
      slitherPhase: 0,
    },
    arena: null,
    camera: {
      mode: 'EXPLORATION',
      x: 0,
      y: 0,
      pixelsPerMeter: GAME_CONFIG.EXPLORATION_PIXELS_PER_METER,
      shakeTimer: 0,
      shakeIntensity: 0,
    },
    particles: [],
    notices: [],
    stats: {
      elapsedTime: 0,
      shotsFired: 0,
      lootCollected: 0,
      enemiesDefeated: 0,
      bubblesDestroyed: 0,
      maxDistanceMeters: 0,
    },
    transitionTimer: 0,
    nextEntityId,
  };
}
