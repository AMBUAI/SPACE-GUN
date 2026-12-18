import { GAME_CONFIG } from '../../config/gameConfig';
import { soundEngine } from '../../services/soundEffects';
import {
  ArenaBounds,
  FinalBossAttackType,
  GameWorldState,
  SerpentSegment,
  SerpentSpikeProjectile,
} from '../../types/game';
import { circlesOverlap, pointToSegmentDistance, randomIntInclusive } from './collisionSystem';
import { applyDamageToPlayer } from './vitalsSystem';

function rollFinalBossAttackInterval(): number {
  const min = GAME_CONFIG.FINAL_BOSS_ATTACK_MIN_INTERVAL_SEC;
  const max = GAME_CONFIG.FINAL_BOSS_ATTACK_MAX_INTERVAL_SEC;
  return min + Math.random() * (max - min);
}

function chooseNextFinalBossAttack(
  lastAttack: FinalBossAttackType | null,
  consecutiveCount: number
): FinalBossAttackType {
  if (lastAttack === null) {
    return Math.random() < 0.5 ? 'LASER' : 'SPIKES';
  }
  if (lastAttack === 'LASER') {
    if (consecutiveCount >= 2) return 'SPIKES';
    return Math.random() < 0.35 ? 'LASER' : 'SPIKES';
  }
  // lastAttack === 'SPIKES' -> naturally produces 1, 2, or 3 spike volleys before switching back
  if (consecutiveCount >= 3) return 'LASER';
  if (consecutiveCount === 1) {
    return Math.random() < 0.58 ? 'SPIKES' : 'LASER';
  }
  return Math.random() < 0.45 ? 'SPIKES' : 'LASER';
}

function getCornerOrigin(
  arena: ArenaBounds,
  corner: 'TOP_LEFT' | 'TOP_RIGHT'
): { x: number; y: number } {
  if (corner === 'TOP_LEFT') {
    return { x: arena.left - 36, y: arena.top - 36 };
  }
  return { x: arena.right + 36, y: arena.top - 36 };
}

function buildSerpentSegments(
  headX: number,
  headY: number,
  cornerX: number,
  cornerY: number,
  slitherPhase: number,
  isCentered: boolean,
  entranceProgress: number
): SerpentSegment[] {
  const count = GAME_CONFIG.FINAL_BOSS_SEGMENT_COUNT;
  const segments: SerpentSegment[] = [];

  // Spine path trails from centered/current head back toward the entrance corner with giant sweeping coils
  const dx = cornerX - headX;
  const dy = cornerY - headY;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY;
  const perpY = dirX;

  const coilScale = isCentered ? 1 : 0.45 + 0.55 * entranceProgress;

  for (let i = 0; i < count; i++) {
    const t = (i + 1) / count;
    // Giant sweeping cosmic serpentine coils extending back to and beyond the corner
    const spineDist = (i + 1) * 16.5;
    const wave =
      Math.sin(slitherPhase * 1.4 - i * 0.34) * (42 + t * 28) * coilScale +
      Math.cos(slitherPhase * 0.7 - i * 0.19) * 18 * coilScale;

    const sx = headX + dirX * spineDist + perpX * wave;
    const sy = headY + dirY * spineDist + perpY * wave;

    // Thick intimidating upper coils tapering organically toward tail tip
    const radius =
      GAME_CONFIG.FINAL_BOSS_HEAD_RADIUS_M * (0.86 - Math.pow(t, 0.85) * 0.62);

    segments.push({ x: sx, y: sy, radius: Math.max(8, radius) });
  }

  return segments;
}

/**
 * Transitions from exploration (8,000 m) into the fixed-screen Final Boss arena,
 * preserving the exact same top-down arena presentation and camera behavior as OCTA-842 and BB-55.
 */
