import { GAME_CONFIG } from '../../config/gameConfig';
import { soundEngine } from '../../services/soundEffects';
import { ArenaBounds, Enemy, GameWorldState, SpacecraftObstacle } from '../../types/game';
import { circlesOverlap, distanceBetween, randomIntInclusive } from './collisionSystem';
import { applyDamageToPlayer } from './vitalsSystem';

export function spawnExplorationEnemies(
  spacecraft: SpacecraftObstacle,
  startEntityId: number
): { enemies: Enemy[]; nextEntityId: number } {
  const enemies: Enemy[] = [];
  let nextId = startEntityId;

  const minR = GAME_CONFIG.MIN_ENEMY_SPAWN_DISTANCE_M;
  const maxR = GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS + 450;
  const count = GAME_CONFIG.EXPLORATION_ENEMY_COUNT;

  for (let i = 0; i < count; i++) {
    const ringFraction = (i + Math.random()) / count;
    const baseRadius = minR + Math.pow(ringFraction, 0.9) * (maxR - minR);

    let x = 0;
    let y = 0;
    for (let attempt = 0; attempt < 25; attempt++) {
      const r = Math.max(minR, Math.min(maxR, baseRadius + (Math.random() - 0.5) * 200));
      const angle = Math.random() * Math.PI * 2;
      const cx = Math.cos(angle) * r;
      const cy = Math.sin(angle) * r;

      const clearOfShip =
        distanceBetween(cx, cy, spacecraft.x, spacecraft.y) > spacecraft.radius + 110;
      const clearOfOthers = enemies.every(
        (e) => distanceBetween(cx, cy, e.x, e.y) > e.radius * 4 + 35
      );

      if (clearOfShip && clearOfOthers) {
        x = cx;
        y = cy;
        break;
      }
      x = cx;
      y = cy;
    }

    enemies.push({
      id: nextId++,
      kind: 'SMALL_OCTOPUS',
      x,
      y,
      vx: 0,
      vy: 0,
      radius: GAME_CONFIG.SMALL_OCTOPUS_RADIUS_M,
      hp: GAME_CONFIG.SMALL_OCTOPUS_EXPLORATION_HP,
      maxHp: GAME_CONFIG.SMALL_OCTOPUS_EXPLORATION_HP,
      tentaclePhase: Math.random() * Math.PI * 2,
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 1 + Math.random() * 2,
      hitFlashTimer: 0,
    });
  }

  return { enemies, nextEntityId: nextId };
}

export function spawnOuterSectorEnemies(world: GameWorldState, count = 26): void {
  const minR = GAME_CONFIG.BOSS_TRIGGER_DISTANCE_METERS + 180;
  const maxR = GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS + 350;

  for (let i = 0; i < count; i++) {
    const r = minR + Math.random() * (maxR - minR);
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (distanceBetween(x, y, world.player.x, world.player.y) < 160) continue;

    world.enemies.push({
      id: world.nextEntityId++,
      kind: 'SMALL_OCTOPUS',
      x,
      y,
      vx: 0,
      vy: 0,
      radius: GAME_CONFIG.SMALL_OCTOPUS_RADIUS_M,
      hp: GAME_CONFIG.SMALL_OCTOPUS_EXPLORATION_HP,
      maxHp: GAME_CONFIG.SMALL_OCTOPUS_EXPLORATION_HP,
      tentaclePhase: Math.random() * Math.PI * 2,
      wanderAngle: Math.random() * Math.PI * 2,
      wanderTimer: 1 + Math.random() * 2,
      hitFlashTimer: 0,
    });
  }
}

export function spawnBossMinion(
  world: GameWorldState,
  x: number,
  y: number
): void {
  world.enemies.push({
    id: world.nextEntityId++,
    kind: 'BOSS_MINION',
    x,
    y,
    vx: 0,
    vy: 0,
    radius: GAME_CONFIG.BOSS_MINION_RADIUS_M,
    hp: GAME_CONFIG.BOSS_MINION_HP,
    maxHp: GAME_CONFIG.BOSS_MINION_HP,
    tentaclePhase: Math.random() * Math.PI * 2,
    wanderAngle: Math.PI / 2,
    wanderTimer: 0,
    hitFlashTimer: 0,
  });
}

