import { GAME_CONFIG } from '../../config/gameConfig';
import { soundEngine } from '../../services/soundEffects';
import { Enemy, GameWorldState, LootItem, LootType, SpacecraftObstacle } from '../../types/game';
import { circlesOverlap, distanceBetween } from './collisionSystem';

function isPositionClear(
  x: number,
  y: number,
  radius: number,
  spacecraft: SpacecraftObstacle,
  enemies: Enemy[],
  existingLoot: LootItem[]
): boolean {
  if (distanceBetween(x, y, spacecraft.x, spacecraft.y) < spacecraft.radius + radius + 35) {
    return false;
  }
  if (distanceBetween(x, y, 0, 0) < GAME_CONFIG.MIN_LOOT_SPAWN_DISTANCE_M) {
    return false;
  }
  for (const enemy of enemies) {
    if (distanceBetween(x, y, enemy.x, enemy.y) < enemy.radius + radius + 32) {
      return false;
    }
  }
  for (const item of existingLoot) {
    if (distanceBetween(x, y, item.x, item.y) < item.radius + radius + 85) {
      return false;
    }
  }
  return true;
}

/**
 * Generates randomized loot distributed across radial/angular bands of exploration space,
 * avoiding clumping, obstacles, and enemies.
 */
export function generateRandomizedLoot(
  spacecraft: SpacecraftObstacle,
  enemies: Enemy[],
  startEntityId: number
): { items: LootItem[]; nextEntityId: number } {
  const items: LootItem[] = [];
  let nextId = startEntityId;

  const types: LootType[] = [
    ...Array<LootType>(GAME_CONFIG.LOOT_COUNTS.AMMO).fill('AMMO'),
    ...Array<LootType>(GAME_CONFIG.LOOT_COUNTS.HEALTH).fill('HEALTH'),
    ...Array<LootType>(GAME_CONFIG.LOOT_COUNTS.OXYGEN).fill('OXYGEN'),
  ];

  // Fisher-Yates shuffle so type order across bands is randomized each run
  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }

  const total = types.length;
  const minR = GAME_CONFIG.MIN_LOOT_SPAWN_DISTANCE_M;
  const maxR = GAME_CONFIG.EXPLORATION_WORLD_RADIUS_M;

  for (let idx = 0; idx < total; idx++) {
    const type = types[idx];
    // Stratified radial ring + random jitter guarantees wide coverage across open space
    const ringFraction = (idx + Math.random()) / total;
    // Slight bias toward mid-range so exploration out to 3,500m stays well supplied
    const baseRadius = minR + Math.pow(ringFraction, 0.85) * (maxR - minR);

    let placed = false;
    for (let attempt = 0; attempt < 30; attempt++) {
      const r = Math.max(minR, Math.min(maxR, baseRadius + (Math.random() - 0.5) * 280));
      const angle = Math.random() * Math.PI * 2;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;

      if (isPositionClear(x, y, GAME_CONFIG.LOOT_RADIUS_M, spacecraft, enemies, items)) {
        items.push({
          id: nextId++,
          type,
          x,
          y,
          radius: GAME_CONFIG.LOOT_RADIUS_M,
          pulsePhase: Math.random() * Math.PI * 2,
          driftVx: (Math.random() - 0.5) * 3,
          driftVy: (Math.random() - 0.5) * 3,
        });
        placed = true;
        break;
      }
    }

    if (!placed) {
      const angle = Math.random() * Math.PI * 2;
      items.push({
        id: nextId++,
        type,
        x: Math.cos(angle) * baseRadius,
        y: Math.sin(angle) * baseRadius,
        radius: GAME_CONFIG.LOOT_RADIUS_M,
        pulsePhase: Math.random() * Math.PI * 2,
        driftVx: 0,
        driftVy: 0,
      });
    }
  }

  return { items, nextEntityId: nextId };
}

export function updateLoot(world: GameWorldState, dt: number): void {
  const { player } = world;
  const remaining: LootItem[] = [];

  for (const item of world.loot) {
    item.pulsePhase += dt * 3.2;
    item.x += item.driftVx * dt;
    item.y += item.driftVy * dt;

    if (circlesOverlap(player.x, player.y, player.radius, item.x, item.y, item.radius + 3)) {
      // Collect automatically on touch
      let label = '';
      let color = '#FFFFFF';

      if (item.type === 'AMMO') {
        player.ammo += GAME_CONFIG.AMMO_PACK_AMOUNT;
        label = `+${GAME_CONFIG.AMMO_PACK_AMOUNT} AMMO`;
        color = '#F59E0B';
      } else if (item.type === 'HEALTH') {
        const before = player.health;
        player.health = Math.min(
          player.maxHealth,
          player.health + GAME_CONFIG.HEALTH_PACK_RESTORE_AMOUNT
        );
        const gained = player.health - before;
        label = gained > 0 ? `+${gained} HP` : 'HP FULL';
        color = '#10B981';
      } else if (item.type === 'OXYGEN') {
        const before = player.oxygen;
        player.oxygen = Math.min(
          player.maxOxygen,
          player.oxygen + GAME_CONFIG.OXYGEN_PACK_RESTORE_AMOUNT
        );
        const gained = player.oxygen - before;
        label = gained > 0 ? `+${gained} O₂` : 'O₂ FULL';
        color = '#38BDF8';
      }

      world.stats.lootCollected += 1;
      soundEngine.playPickup(item.type);

      world.notices.push({
        id: world.nextEntityId++,
        x: item.x,
        y: item.y - 12,
        text: label,
        color,
        life: 0.9,
        maxLife: 0.9,
      });

      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        world.particles.push({
          x: item.x,
          y: item.y,
          vx: Math.cos(a) * 48,
          vy: Math.sin(a) * 48,
          radius: 2.2,
          color,
          alpha: 1,
          life: 0.35,
          maxLife: 0.35,
        });
      }
      continue;
    }

    remaining.push(item);
  }

  world.loot = remaining;
}