export function initializeFinalBossEncounter(
  world: GameWorldState,
  skipTransitionMontage = false
): void {
  const width = GAME_CONFIG.ARENA_WIDTH_M;
  const height = GAME_CONFIG.ARENA_HEIGHT_M;

  // Position arena so player starts in the lower section, while serpent head will center at (arena.centerX, arena.centerY)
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
  world.activeBossType = 'FINAL_BOSS';
  world.pendingBossType = 'FINAL_BOSS';
  const shouldShowBriefing = !skipTransitionMontage && !world.briefingsShown.FINAL_BOSS;
  if (shouldShowBriefing) {
    world.briefingsShown.FINAL_BOSS = true;
  }
  world.phase = shouldShowBriefing ? 'BOSS_TRANSITION' : 'BOSS_ARENA';

  // Deactivate previous bosses & immediately stop/remove all journey hazards
  world.boss.active = false;
  world.boss.tentacles = [];
  world.boss.bubbles = [];
  world.bb55.active = false;
  world.bb55.entities = [];
  world.enemies = [];
  world.bullets = [];
  world.asteroids = [];
  world.energyStrikes = [];

  world.player.vx *= 0.25;
  world.player.vy *= 0.25;

  const corner: 'TOP_LEFT' | 'TOP_RIGHT' = Math.random() < 0.5 ? 'TOP_LEFT' : 'TOP_RIGHT';
  const origin = getCornerOrigin(arena, corner);

  world.finalBoss = {
    active: true,
    hp: GAME_CONFIG.FINAL_BOSS_MAX_HP,
    maxHp: GAME_CONFIG.FINAL_BOSS_MAX_HP,
    headX: origin.x,
    headY: origin.y,
    headRadius: GAME_CONFIG.FINAL_BOSS_HEAD_RADIUS_M,
    entranceCorner: corner,
    entranceElapsed: 0,
    entranceDuration: GAME_CONFIG.FINAL_BOSS_ENTRANCE_DURATION_SEC,
    isCentered: false,
    segments: buildSerpentSegments(origin.x, origin.y, origin.x, origin.y, 0, false, 0),
    attackTimer: 0,
    nextAttackInterval: rollFinalBossAttackInterval(),
    lastAttackType: null,
    consecutiveAttackCount: 0,
    activeLaser: null,
    spikes: [],
    spikeFlashTimer: 0,
    hitFlashTimer: 0,
    slitherPhase: 0,
  };

  world.camera.mode = 'BOSS_ARENA';
  world.camera.x = arena.centerX;
  world.camera.y = arena.centerY;
}

export function getFinalBossEyePositions(
  headX: number,
  headY: number,
  headRadius: number,
  aimAngle: number
): { left: { x: number; y: number }; right: { x: number; y: number } } {
  const fwdX = Math.cos(aimAngle);
  const fwdY = Math.sin(aimAngle);
  const sideX = -fwdY;
  const sideY = fwdX;

  const forwardOffset = headRadius * 0.28;
  const lateralOffset = headRadius * 0.42;

  return {
    left: {
      x: headX + fwdX * forwardOffset - sideX * lateralOffset,
      y: headY + fwdY * forwardOffset - sideY * lateralOffset,
    },
    right: {
      x: headX + fwdX * forwardOffset + sideX * lateralOffset,
      y: headY + fwdY * forwardOffset + sideY * lateralOffset,
    },
  };
}

/**
 * Updates the Nameless Serpent's corner entrance, centered positioning,
 * randomized 5-6 second attacks (twin green eye laser OR 5 green spikes toward player's last position),
 * and player bullet damage (300 HP).
 */
