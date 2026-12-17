import { GAME_CONFIG } from '../../config/gameConfig';
import { soundEngine } from '../../services/soundEffects';
import { ArenaBounds, BB55Entity, GameWorldState } from '../../types/game';
import { pointToSegmentDistance, randomIntInclusive } from './collisionSystem';
import { seedPostBB55EnergyStrikes } from './energyStrikeSystem';

function pickArenaWaypoint(arena: ArenaBounds): { x: number; y: number } {
  const padX = 46;
  const padTop = 52;
  const padBottom = 46;
  return {
    x: arena.left + padX + Math.random() * Math.max(20, arena.width - padX * 2),
    y: arena.top + padTop + Math.random() * Math.max(20, arena.height - padTop - padBottom),
  };
}

function createBB55Entity(
  id: number,
  slotIndex: number,
  isReal: boolean,
  x: number,
  y: number,
  arena: ArenaBounds,
  spawnMergeProgress = 1
): BB55Entity {
  const wp = pickArenaWaypoint(arena);
  return {
    id,
    slotIndex,
    isReal,
    x,
    y,
    vx: 0,
    vy: 0,
    targetX: wp.x,
    targetY: wp.y,
    radius: GAME_CONFIG.BB55_RADIUS_M,
    moonwalkPhase: Math.random() * Math.PI * 2,
    steerTimer: 1.4 + Math.random() * 1.8,
    hitRippleTimer: 0,
    spawnMergeProgress,
    hasAsymmetricRidge: isReal,
  };
}

/**
 * Transitions the player into the fixed-screen BB-55 boss arena,
 * keeping the exact same camera perspective and arena layout as OCTA-842.
 */
export function initializeBB55Encounter(
  world: GameWorldState,
  skipTransitionMontage = false
): void {
  const width = GAME_CONFIG.ARENA_WIDTH_M;
  const height = GAME_CONFIG.ARENA_HEIGHT_M;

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
  world.activeBossType = 'BB_55';
  world.pendingBossType = 'BB_55';
  const shouldShowBriefing = !skipTransitionMontage && !world.briefingsShown.BB_55;
  if (shouldShowBriefing) {
    world.briefingsShown.BB_55 = true;
  }
  world.phase = shouldShowBriefing ? 'BOSS_TRANSITION' : 'BOSS_ARENA';

  // Ensure OCTA-842 and Final Boss states are deactivated cleanly
  world.boss.active = false;
  world.boss.tentacles = [];
  world.boss.bubbles = [];
  world.finalBoss.active = false;
  world.finalBoss.activeLaser = null;

  // Stash exploration clutter
  world.enemies = [];
  world.bullets = [];
  world.asteroids = [];
  world.energyStrikes = [];

  world.player.vx *= 0.25;
  world.player.vy *= 0.25;

  const startX = arena.centerX;
  const startY = arena.top + height * 0.26;
  const initialEntity = createBB55Entity(
    world.nextEntityId++,
    0,
    true,
    startX,
    startY,
    arena,
    1
  );

  world.bb55 = {
    name: GAME_CONFIG.BB55_NAME,
    active: true,
    hp: GAME_CONFIG.BB55_MAX_HP,
    maxHp: GAME_CONFIG.BB55_MAX_HP,
    // Start partly charged so the player encounters the moonwalk-cloning split promptly
    cloneTimer: Math.max(0, GAME_CONFIG.BB55_CLONE_INTERVAL_SEC - 3.5),
    cloningPhase: 'IDLE',
    cloningElapsed: 0,
    entities: [initialEntity],
    cloneCycleCount: 0,
  };

  world.camera.mode = 'BOSS_ARENA';
  world.camera.x = arena.centerX;
  world.camera.y = arena.centerY;
}

/**
 * Exits BB-55's fixed arena back into open exploration so the pilot
 * can continue traveling to 8,000 m while dodging unpredictable energy strikes.
 */
