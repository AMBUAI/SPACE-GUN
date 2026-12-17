import { GAME_CONFIG } from '../../config/gameConfig';
import { soundEngine } from '../../services/soundEffects';
import { ArenaBounds, GameWorldState } from '../../types/game';
import {
  circlesOverlap,
  pointToSegmentDistance,
  randomIntInclusive,
} from './collisionSystem';
import { spawnPostOctaAsteroids } from './asteroidSystem';
import { spawnBossMinion, spawnOuterSectorEnemies } from './enemySystem';
import { applyDamageToPlayer } from './vitalsSystem';

export function checkBossDistanceTrigger(
  world: GameWorldState
): 'NONE' | 'OCTA_842' | 'BB_55' | 'FINAL_BOSS' {
  const distanceFromOrigin = Math.hypot(world.player.x, world.player.y);
  world.stats.maxDistanceMeters = Math.max(world.stats.maxDistanceMeters, distanceFromOrigin);

  if (!world.octaDefeated && distanceFromOrigin >= GAME_CONFIG.BOSS_TRIGGER_DISTANCE_METERS) {
    return 'OCTA_842';
  }
  if (
    world.octaDefeated &&
    !world.bb55Defeated &&
    distanceFromOrigin >= GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS
  ) {
    return 'BB_55';
  }
  if (
    world.octaDefeated &&
    world.bb55Defeated &&
    !world.finalBossDefeated &&
    distanceFromOrigin >= GAME_CONFIG.FINAL_BOSS_TRIGGER_DISTANCE_METERS
  ) {
    return 'FINAL_BOSS';
  }
  return 'NONE';
}

/**
 * Transitions from exploration mode into the fixed-screen OCTA-842 boss arena.
 * Anchors the arena so the player stands in the lower section and OCTA-842 occupies the upper section.
 */
export function initializeBossEncounter(
  world: GameWorldState,
  skipTransitionMontage = false
): void {
  const width = GAME_CONFIG.ARENA_WIDTH_M;
  const height = GAME_CONFIG.ARENA_HEIGHT_M;

  // Position arena around player's arrival point so player starts cleanly in lower section
  const centerX = world.player.x;
  const centerY = world.player.y - height * 0.28;

  const arena: ArenaBounds = {
    left: centerX - width / 2,
    right: centerX + width / 2,
    top: centerY - height / 2,
    bottom: centerY + height / 2,
    centerX,
    centerY,
    width,
    height,
  };

  world.arena = arena;
  world.activeBossType = 'OCTA_842';
  world.pendingBossType = 'OCTA_842';
  const shouldShowBriefing = !skipTransitionMontage && !world.briefingsShown.OCTA_842;
  if (shouldShowBriefing) {
    world.briefingsShown.OCTA_842 = true;
  }
  world.phase = shouldShowBriefing ? 'BOSS_TRANSITION' : 'BOSS_ARENA';
  world.transitionTimer = GAME_CONFIG.BOSS_TRANSITION_DURATION_SEC;

  // Clear exploration clutter when entering the boss encounter
  world.enemies = [];
  world.bullets = [];
  world.asteroids = [];
  world.energyStrikes = [];

  // Ensure BB-55 and Final Boss states are inactive
  world.bb55.active = false;
  world.bb55.entities = [];
  world.finalBoss.active = false;
  world.finalBoss.activeLaser = null;

  // Dampen arrival velocity slightly for fair encounter start
  world.player.vx *= 0.25;
  world.player.vy *= 0.25;

  // Place OCTA-842 in upper section of the horizontal arena
  const bossY = arena.top + height * 0.21;
  world.boss = {
    name: GAME_CONFIG.BOSS_NAME,
    active: true,
    x: arena.centerX,
    y: bossY,
    baseY: bossY,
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
  };

  world.camera.mode = 'BOSS_ARENA';
  world.camera.x = arena.centerX;
  world.camera.y = arena.centerY;
}

/**
 * Exits OCTA-842's fixed arena back into open exploration so the pilot
 * can continue traveling to 5.5 km for BB-55.
 */
export function resumeExplorationAfterOcta(world: GameWorldState): void {
  world.octaDefeated = true;
  world.activeBossType = 'NONE';
  world.pendingBossType = 'NONE';
  world.boss.active = false;
  world.boss.tentacles = [];
  world.boss.bubbles = [];
  world.enemies = [];
  world.bullets = [];
  world.arena = null;
  world.phase = 'EXPLORATION';
  world.camera.mode = 'EXPLORATION';
  spawnOuterSectorEnemies(world);
  spawnPostOctaAsteroids(world);

  world.notices.push({
    id: world.nextEntityId++,
    x: world.player.x,
    y: world.player.y - 24,
    text: 'OCTA-842 DEFEATED · ASTEROID BELT AHEAD TO 5,500 m',
    color: '#38BDF8',
    life: 2.5,
    maxLife: 2.5,
  });
}

