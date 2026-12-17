import { GAME_CONFIG } from '../../config/gameConfig';
import { soundEngine } from '../../services/soundEffects';
import { DeathCause, GameWorldState } from '../../types/game';

/**
 * Updates independent Health and Oxygen systems.
 * Oxygen decreases by 1 point every 2 seconds (Spec §4).
 */
export function updateVitals(world: GameWorldState, dt: number): DeathCause {
  const { player } = world;

  if (player.fireCooldown > 0) {
    player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  }
  if (player.contactDamageCooldown > 0) {
    player.contactDamageCooldown = Math.max(0, player.contactDamageCooldown - dt);
  }
  if (player.invulnerableFlashTimer > 0) {
    player.invulnerableFlashTimer = Math.max(0, player.invulnerableFlashTimer - dt);
  }

  // Oxygen drain: exactly 1 point every 2 seconds
  player.oxygenTickAccumulator += dt;
  while (player.oxygenTickAccumulator >= GAME_CONFIG.OXYGEN_DRAIN_INTERVAL_SEC) {
    player.oxygenTickAccumulator -= GAME_CONFIG.OXYGEN_DRAIN_INTERVAL_SEC;
    player.oxygen = Math.max(0, player.oxygen - GAME_CONFIG.OXYGEN_DRAIN_AMOUNT);
    if (player.oxygen <= 0) {
      return 'OXYGEN_DEPLETED';
    }
  }

  if (player.health <= 0) {
    return 'HEALTH_DEPLETED';
  }

  return null;
}

export function applyDamageToPlayer(
  world: GameWorldState,
  amount: number,
  useContactCooldown = true
): boolean {
  const { player } = world;
  if (useContactCooldown && player.contactDamageCooldown > 0) {
    return false;
  }

  player.health = Math.max(0, player.health - amount);
  if (useContactCooldown) {
    player.contactDamageCooldown = GAME_CONFIG.PLAYER_CONTACT_COOLDOWN_SEC;
  }
  player.invulnerableFlashTimer = 0.35;
  world.camera.shakeTimer = 0.22;
  world.camera.shakeIntensity = 6;

  soundEngine.playPlayerHurt();

  world.notices.push({
    id: world.nextEntityId++,
    x: player.x,
    y: player.y - 18,
    text: `-${amount} HP`,
    color: '#EF4444',
    life: 0.75,
    maxLife: 0.75,
  });

  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
    const speed = 40 + Math.random() * 70;
    world.particles.push({
      x: player.x,
      y: player.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      radius: 2.2,
      color: '#EF4444',
      alpha: 1,
      life: 0.35,
      maxLife: 0.35,
    });
  }

  return true;
}