export function resumeExplorationAfterBB55(world: GameWorldState): void {
  world.bb55Defeated = true;
  world.activeBossType = 'NONE';
  world.pendingBossType = 'NONE';
  world.bb55.active = false;
  world.bb55.entities = [];
  world.enemies = [];
  world.bullets = [];
  world.asteroids = [];
  world.arena = null;
  world.phase = 'EXPLORATION';
  world.camera.mode = 'EXPLORATION';
  seedPostBB55EnergyStrikes(world);

  world.notices.push({
    id: world.nextEntityId++,
    x: world.player.x,
    y: world.player.y - 24,
    text: 'BB-55 DEFEATED · PROCEED TO 8,000 m',
    color: '#38BDF8',
    life: 2.5,
    maxLife: 2.5,
  });
}

function getRealBB55Entity(world: GameWorldState): BB55Entity | undefined {
  return world.bb55.entities.find((e) => e.isReal) ?? world.bb55.entities[0];
}

function beginCloningSequence(world: GameWorldState): void {
  const { bb55 } = world;
  const realEntity = getRealBB55Entity(world);
  if (!realEntity) return;

  // Keep only the real entity as the splitting origin so total count never exceeds 3
  if (bb55.entities.length > 1) {
    for (const ent of bb55.entities) {
      if (!ent.isReal) {
        spawnCloneDissipationParticles(world, ent.x, ent.y);
      }
    }
    bb55.entities = [realEntity];
  }

  realEntity.slotIndex = 0;
  realEntity.isReal = true;
  realEntity.hasAsymmetricRidge = true;

  bb55.cloningPhase = 'STRETCHING';
  bb55.cloningElapsed = 0;
}

function advanceCloningSequence(world: GameWorldState, dt: number): void {
  const { bb55, arena } = world;
  if (!arena) return;

  if (bb55.cloningPhase === 'IDLE') {
    bb55.cloneTimer += dt;
    if (bb55.cloneTimer >= GAME_CONFIG.BB55_CLONE_INTERVAL_SEC) {
      beginCloningSequence(world);
    }
    return;
  }

  bb55.cloningElapsed += dt;

  if (bb55.cloningPhase === 'STRETCHING') {
    if (bb55.cloningElapsed >= GAME_CONFIG.BB55_STRETCH_DURATION_SEC) {
      const origin = getRealBB55Entity(world);
      if (origin) {
        const secondX = Math.max(
          arena.left + 44,
          Math.min(arena.right - 44, origin.x + 28)
        );
        const second = createBB55Entity(
          world.nextEntityId++,
          1,
          false,
          secondX,
          origin.y,
          arena,
          0
        );
        second.vx = origin.vx;
        second.vy = origin.vy;
        bb55.entities.push(second);
      }
      bb55.cloningPhase = 'SPLIT_FIRST';
      bb55.cloningElapsed = 0;
    }
    return;
  }

  if (bb55.cloningPhase === 'SPLIT_FIRST') {
    const second = bb55.entities[1];
    if (second) {
      second.spawnMergeProgress = Math.min(
        1,
        bb55.cloningElapsed / GAME_CONFIG.BB55_SPLIT_STEP_DURATION_SEC
      );
    }

    if (bb55.cloningElapsed >= GAME_CONFIG.BB55_SPLIT_STEP_DURATION_SEC) {
      if (second) second.spawnMergeProgress = 1;
      const origin = getRealBB55Entity(world);
      if (origin) {
        const thirdX = Math.max(
          arena.left + 44,
          Math.min(arena.right - 44, origin.x - 28)
        );
        const third = createBB55Entity(
          world.nextEntityId++,
          2,
          false,
          thirdX,
          origin.y,
          arena,
          0
        );
        third.vx = origin.vx;
        third.vy = origin.vy;
        bb55.entities.push(third);
      }
      bb55.cloningPhase = 'SPLIT_SECOND';
      bb55.cloningElapsed = 0;
    }
    return;
  }

  if (bb55.cloningPhase === 'SPLIT_SECOND') {
    const third = bb55.entities[2];
    if (third) {
      third.spawnMergeProgress = Math.min(
        1,
        bb55.cloningElapsed / GAME_CONFIG.BB55_SPLIT_STEP_DURATION_SEC
      );
    }

    if (bb55.cloningElapsed >= GAME_CONFIG.BB55_SPLIT_STEP_DURATION_SEC) {
      if (third) third.spawnMergeProgress = 1;

      // Guarantee exactly 3 entities and randomly assign which one is the real BB-55
      bb55.entities = bb55.entities.slice(0, 3);
      const realIndex = Math.floor(Math.random() * bb55.entities.length);

      bb55.entities.forEach((ent, idx) => {
        const isReal = idx === realIndex;
        ent.slotIndex = idx;
        ent.isReal = isReal;
        ent.hasAsymmetricRidge = isReal;
        ent.spawnMergeProgress = 1;

        // Diverge moonwalk waypoints cleanly across the arena
        const wp = pickArenaWaypoint(arena);
        ent.targetX = wp.x;
        ent.targetY = wp.y;
        ent.steerTimer = 1.2 + Math.random() * 1.4;
      });

      bb55.cloningPhase = 'IDLE';
      bb55.cloningElapsed = 0;
      bb55.cloneTimer = 0;
      bb55.cloneCycleCount += 1;
    }
  }
}