function triggerTentacleAttack(world: GameWorldState): void {
  const { boss, player } = world;
  const angleToPlayer = Math.atan2(player.y - boss.y, player.x - boss.x);
  // Constrain tentacle sweep generally downward in the tentacle area beneath OCTA-842
  const clampedCenterAngle = Math.max(Math.PI * 0.22, Math.min(Math.PI * 0.78, angleToPlayer));
  const offsets = [-0.34, 0, 0.34];

  for (const offset of offsets) {
    boss.tentacles.push({
      id: world.nextEntityId++,
      baseAngle: clampedCenterAngle + offset,
      targetAngle: clampedCenterAngle + offset,
      length: 0,
      maxReach: GAME_CONFIG.BOSS_TENTACLE_MAX_REACH_M,
      width: GAME_CONFIG.BOSS_TENTACLE_WIDTH_M,
      elapsed: 0,
      telegraphDuration: 0.55,
      extendDuration: 0.25,
      holdDuration: 0.45,
      retractDuration: 0.45,
      hasHitPlayer: false,
    });
  }
}

function triggerBubbleAttack(world: GameWorldState): void {
  const { boss, player } = world;
  const angleToPlayer = Math.atan2(player.y - boss.y, player.x - boss.x);
  const spreadStep = 0.22;
  const count = GAME_CONFIG.BOSS_BUBBLE_COUNT_PER_VOLLEY;
  const startOffset = -((count - 1) / 2) * spreadStep;

  for (let i = 0; i < count; i++) {
    const angle = angleToPlayer + startOffset + i * spreadStep;
    const spawnDist = boss.radius + 12;
    boss.bubbles.push({
      id: world.nextEntityId++,
      x: boss.x + Math.cos(angle) * spawnDist,
      y: boss.y + Math.sin(angle) * spawnDist,
      vx: Math.cos(angle) * GAME_CONFIG.BOSS_BUBBLE_SPEED_MPS,
      vy: Math.sin(angle) * GAME_CONFIG.BOSS_BUBBLE_SPEED_MPS,
      radius: GAME_CONFIG.BOSS_BUBBLE_RADIUS_M,
      wobblePhase: Math.random() * Math.PI * 2,
    });
  }
}

function checkMinionThresholds(world: GameWorldState): void {
  const { boss, arena } = world;
  if (!arena) return;

  const hpLost = boss.maxHp - boss.hp;
  for (const threshold of GAME_CONFIG.BOSS_MINION_HP_THRESHOLDS) {
    if (hpLost >= threshold && !boss.triggeredThresholds.includes(threshold)) {
      boss.triggeredThresholds.push(threshold);
      // Spawn 2 small octopuses in the middle area flanking the boss
      for (let i = 0; i < GAME_CONFIG.BOSS_MINIONS_PER_THRESHOLD; i++) {
        const side = i === 0 ? -1 : 1;
        const spawnX = Math.max(
          arena.left + 32,
          Math.min(arena.right - 32, boss.x + side * (55 + Math.random() * 45))
        );
        const spawnY = boss.y + boss.radius + 32 + Math.random() * 26;
        spawnBossMinion(world, spawnX, spawnY);
      }

      world.notices.push({
        id: world.nextEntityId++,
        x: boss.x,
        y: boss.y + boss.radius + 20,
        text: 'MINIONS DEPLOYED',
        color: '#FB7185',
        life: 1.0,
        maxLife: 1.0,
      });
    }
  }
}

