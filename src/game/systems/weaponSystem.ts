import { GAME_CONFIG } from '../../config/gameConfig';
import { soundEngine } from '../../services/soundEffects';
import { ArenaBounds, GameWorldState } from '../../types/game';
import { applyRecoilImpulse } from './physicsSystem';

export function attemptPlayerFire(world: GameWorldState): boolean {
  const { player } = world;
  if (player.fireCooldown > 0) {
    return false;
  }

  if (player.ammo <= 0) {
    player.fireCooldown = GAME_CONFIG.FIRE_COOLDOWN_SEC;
    soundEngine.playEmptyClick();
    world.notices.push({
      id: world.nextEntityId++,
      x: player.x,
      y: player.y - 20,
      text: 'NO AMMO',
      color: '#EF4444',
      life: 0.7,
      maxLife: 0.7,
    });
    return false;
  }

  player.ammo = Math.max(0, player.ammo - 1);
  player.fireCooldown = GAME_CONFIG.FIRE_COOLDOWN_SEC;
  world.stats.shotsFired += 1;

  const muzzleOffset = player.radius + 7;
  const dirX = Math.cos(player.aimAngle);
  const dirY = Math.sin(player.aimAngle);

  world.bullets.push({
    id: world.nextEntityId++,
    x: player.x + dirX * muzzleOffset,
    y: player.y + dirY * muzzleOffset,
    vx: dirX * GAME_CONFIG.BULLET_SPEED_MPS + player.vx * 0.25,
    vy: dirY * GAME_CONFIG.BULLET_SPEED_MPS + player.vy * 0.25,
    radius: GAME_CONFIG.BULLET_RADIUS_M,
    lifeRemaining: GAME_CONFIG.BULLET_LIFETIME_SEC,
  });

  // Recoil moves player in the opposite direction of shot
  applyRecoilImpulse(player, player.aimAngle);

  // Muzzle & recoil sparks (amber blast + cyan plasma sparks)
  for (let i = 0; i < 8; i++) {
    const spread = (Math.random() - 0.5) * 0.85;
    const angle = player.aimAngle + spread;
    const speed = 75 + Math.random() * 135;
    world.particles.push({
      x: player.x + dirX * muzzleOffset,
      y: player.y + dirY * muzzleOffset,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 1.9 + Math.random() * 1.7,
      color: i % 3 === 0 ? '#FDE047' : i % 2 === 0 ? '#FB923C' : '#38BDF8',
      alpha: 1,
      life: 0.25,
      maxLife: 0.25,
    });
  }

  soundEngine.playShoot();
  return true;
}

export function updateBullets(world: GameWorldState, dt: number, arena: ArenaBounds | null): void {
  const remaining = [];
  for (const bullet of world.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.lifeRemaining -= dt;

    if (bullet.lifeRemaining <= 0) {
      continue;
    }

    if (arena) {
      if (
        bullet.x < arena.left - 10 ||
        bullet.x > arena.right + 10 ||
        bullet.y < arena.top - 10 ||
        bullet.y > arena.bottom + 10
      ) {
        continue;
      }
    }

    remaining.push(bullet);
  }
  world.bullets = remaining;
}