function updateMoonwalkMovement(world: GameWorldState, dt: number): void {
  const { bb55, arena } = world;
  if (!arena) return;

  const padX = 38;
  const padTop = 44;
  const padBottom = 38;

  for (const ent of bb55.entities) {
    if (ent.hitRippleTimer > 0) {
      ent.hitRippleTimer = Math.max(0, ent.hitRippleTimer - dt);
    }

    ent.steerTimer -= dt;
    const distToTarget = Math.hypot(ent.targetX - ent.x, ent.targetY - ent.y);
    if (ent.steerTimer <= 0 || distToTarget < 24) {
      const nextWp = pickArenaWaypoint(arena);
      ent.targetX = nextWp.x;
      ent.targetY = nextWp.y;
      ent.steerTimer = 1.6 + Math.random() * 1.8;
    }

    const dx = ent.targetX - ent.x;
    const dy = ent.targetY - ent.y;
    const len = Math.max(0.01, Math.hypot(dx, dy));
    const speed = GAME_CONFIG.BB55_MOONWALK_SPEED_MPS;

    // Smooth deliberate moonwalk glide velocity
    const desiredVx = (dx / len) * speed;
    const desiredVy = (dy / len) * speed;
    const blend = Math.min(1, dt * 3.2);
    ent.vx += (desiredVx - ent.vx) * blend;
    ent.vy += (desiredVy - ent.vy) * blend;

    ent.x += ent.vx * dt;
    ent.y += ent.vy * dt;

    // Keep entity inside fixed arena boundaries
    if (ent.x < arena.left + padX) {
      ent.x = arena.left + padX;
      ent.vx = Math.abs(ent.vx);
      ent.targetX = arena.centerX + Math.random() * (arena.width * 0.35);
    } else if (ent.x > arena.right - padX) {
      ent.x = arena.right - padX;
      ent.vx = -Math.abs(ent.vx);
      ent.targetX = arena.centerX - Math.random() * (arena.width * 0.35);
    }

    if (ent.y < arena.top + padTop) {
      ent.y = arena.top + padTop;
      ent.vy = Math.abs(ent.vy);
      ent.targetY = arena.centerY + Math.random() * (arena.height * 0.25);
    } else if (ent.y > arena.bottom - padBottom) {
      ent.y = arena.bottom - padBottom;
      ent.vy = -Math.abs(ent.vy);
      ent.targetY = arena.centerY - Math.random() * (arena.height * 0.25);
    }

    // Smooth continuous moonwalk stride cadence
    const actualSpeed = Math.hypot(ent.vx, ent.vy);
    ent.moonwalkPhase += dt * (2.6 + (actualSpeed / speed) * 3.0);
  }

  // Gentle separation between active entities after splitting so they remain readable
  if (bb55.cloningPhase === 'IDLE' && bb55.entities.length > 1) {
    for (let i = 0; i < bb55.entities.length; i++) {
      for (let j = i + 1; j < bb55.entities.length; j++) {
        const a = bb55.entities[i];
        const b = bb55.entities[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minSep = 54;
        if (dist > 0.01 && dist < minSep) {
          const push = ((minSep - dist) / minSep) * 42 * dt;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }
  }
}

function spawnCloneDissipationParticles(world: GameWorldState, x: number, y: number): void {
  // Subtle desaturated charcoal & ash-violet mist — communicates it was a copy without flashy explosion
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * 2 * i) / 10 + Math.random() * 0.3;
    const spd = 22 + Math.random() * 34;
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      radius: 2.8,
      color: i % 3 === 0 ? '#8B5CF6' : '#64748B',
      alpha: 0.72,
      life: 0.38,
      maxLife: 0.38,
    });
  }
}

