import { GAME_CONFIG } from '../../config/gameConfig';
import { EnergyStrike, GameWorldState } from '../../types/game';

function randomInterval(): number {
  return (
    GAME_CONFIG.ENERGY_STRIKE_MIN_INTERVAL_SEC +
    Math.random() *
      (GAME_CONFIG.ENERGY_STRIKE_MAX_INTERVAL_SEC - GAME_CONFIG.ENERGY_STRIKE_MIN_INTERVAL_SEC)
  );
}

function spawnEnergyStrike(world: GameWorldState): EnergyStrike {
  const { player } = world;
  const speed = Math.hypot(player.vx, player.vy);
  const moveAngle = speed > 10 ? Math.atan2(player.vy, player.vx) : Math.random() * Math.PI * 2;

  // Unpredictable scattered angle around surrounding visible space (slightly favoring ahead if moving)
  const spawnAngle =
    Math.random() < 0.55
      ? moveAngle + (Math.random() - 0.5) * 2.2
      : Math.random() * Math.PI * 2;

  const distFromPlayer = 75 + Math.random() * 245;
  const x = player.x + Math.cos(spawnAngle) * distFromPlayer;
  const y = player.y + Math.sin(spawnAngle) * distFromPlayer;

  const strikeAngle = Math.random() * Math.PI * 2;
  const length = 65 + Math.random() * 95;
  const duration = 0.9 + Math.random() * 0.65;

  return {
    id: world.nextEntityId++,
    x,
    y,
    endX: x + Math.cos(strikeAngle) * length,
    endY: y + Math.sin(strikeAngle) * length,
    angle: strikeAngle,
    length,
    elapsed: 0,
    duration,
    seed: Math.random() * 1000,
  };
}

/**
 * Seeds an initial sparse scatter of unpredictable energy strikes right after BB-55 is defeated.
 */
export function seedPostBB55EnergyStrikes(world: GameWorldState): void {
  world.energyStrikes = [];
  for (let i = 0; i < 6; i++) {
    const strike = spawnEnergyStrike(world);
    strike.elapsed = Math.random() * 0.3;
    world.energyStrikes.push(strike);
  }
  world.energyStrikeSpawnTimer = randomInterval();
}

/**
 * Updates journey energy strikes between BB-55 (5.5 km) and the Final Boss (8.0 km).
 * CRITICAL RULE: Purely visual dodge obstacles — causes zero damage, zero O2/ammo loss, and zero knockback.
 */
export function updateEnergyStrikes(world: GameWorldState, dt: number): void {
  if (!world.bb55Defeated || world.finalBossDefeated || world.phase !== 'EXPLORATION') {
    if (world.energyStrikes.length > 0) {
      world.energyStrikes = [];
    }
    return;
  }

  world.energyStrikeSpawnTimer -= dt;
  if (
    world.energyStrikeSpawnTimer <= 0 &&
    world.energyStrikes.length < GAME_CONFIG.ENERGY_STRIKE_MAX_ACTIVE
  ) {
    const burstCount = Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < burstCount; i++) {
      if (world.energyStrikes.length < GAME_CONFIG.ENERGY_STRIKE_MAX_ACTIVE) {
        world.energyStrikes.push(spawnEnergyStrike(world));
      }
    }
    world.energyStrikeSpawnTimer = randomInterval();
  }

  const active: EnergyStrike[] = [];
  for (const strike of world.energyStrikes) {
    strike.elapsed += dt;
    if (strike.elapsed < strike.duration) {
      active.push(strike);
    }
  }
  world.energyStrikes = active;
}