export function updateEnemies(
  world: GameWorldState,
  dt: number,
  arena: ArenaBounds | null
): void {
  const { player } = world;

  for (const enemy of world.enemies) {
    enemy.tentaclePhase += dt * 5.2;
    if (enemy.hitFlashTimer > 0) {
      enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
    }

    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy);

    if (enemy.kind === 'BOSS_MINION') {
      // Minions actively pursue the player inside the arena
      if (dist > 0.1) {
        const speed = GAME_CONFIG.BOSS_MINION_CHASE_SPEED_MPS;
        enemy.vx = (dx / dist) * speed;
        enemy.vy = (dy / dist) * speed;
      }
    } else {
      // Exploration small octopuses wander until player enters aggro range
      if (dist < GAME_CONFIG.SMALL_OCTOPUS_AGGRO_RANGE_M && dist > 0.1) {
        const speed = GAME_CONFIG.SMALL_OCTOPUS_CHASE_SPEED_MPS;
        enemy.vx = (dx / dist) * speed;
        enemy.vy = (dy / dist) * speed;
      } else {
        enemy.wanderTimer -= dt;
        if (enemy.wanderTimer <= 0) {
          enemy.wanderTimer = 1.6 + Math.random() * 2.4;
          enemy.wanderAngle += (Math.random() - 0.5) * 1.8;
        }
        enemy.vx = Math.cos(enemy.wanderAngle) * GAME_CONFIG.SMALL_OCTOPUS_WANDER_SPEED_MPS;
        enemy.vy = Math.sin(enemy.wanderAngle) * GAME_CONFIG.SMALL_OCTOPUS_WANDER_SPEED_MPS;
      }
    }

    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;

    // Keep boss minions inside arena bounds
    if (arena) {
      enemy.x = Math.max(arena.left + enemy.radius, Math.min(arena.right - enemy.radius, enemy.x));
      enemy.y = Math.max(arena.top + enemy.radius, Math.min(arena.bottom - enemy.radius, enemy.y));
    }

    // Physical contact attack (3 to 5 HP with cooldown)
    if (circlesOverlap(player.x, player.y, player.radius, enemy.x, enemy.y, enemy.radius)) {
      const dmg = randomIntInclusive(
        GAME_CONFIG.SMALL_OCTOPUS_MIN_DAMAGE,
        GAME_CONFIG.SMALL_OCTOPUS_MAX_DAMAGE
      );
      applyDamageToPlayer(world, dmg, true);
    }
  }
}

export function handleBulletEnemyCollisions(world: GameWorldState): void {
  const survivingBullets = [];

  for (const bullet of world.bullets) {
    let hit = false;
    for (let i = 0; i < world.enemies.length; i++) {
      const enemy = world.enemies[i];
      if (circlesOverlap(bullet.x, bullet.y, bullet.radius, enemy.x, enemy.y, enemy.radius)) {
        hit = true;
        // All small octopuses (exploration and boss minions) die in one bullet hit
        enemy.hp = 0;
        enemy.hitFlashTimer = 0.12;
        soundEngine.playEnemyHit();

        for (let p = 0; p < 7; p++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 48 + Math.random() * 80;
          world.particles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            radius: 2.2,
            color: p % 2 === 0 ? '#38BDF8' : '#E879F9',
            alpha: 1,
            life: 0.28,
            maxLife: 0.28,
          });
        }
        break;
      }
    }

    if (!hit) {
      survivingBullets.push(bullet);
    }
  }

  world.bullets = survivingBullets;

  const aliveEnemies: Enemy[] = [];
  for (const enemy of world.enemies) {
    if (enemy.hp <= 0) {
      world.stats.enemiesDefeated += 1;
      for (let p = 0; p < 14; p++) {
        const a = (Math.PI * 2 * p) / 14;
        const spd = 45 + Math.random() * 95;
        world.particles.push({
          x: enemy.x,
          y: enemy.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: p % 3 === 0 ? 3.2 : 2.2,
          color: p % 3 === 0 ? '#FDE047' : p % 2 === 0 ? '#FB923C' : '#F97316',
          alpha: 1,
          life: 0.42,
          maxLife: 0.42,
        });
      }
    } else {
      aliveEnemies.push(enemy);
    }
  }

  world.enemies = aliveEnemies;
}