export function updateFinalBossArena(world: GameWorldState, dt: number): boolean {
  const { finalBoss, player, arena } = world;
  if (!finalBoss.active || !arena) return false;

  if (finalBoss.hitFlashTimer > 0) {
    finalBoss.hitFlashTimer = Math.max(0, finalBoss.hitFlashTimer - dt);
  }
  if (finalBoss.spikeFlashTimer > 0) {
    finalBoss.spikeFlashTimer = Math.max(0, finalBoss.spikeFlashTimer - dt);
  }

  finalBoss.slitherPhase += dt * 1.45;
  const cornerOrigin = getCornerOrigin(arena, finalBoss.entranceCorner);

  // 1. Entrance animation: emerges from screen corner -> giant body enters -> head moves to center
  if (!finalBoss.isCentered) {
    finalBoss.entranceElapsed += dt;
    const rawP = Math.min(1, finalBoss.entranceElapsed / finalBoss.entranceDuration);
    // Smooth cubic ease-out + subtle S-curve weave into screen center
    const eased = 1 - Math.pow(1 - rawP, 3);
    const entryArc = Math.sin(rawP * Math.PI) * 52 * (finalBoss.entranceCorner === 'TOP_LEFT' ? -1 : 1);

    finalBoss.headX = cornerOrigin.x + (arena.centerX - cornerOrigin.x) * eased + entryArc;
    finalBoss.headY = cornerOrigin.y + (arena.centerY - cornerOrigin.y) * eased;
    finalBoss.segments = buildSerpentSegments(
      finalBoss.headX,
      finalBoss.headY,
      cornerOrigin.x,
      cornerOrigin.y,
      finalBoss.slitherPhase,
      false,
      eased
    );

    if (rawP >= 1) {
      finalBoss.isCentered = true;
      finalBoss.headX = arena.centerX;
      finalBoss.headY = arena.centerY;
      finalBoss.attackTimer = 0;
      finalBoss.nextAttackInterval = rollFinalBossAttackInterval();
    }
  } else {
    // Once positioned, the head remains strictly centered during the encounter
    finalBoss.headX = arena.centerX;
    finalBoss.headY = arena.centerY;
    finalBoss.segments = buildSerpentSegments(
      finalBoss.headX,
      finalBoss.headY,
      cornerOrigin.x,
      cornerOrigin.y,
      finalBoss.slitherPhase,
      true,
      1
    );

    // 2. Randomized attack cycle every 5-6 seconds: Twin Green Eye Laser OR 5 Green Spikes
    finalBoss.attackTimer += dt;
    if (finalBoss.attackTimer >= finalBoss.nextAttackInterval) {
      finalBoss.attackTimer -= finalBoss.nextAttackInterval;
      finalBoss.nextAttackInterval = rollFinalBossAttackInterval();

      let chosenAttack = chooseNextFinalBossAttack(
        finalBoss.lastAttackType,
        finalBoss.consecutiveAttackCount
      );
      if (chosenAttack === 'LASER' && finalBoss.activeLaser) {
        chosenAttack = 'SPIKES';
      }

      if (finalBoss.lastAttackType === chosenAttack) {
        finalBoss.consecutiveAttackCount += 1;
      } else {
        finalBoss.lastAttackType = chosenAttack;
        finalBoss.consecutiveAttackCount = 1;
      }

      if (chosenAttack === 'LASER') {
        finalBoss.activeLaser = {
          targetX: player.x,
          targetY: player.y,
          elapsed: 0,
          telegraphDuration: GAME_CONFIG.FINAL_BOSS_LASER_TELEGRAPH_SEC,
          beamDuration: GAME_CONFIG.FINAL_BOSS_LASER_BEAM_DURATION_SEC,
          hasHitPlayer: false,
        };
        soundEngine.playCinematicCue('ominous');
      } else {
        // Fire 5 green spikes fanned toward the player's last captured position
        const targetX = player.x;
        const targetY = player.y;
        const baseAngle = Math.atan2(targetY - finalBoss.headY, targetX - finalBoss.headX);
        const spikeCount = GAME_CONFIG.FINAL_BOSS_SPIKE_COUNT;
        const spread = GAME_CONFIG.FINAL_BOSS_SPIKE_SPREAD_RAD;
        const halfSpan = (spikeCount - 1) / 2;
        const spawnDist = finalBoss.headRadius * 0.85;

        for (let i = 0; i < spikeCount; i++) {
          const offsetRatio = spikeCount > 1 ? (i - halfSpan) / halfSpan : 0;
          const angle = baseAngle + offsetRatio * (spread * 0.5);
          finalBoss.spikes.push({
            id: world.nextEntityId++,
            x: finalBoss.headX + Math.cos(angle) * spawnDist,
            y: finalBoss.headY + Math.sin(angle) * spawnDist,
            vx: Math.cos(angle) * GAME_CONFIG.FINAL_BOSS_SPIKE_SPEED_MPS,
            vy: Math.sin(angle) * GAME_CONFIG.FINAL_BOSS_SPIKE_SPEED_MPS,
            radius: GAME_CONFIG.FINAL_BOSS_SPIKE_RADIUS_M,
            angle,
            lifeRemaining: GAME_CONFIG.FINAL_BOSS_SPIKE_LIFETIME_SEC,
          });
        }
        finalBoss.spikeFlashTimer = 0.35;
        soundEngine.playCinematicCue('ominous');
      }
    }
  }

  // 3a. Update active green eye laser telegraph & beam collision
  if (finalBoss.activeLaser) {
    const laser = finalBoss.activeLaser;
    laser.elapsed += dt;
    const total = laser.telegraphDuration + laser.beamDuration;

    if (laser.elapsed >= total) {
      finalBoss.activeLaser = null;
    } else if (laser.elapsed >= laser.telegraphDuration && !laser.hasHitPlayer) {
      const aimAngle = Math.atan2(laser.targetY - finalBoss.headY, laser.targetX - finalBoss.headX);
      const eyes = getFinalBossEyePositions(
        finalBoss.headX,
        finalBoss.headY,
        finalBoss.headRadius,
        aimAngle
      );

      for (const eyePos of [eyes.left, eyes.right]) {
        const dx = laser.targetX - eyePos.x;
        const dy = laser.targetY - eyePos.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const endX = eyePos.x + (dx / len) * 900;
        const endY = eyePos.y + (dy / len) * 900;

        const dist = pointToSegmentDistance(
          player.x,
          player.y,
          eyePos.x,
          eyePos.y,
          endX,
          endY
        );
        if (dist <= player.radius + GAME_CONFIG.FINAL_BOSS_LASER_WIDTH_M * 0.45) {
          laser.hasHitPlayer = true;
          applyDamageToPlayer(world, GAME_CONFIG.FINAL_BOSS_LASER_DAMAGE, true);
          break;
        }
      }
    }
  }

  // 3b. Update active green spikes and check player collisions
  if (finalBoss.spikes.length > 0) {
    const survivingSpikes: SerpentSpikeProjectile[] = [];
    const margin = 48;
    for (const spike of finalBoss.spikes) {
      spike.x += spike.vx * dt;
      spike.y += spike.vy * dt;
      spike.lifeRemaining -= dt;

      if (circlesOverlap(spike.x, spike.y, spike.radius, player.x, player.y, player.radius)) {
        applyDamageToPlayer(world, GAME_CONFIG.FINAL_BOSS_SPIKE_DAMAGE, true);
        for (let p = 0; p < 7; p++) {
          const a = Math.random() * Math.PI * 2;
          world.particles.push({
            x: spike.x,
            y: spike.y,
            vx: Math.cos(a) * 68,
            vy: Math.sin(a) * 68,
            radius: 2.3,
            color: p % 2 === 0 ? '#4ADE80' : '#BBF7D0',
            alpha: 0.95,
            life: 0.28,
            maxLife: 0.28,
          });
        }
        continue;
      }

      const inArenaBounds =
        spike.x >= arena.left - margin &&
        spike.x <= arena.right + margin &&
        spike.y >= arena.top - margin &&
        spike.y <= arena.bottom + margin;

      if (spike.lifeRemaining > 0 && inArenaBounds) {
        survivingSpikes.push(spike);
      }
    }
    finalBoss.spikes = survivingSpikes;
  }

  // 4. Player bullet collisions against head and visible serpentine coils (no shields/defenses)
  const survivingBullets = [];
  for (const bullet of world.bullets) {
    let hitBoss = circlesOverlap(
      bullet.x,
      bullet.y,
      bullet.radius,
      finalBoss.headX,
      finalBoss.headY,
      finalBoss.headRadius
    );

    if (!hitBoss) {
      for (const seg of finalBoss.segments) {
        if (
          seg.x >= arena.left &&
          seg.x <= arena.right &&
          seg.y >= arena.top &&
          seg.y <= arena.bottom &&
          circlesOverlap(bullet.x, bullet.y, bullet.radius, seg.x, seg.y, seg.radius)
        ) {
          hitBoss = true;
          break;
        }
      }
    }

    if (hitBoss) {
      const dmg = randomIntInclusive(
        GAME_CONFIG.PLAYER_BULLET_MIN_DAMAGE,
        GAME_CONFIG.PLAYER_BULLET_MAX_DAMAGE
      );
      finalBoss.hp = Math.max(0, finalBoss.hp - dmg);
      finalBoss.hitFlashTimer = 0.08;
      soundEngine.playEnemyHit();

      world.notices.push({
        id: world.nextEntityId++,
        x: bullet.x,
        y: bullet.y - 12,
        text: `-${dmg}`,
        color: '#4ADE80',
        life: 0.48,
        maxLife: 0.48,
      });

      for (let p = 0; p < 6; p++) {
        const a = Math.random() * Math.PI * 2;
        world.particles.push({
          x: bullet.x,
          y: bullet.y,
          vx: Math.cos(a) * 52,
          vy: Math.sin(a) * 52,
          radius: 2.1,
          color: p % 2 === 0 ? '#4ADE80' : '#38BDF8',
          alpha: 0.9,
          life: 0.26,
          maxLife: 0.26,
        });
      }
    } else {
      survivingBullets.push(bullet);
    }
  }
  world.bullets = survivingBullets;

  return finalBoss.hp <= 0;
}