function doesBulletHitOcta(
  bx: number,
  by: number,
  br: number,
  boss: GameWorldState['boss']
): boolean {
  // 1. Central armored core
  if (circlesOverlap(bx, by, br, boss.x, boss.y, boss.radius * 1.08)) {
    return true;
  }

  // 2. Wide coiled armored tentacles spread around & beneath OCTA-842
  const skirtDx = bx - boss.x;
  const skirtDy = by - (boss.y + boss.radius * 0.68);
  const rx = boss.radius * 1.9 + br;
  const ry = boss.radius * 1.58 + br;
  if ((skirtDx * skirtDx) / (rx * rx) + (skirtDy * skirtDy) / (ry * ry) <= 1) {
    return true;
  }

  // Upper side curling tentacle shoulders
  if (
    circlesOverlap(bx, by, br, boss.x - boss.radius * 1.4, boss.y - boss.radius * 0.2, boss.radius * 0.72) ||
    circlesOverlap(bx, by, br, boss.x + boss.radius * 1.4, boss.y - boss.radius * 0.2, boss.radius * 0.72)
  ) {
    return true;
  }

  // 3. Active extended attacking tentacles (after telegraph warning)
  for (const tentacle of boss.tentacles) {
    if (tentacle.elapsed < tentacle.telegraphDuration || tentacle.length <= 4) {
      continue;
    }
    const startX = boss.x + Math.cos(tentacle.baseAngle) * (boss.radius * 0.7);
    const startY = boss.y + Math.sin(tentacle.baseAngle) * (boss.radius * 0.7);
    const endX = startX + Math.cos(tentacle.targetAngle) * tentacle.length;
    const endY = startY + Math.sin(tentacle.targetAngle) * tentacle.length;
    if (
      pointToSegmentDistance(bx, by, startX, startY, endX, endY) <=
      br + tentacle.width * 0.58
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Updates OCTA-842 positioning, independent 5s tentacle & 10s bubble timers,
 * bubble collisions, and player bullet damage (bubbles absorb hits without hurting boss).
 */
export function updateBossArena(world: GameWorldState, dt: number): boolean {
  const { boss, player, arena } = world;
  if (!boss.active || !arena) return false;

  if (boss.hitFlashTimer > 0) {
    boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
  }

  // Keep OCTA-842 gently swaying within the upper section — never chasing the player
  boss.swayPhase += dt * 1.1;
  boss.x = arena.centerX + Math.sin(boss.swayPhase) * (arena.width * 0.22);
  boss.y = boss.baseY + Math.cos(boss.swayPhase * 1.7) * 6;

  // Independent 5-second Tentacle Attack timer
  boss.tentacleTimer += dt;
  if (boss.tentacleTimer >= GAME_CONFIG.BOSS_TENTACLE_INTERVAL_SEC) {
    boss.tentacleTimer -= GAME_CONFIG.BOSS_TENTACLE_INTERVAL_SEC;
    triggerTentacleAttack(world);
  }

  // Independent 10-second Bubble Attack timer
  boss.bubbleTimer += dt;
  if (boss.bubbleTimer >= GAME_CONFIG.BOSS_BUBBLE_INTERVAL_SEC) {
    boss.bubbleTimer -= GAME_CONFIG.BOSS_BUBBLE_INTERVAL_SEC;
    triggerBubbleAttack(world);
  }

  // Update active tentacles & check player contact
  const activeTentacles = [];
  for (const tentacle of boss.tentacles) {
    tentacle.elapsed += dt;
    const totalDuration =
      tentacle.telegraphDuration +
      tentacle.extendDuration +
      tentacle.holdDuration +
      tentacle.retractDuration;

    if (tentacle.elapsed >= totalDuration) {
      continue;
    }

    const t = tentacle.elapsed;
    if (t < tentacle.telegraphDuration) {
      tentacle.length = 12;
    } else if (t < tentacle.telegraphDuration + tentacle.extendDuration) {
      const p = (t - tentacle.telegraphDuration) / tentacle.extendDuration;
      tentacle.length = tentacle.maxReach * p;
    } else if (t < tentacle.telegraphDuration + tentacle.extendDuration + tentacle.holdDuration) {
      tentacle.length = tentacle.maxReach;
    } else {
      const p =
        (t - tentacle.telegraphDuration - tentacle.extendDuration - tentacle.holdDuration) /
        tentacle.retractDuration;
      tentacle.length = tentacle.maxReach * (1 - p);
    }

    // Damage only while extending/holding (not during telegraph warning)
    if (t >= tentacle.telegraphDuration && !tentacle.hasHitPlayer) {
      const startX = boss.x + Math.cos(tentacle.baseAngle) * (boss.radius * 0.7);
      const startY = boss.y + Math.sin(tentacle.baseAngle) * (boss.radius * 0.7);
      const endX = startX + Math.cos(tentacle.targetAngle) * tentacle.length;
      const endY = startY + Math.sin(tentacle.targetAngle) * tentacle.length;

      const distToSegment = pointToSegmentDistance(
        player.x,
        player.y,
        startX,
        startY,
        endX,
        endY
      );

      if (distToSegment <= player.radius + tentacle.width * 0.48) {
        tentacle.hasHitPlayer = true;
        applyDamageToPlayer(world, GAME_CONFIG.BOSS_TENTACLE_DAMAGE, true);
      }
    }

    activeTentacles.push(tentacle);
  }
  boss.tentacles = activeTentacles;

  // Update bubbles & check player bullet collisions FIRST (so destroying a bubble never hurts boss)
  const survivingBullets = [];
  for (const bullet of world.bullets) {
    let consumed = false;

    // 1. Check bubble hits (1 hit destroys bubble, does NOT damage OCTA-842)
    for (let i = 0; i < boss.bubbles.length; i++) {
      const bubble = boss.bubbles[i];
      if (circlesOverlap(bullet.x, bullet.y, bullet.radius, bubble.x, bubble.y, bubble.radius)) {
        consumed = true;
        world.stats.bubblesDestroyed += 1;
        soundEngine.playBubblePop();

        for (let p = 0; p < 10; p++) {
          const a = (Math.PI * 2 * p) / 10;
          world.particles.push({
            x: bubble.x,
            y: bubble.y,
            vx: Math.cos(a) * (48 + Math.random() * 25),
            vy: Math.sin(a) * (48 + Math.random() * 25),
            radius: 2.4,
            color: p % 2 === 0 ? '#38BDF8' : '#E879F9',
            alpha: 1,
            life: 0.34,
            maxLife: 0.34,
          });
        }
        boss.bubbles.splice(i, 1);
        break;
      }
    }

    // 2. Check direct hit on OCTA-842 core or tentacles (5 to 7 HP damage)
    if (!consumed && doesBulletHitOcta(bullet.x, bullet.y, bullet.radius, boss)) {
      consumed = true;
      const dmg = randomIntInclusive(
        GAME_CONFIG.PLAYER_BULLET_MIN_DAMAGE,
        GAME_CONFIG.PLAYER_BULLET_MAX_DAMAGE
      );
      boss.hp = Math.max(0, boss.hp - dmg);
      boss.hitFlashTimer = 0.1;
      soundEngine.playEnemyHit();

      world.notices.push({
        id: world.nextEntityId++,
        x: bullet.x,
        y: bullet.y - 10,
        text: `-${dmg}`,
        color: '#FDE047',
        life: 0.5,
        maxLife: 0.5,
      });

      for (let p = 0; p < 8; p++) {
        const a = Math.random() * Math.PI * 2;
        world.particles.push({
          x: bullet.x,
          y: bullet.y,
          vx: Math.cos(a) * (55 + Math.random() * 45),
          vy: Math.sin(a) * (55 + Math.random() * 45),
          radius: 2.4,
          color: p % 2 === 0 ? '#A855F7' : '#38BDF8',
          alpha: 1,
          life: 0.28,
          maxLife: 0.28,
        });
      }

      checkMinionThresholds(world);
    }

    if (!consumed) {
      survivingBullets.push(bullet);
    }
  }
  world.bullets = survivingBullets;

  // Update bubble movement & player contact
  const survivingBubbles = [];
  for (const bubble of boss.bubbles) {
    bubble.wobblePhase += dt * 4.5;
    // Slight homing drift or straight travel toward player's launch vector
    bubble.x += bubble.vx * dt;
    bubble.y += bubble.vy * dt;

    if (circlesOverlap(player.x, player.y, player.radius, bubble.x, bubble.y, bubble.radius)) {
      applyDamageToPlayer(world, GAME_CONFIG.BOSS_BUBBLE_DAMAGE, true);
      soundEngine.playBubblePop();
      continue;
    }

    if (
      bubble.x < arena.left - 30 ||
      bubble.x > arena.right + 30 ||
      bubble.y < arena.top - 30 ||
      bubble.y > arena.bottom + 30
    ) {
      continue;
    }

    survivingBubbles.push(bubble);
  }
  boss.bubbles = survivingBubbles;

  // Contact with boss body itself also damages player and pushes player slightly back
  if (circlesOverlap(player.x, player.y, player.radius, boss.x, boss.y, boss.radius)) {
    applyDamageToPlayer(world, GAME_CONFIG.BOSS_TENTACLE_DAMAGE, true);
    const dx = player.x - boss.x;
    const dy = player.y - boss.y;
    const dist = Math.max(0.01, Math.hypot(dx, dy));
    player.vx = (dx / dist) * 140;
    player.vy = (dy / dist) * 140;
  }

  return boss.hp <= 0;
}
