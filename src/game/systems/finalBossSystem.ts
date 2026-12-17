import { GAME_CONFIG } from '../../config/gameConfig';
import { soundEngine } from '../../services/soundEffects';
import { ArenaBounds, GameWorldState, SerpentSegment } from '../../types/game';
import { circlesOverlap, pointToSegmentDistance, randomIntInclusive } from './collisionSystem';
import { applyDamageToPlayer } from './vitalsSystem';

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
    laserTimer: 0,
    activeLaser: null,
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
 * single 10-second green eye laser attack, and player bullet damage (300 HP).
 */
export function updateFinalBossArena(world: GameWorldState, dt: number): boolean {
  const { finalBoss, player, arena } = world;
  if (!finalBoss.active || !arena) return false;

  if (finalBoss.hitFlashTimer > 0) {
    finalBoss.hitFlashTimer = Math.max(0, finalBoss.hitFlashTimer - dt);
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
      finalBoss.laserTimer = 0;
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

    // 2. ONLY attack: Green Eye Lasers every 5.0 seconds (never fires multiple times per cycle)
    finalBoss.laserTimer += dt;
    if (finalBoss.laserTimer >= GAME_CONFIG.FINAL_BOSS_LASER_INTERVAL_SEC) {
      finalBoss.laserTimer -= GAME_CONFIG.FINAL_BOSS_LASER_INTERVAL_SEC;
      if (!finalBoss.activeLaser) {
        finalBoss.activeLaser = {
          targetX: player.x,
          targetY: player.y,
          elapsed: 0,
          telegraphDuration: GAME_CONFIG.FINAL_BOSS_LASER_TELEGRAPH_SEC,
          beamDuration: GAME_CONFIG.FINAL_BOSS_LASER_BEAM_DURATION_SEC,
          hasHitPlayer: false,
        };
        soundEngine.playCinematicCue('ominous');
      }
    }
  }

  // 3. Update active green eye laser telegraph & beam collision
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