function doesBulletHitBB55Entity(
  bx: number,
  by: number,
  br: number,
  ent: BB55Entity
): boolean {
  const halfSpanY = ent.radius * 0.85;
  const hitRadius = ent.radius * 0.64;
  return (
    pointToSegmentDistance(bx, by, ent.x, ent.y - halfSpanY, ent.x, ent.y + halfSpanY) <=
    br + hitRadius
  );
}

function handleBB55BulletCollisions(world: GameWorldState): void {
  const { bb55 } = world;
  const survivingBullets = [];
  const destroyedCloneIds = new Set<number>();

  for (const bullet of world.bullets) {
    let consumed = false;

    for (const ent of bb55.entities) {
      if (destroyedCloneIds.has(ent.id)) continue;

      if (doesBulletHitBB55Entity(bullet.x, bullet.y, bullet.radius, ent)) {
        consumed = true;

        if (!ent.isReal) {
          // Clone destroyed in 1 hit; does NOT reduce real boss HP
          destroyedCloneIds.add(ent.id);
          soundEngine.playBubblePop();
          spawnCloneDissipationParticles(world, ent.x, ent.y);
        } else {
          // Real BB-55 takes 5 to 7 HP damage
          const dmg = randomIntInclusive(
            GAME_CONFIG.PLAYER_BULLET_MIN_DAMAGE,
            GAME_CONFIG.PLAYER_BULLET_MAX_DAMAGE
          );
          bb55.hp = Math.max(0, bb55.hp - dmg);
          ent.hitRippleTimer = 0.14;
          soundEngine.playEnemyHit();

          world.notices.push({
            id: world.nextEntityId++,
            x: bullet.x,
            y: bullet.y - 14,
            text: `-${dmg}`,
            color: '#CBD5E1',
            life: 0.48,
            maxLife: 0.48,
          });

          for (let p = 0; p < 5; p++) {
            const a = Math.random() * Math.PI * 2;
            world.particles.push({
              x: bullet.x,
              y: bullet.y,
              vx: Math.cos(a) * 45,
              vy: Math.sin(a) * 45,
              radius: 2,
              color: '#94A3B8',
              alpha: 0.85,
              life: 0.25,
              maxLife: 0.25,
            });
          }
        }
        break;
      }
    }

    if (!consumed) {
      survivingBullets.push(bullet);
    }
  }

  world.bullets = survivingBullets;

  if (destroyedCloneIds.size > 0) {
    bb55.entities = bb55.entities.filter((ent) => !destroyedCloneIds.has(ent.id));
  }
}

/**
 * Updates BB-55 moonwalk movement, 10-second organic cloning sequence,
 * and bullet collisions. BB-55 has no attacks, no defenses, and clones
 * never physically collide with or damage the astronaut.
 */
export function updateBB55Arena(world: GameWorldState, dt: number): boolean {
  if (!world.bb55.active || !world.arena) return false;

  advanceCloningSequence(world, dt);
  updateMoonwalkMovement(world, dt);
  handleBB55BulletCollisions(world);

  return world.bb55.hp <= 0;
}
