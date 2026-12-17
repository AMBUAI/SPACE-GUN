import { GAME_CONFIG } from '../../config/gameConfig';
import { ArenaBounds, Asteroid, PlayerState, SpacecraftObstacle } from '../../types/game';

/**
 * Applies recoil propulsion opposite to the shot direction.
 * Shooting toward aimAngle pushes the astronaut along aimAngle + PI.
 */
export function applyRecoilImpulse(player: PlayerState, aimAngle: number): void {
  const recoilX = -Math.cos(aimAngle) * GAME_CONFIG.RECOIL_IMPULSE_MPS;
  const recoilY = -Math.sin(aimAngle) * GAME_CONFIG.RECOIL_IMPULSE_MPS;

  player.vx += recoilX;
  player.vy += recoilY;

  const speed = Math.hypot(player.vx, player.vy);
  if (speed > GAME_CONFIG.MAX_PLAYER_SPEED_MPS) {
    const scale = GAME_CONFIG.MAX_PLAYER_SPEED_MPS / speed;
    player.vx *= scale;
    player.vy *= scale;
  }

  player.recoilFlashTimer = 0.14;
}

/**
 * Integrates continuous momentum, gentle space inertia/damping,
 * spacecraft and asteroid collision responses, and fixed boss arena boundary bounces.
 */
export function updatePlayerPhysics(
  player: PlayerState,
  dt: number,
  arena: ArenaBounds | null,
  spacecraft: SpacecraftObstacle | null,
  asteroids: Asteroid[] = []
): void {
  // Continuous velocity integration (Newtonian zero-friction space drift)
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Apply drag only if explicitly configured (> 0); at 0 there is no friction in space
  if (GAME_CONFIG.SPACE_LINEAR_DRAG > 0) {
    const damping = Math.exp(-GAME_CONFIG.SPACE_LINEAR_DRAG * dt);
    player.vx *= damping;
    player.vy *= damping;
  }

  // Exploration spacecraft obstacle collision (keep player from clipping inside hull)
  if (!arena && spacecraft) {
    const dx = player.x - spacecraft.x;
    const dy = player.y - spacecraft.y;
    const dist = Math.hypot(dx, dy);
    const minDist = player.radius + spacecraft.radius;
    if (dist > 0.001 && dist < minDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      player.x = spacecraft.x + nx * minDist;
      player.y = spacecraft.y + ny * minDist;

      const radialVel = player.vx * nx + player.vy * ny;
      if (radialVel < 0) {
        player.vx -= 1.5 * radialVel * nx;
        player.vy -= 1.5 * radialVel * ny;
      }
    }
  }

  // Post-Boss-1 asteroid kinetic deflection hurdles
  if (!arena && asteroids.length > 0) {
    for (const ast of asteroids) {
      const dx = player.x - ast.x;
      const dy = player.y - ast.y;
      const minDist = player.radius + ast.radius * 0.92;
      if (Math.abs(dx) > minDist || Math.abs(dy) > minDist) continue;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        player.x = ast.x + nx * minDist;
        player.y = ast.y + ny * minDist;

        const radialVel = player.vx * nx + player.vy * ny;
        if (radialVel < 0) {
          player.vx -= 1.65 * radialVel * nx;
          player.vy -= 1.65 * radialVel * ny;
        }
      }
    }
  }

  // Boss arena boundary enforcement (Spec §8):
  // - Touching an edge reverses the relevant velocity component.
  // - Touching a corner reverses both relevant velocity components.
  if (arena) {
    const minX = arena.left + player.radius + GAME_CONFIG.BOSS_ARENA_EDGE_PADDING_M;
    const maxX = arena.right - player.radius - GAME_CONFIG.BOSS_ARENA_EDGE_PADDING_M;
    const minY = arena.top + player.radius + GAME_CONFIG.BOSS_ARENA_EDGE_PADDING_M;
    const maxY = arena.bottom - player.radius - GAME_CONFIG.BOSS_ARENA_EDGE_PADDING_M;

    if (player.x <= minX) {
      player.x = minX;
      player.vx = Math.abs(player.vx) > 1 ? Math.abs(player.vx) : 35;
    } else if (player.x >= maxX) {
      player.x = maxX;
      player.vx = Math.abs(player.vx) > 1 ? -Math.abs(player.vx) : -35;
    }

    if (player.y <= minY) {
      player.y = minY;
      player.vy = Math.abs(player.vy) > 1 ? Math.abs(player.vy) : 35;
    } else if (player.y >= maxY) {
      player.y = maxY;
      player.vy = Math.abs(player.vy) > 1 ? -Math.abs(player.vy) : -35;
    }
  }

  if (player.recoilFlashTimer > 0) {
    player.recoilFlashTimer = Math.max(0, player.recoilFlashTimer - dt);
  }
}
