import { GAME_CONFIG } from '../../config/gameConfig';
import { Asteroid, GameWorldState } from '../../types/game';
import { circlesOverlap, distanceBetween } from './collisionSystem';

function createAsteroid(id: number, x: number, y: number, radius: number): Asteroid {
  const vertexCount = 11;
  const shapePoints: number[] = [];
  for (let i = 0; i < vertexCount; i++) {
    // Craggy multi-faceted rock edge profile
    const jag = i % 2 === 0 ? 0.92 + Math.random() * 0.22 : 0.74 + Math.random() * 0.22;
    shapePoints.push(jag);
  }

  const craterCount = 2 + Math.floor(Math.random() * 3);
  const craters: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < craterCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const dist = radius * (0.18 + Math.random() * 0.34);
    craters.push({
      x: Math.cos(a) * dist,
      y: Math.sin(a) * dist,
      r: radius * (0.14 + Math.random() * 0.14),
    });
  }

  const fragmentCount = 2 + Math.floor(Math.random() * 3);
  const fragments = [];
  for (let i = 0; i < fragmentCount; i++) {
    const a = (Math.PI * 2 * i) / fragmentCount + Math.random() * 0.8;
    const orbitDist = radius * (1.22 + Math.random() * 0.38);
    fragments.push({
      offsetX: Math.cos(a) * orbitDist,
      offsetY: Math.sin(a) * orbitDist,
      radius: radius * (0.14 + Math.random() * 0.12),
      angle: Math.random() * Math.PI * 2,
    });
  }

  const driftAngle = Math.random() * Math.PI * 2;
  const driftSpeed = 3 + Math.random() * 8;

  return {
    id,
    x,
    y,
    radius,
    rotation: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.28,
    driftVx: Math.cos(driftAngle) * driftSpeed,
    driftVy: Math.sin(driftAngle) * driftSpeed,
    shapePoints,
    craters,
    fragments,
    hitFlashTimer: 0,
  };
}

/**
 * Spawns the post-Boss-1 Asteroid Belt between 3,650 m and 5,450 m,
 * serving as the primary kinetic navigation hurdle on the approach to BB-55.
 */
export function spawnPostOctaAsteroids(world: GameWorldState): void {
  const asteroids: Asteroid[] = [];
  const count = GAME_CONFIG.POST_OCTA_ASTEROID_COUNT;
  const minR = GAME_CONFIG.POST_OCTA_ASTEROID_MIN_DIST_M;
  const maxR = GAME_CONFIG.POST_OCTA_ASTEROID_MAX_DIST_M;

  // Place clusters along outer radial ring + extra asteroids along player's forward heading
  const playerHeading = Math.atan2(world.player.y, world.player.x);

  for (let i = 0; i < count; i++) {
    let placed = false;
    for (let attempt = 0; attempt < 20 && !placed; attempt++) {
      // Bias ~30% into the forward corridor so player encounters asteroids promptly after OCTA-842
      const angle =
        i < Math.floor(count * 0.3)
          ? playerHeading + (Math.random() - 0.5) * 1.15
          : Math.random() * Math.PI * 2;

      const dist = minR + Math.random() * (maxR - minR);
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;
      const radius =
        GAME_CONFIG.POST_OCTA_ASTEROID_MIN_RADIUS_M +
        Math.random() *
          (GAME_CONFIG.POST_OCTA_ASTEROID_MAX_RADIUS_M -
            GAME_CONFIG.POST_OCTA_ASTEROID_MIN_RADIUS_M);

      // Keep safe breathing room around player's post-OCTA position and other asteroids
      if (distanceBetween(x, y, world.player.x, world.player.y) < radius + 125) {
        continue;
      }

      const overlaps = asteroids.some(
        (other) => distanceBetween(x, y, other.x, other.y) < radius + other.radius + 45
      );
      if (overlaps) continue;

      asteroids.push(createAsteroid(world.nextEntityId++, x, y, radius));
      placed = true;
    }
  }

  world.asteroids = asteroids;
}

export function updateAsteroids(world: GameWorldState, dt: number): void {
  if (world.asteroids.length === 0) return;

  for (const ast of world.asteroids) {
    ast.rotation += ast.rotSpeed * dt;
    ast.x += ast.driftVx * dt;
    ast.y += ast.driftVy * dt;

    // Keep drifting asteroids inside the post-Boss-1 radial band
    const r = Math.hypot(ast.x, ast.y);
    if (r > GAME_CONFIG.POST_OCTA_ASTEROID_MAX_DIST_M && r > 0.01) {
      const nx = ast.x / r;
      const ny = ast.y / r;
      const radialVel = ast.driftVx * nx + ast.driftVy * ny;
      if (radialVel > 0) {
        ast.driftVx -= 2 * radialVel * nx;
        ast.driftVy -= 2 * radialVel * ny;
      }
    } else if (r < GAME_CONFIG.POST_OCTA_ASTEROID_MIN_DIST_M && r > 0.01) {
      const nx = ast.x / r;
      const ny = ast.y / r;
      const radialVel = ast.driftVx * nx + ast.driftVy * ny;
      if (radialVel < 0) {
        ast.driftVx -= 2 * radialVel * nx;
        ast.driftVy -= 2 * radialVel * ny;
      }
    }

    if (ast.hitFlashTimer > 0) {
      ast.hitFlashTimer = Math.max(0, ast.hitFlashTimer - dt);
    }
  }
}

export function handleBulletAsteroidCollisions(world: GameWorldState): void {
  if (world.asteroids.length === 0 || world.bullets.length === 0) return;

  const survivingBullets = [];
  for (const bullet of world.bullets) {
    let hit = false;
    for (const ast of world.asteroids) {
      if (circlesOverlap(bullet.x, bullet.y, bullet.radius, ast.x, ast.y, ast.radius)) {
        hit = true;
        ast.hitFlashTimer = 0.09;

        // Cyan plasma + rocky mineral debris sparks on asteroid impact
        for (let p = 0; p < 6; p++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 45 + Math.random() * 80;
          world.particles.push({
            x: bullet.x,
            y: bullet.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            radius: 1.8 + Math.random() * 1.4,
            color: p % 2 === 0 ? '#38BDF8' : '#A8A29E',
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
}
