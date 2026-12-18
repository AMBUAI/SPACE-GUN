export interface GameSpriteAssets {
  ship: HTMLImageElement;
  astronaut: HTMLImageElement;
  asteroids: HTMLImageElement[];
  lightnings: HTMLImageElement[];
  lootAmmo: HTMLImageElement;
  lootHealth: HTMLImageElement;
  lootOxygen: HTMLImageElement;
  octaBoss: HTMLImageElement;
  smallOctopuses: HTMLImageElement[];
  octaBubble: HTMLImageElement;
  octaVortex: HTMLImageElement;
  octaTentacle: HTMLImageElement;
  octaCore: HTMLImageElement;
  octaExplosion: HTMLImageElement;
  bb55Main: HTMLImageElement;
  bb55Clones: HTMLImageElement[];
  bb55WalkFrames: HTMLImageElement[];
  finalSerpentFull: HTMLImageElement;
  finalHeadFront: HTMLImageElement;
  finalHeadSide: HTMLImageElement;
  finalHeadNarrow: HTMLImageElement;
  finalTopStraight: HTMLImageElement;
  finalTopCurved: HTMLImageElement;
  finalTopSpiral: HTMLImageElement;
  finalVortex: HTMLImageElement;
  finalEnergyBurst: HTMLImageElement;
  finalEnergyRing: HTMLImageElement;
  finalHitSparks: HTMLImageElement[];
  finalTargetFrame: HTMLImageElement;
  finalBossIcon: HTMLImageElement;
  finalSkinBody: HTMLImageElement;
  finalSkinStrip: HTMLImageElement;
  finalSkinSegment: HTMLImageElement;
}

const SPRITE_PATHS = {
  ship: '/assets/sprites/ship.png',
  astronaut: '/assets/sprites/astronaut.png',
  asteroids: [
    '/assets/sprites/asteroid_1.png',
    '/assets/sprites/asteroid_2.png',
    '/assets/sprites/asteroid_3.png',
  ],
  lightnings: [
    '/assets/sprites/lightning_1.png',
    '/assets/sprites/lightning_2.png',
    '/assets/sprites/lightning_3.png',
  ],
  lootAmmo: '/assets/sprites/loot_ammo.png',
  lootHealth: '/assets/sprites/loot_health.png',
  lootOxygen: '/assets/sprites/loot_oxygen.png',
  octaBoss: '/assets/sprites/octa_boss.png',
  smallOctopuses: [
    '/assets/sprites/small_octo_1.png',
    '/assets/sprites/small_octo_2.png',
    '/assets/sprites/small_octo_3.png',
    '/assets/sprites/small_octo_4.png',
  ],
  octaBubble: '/assets/sprites/octa_bubble.png',
  octaVortex: '/assets/sprites/octa_vortex.png',
  octaTentacle: '/assets/sprites/octa_tentacle.png',
  octaCore: '/assets/sprites/octa_core.png',
  octaExplosion: '/assets/sprites/octa_explosion.png',
  bb55Main: '/assets/sprites/bb55_main.png',
  bb55Clones: [
    '/assets/sprites/bb55_clone_1.png',
    '/assets/sprites/bb55_clone_2.png',
  ],
  bb55WalkFrames: [
    '/assets/sprites/bb55_walk_1.png',
    '/assets/sprites/bb55_walk_2.png',
    '/assets/sprites/bb55_walk_3.png',
    '/assets/sprites/bb55_walk_4.png',
  ],
  finalSerpentFull: '/assets/sprites/final_serpent_full.png',
  finalHeadFront: '/assets/sprites/final_head_front.png',
  finalHeadSide: '/assets/sprites/final_head_side.png',
  finalHeadNarrow: '/assets/sprites/final_head_narrow.png',
  finalTopStraight: '/assets/sprites/final_top_straight.png',
  finalTopCurved: '/assets/sprites/final_top_curved.png',
  finalTopSpiral: '/assets/sprites/final_top_spiral.png',
  finalVortex: '/assets/sprites/final_vortex.png',
  finalEnergyBurst: '/assets/sprites/final_energy_burst.png',
  finalEnergyRing: '/assets/sprites/final_energy_ring.png',
  finalHitSparks: [
    '/assets/sprites/final_hit_spark_1.png',
    '/assets/sprites/final_hit_spark_2.png',
  ],
  finalTargetFrame: '/assets/sprites/final_target_frame.png',
  finalBossIcon: '/assets/sprites/final_boss_icon.png',
  finalSkinBody: '/assets/sprites/final_skin_body.png',
  finalSkinStrip: '/assets/sprites/final_skin_strip.png',
  finalSkinSegment: '/assets/sprites/final_skin_segment.png',
} as const;

let cachedSprites: GameSpriteAssets | null = null;

function loadSprite(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

export function isSpriteReady(img: HTMLImageElement | null | undefined): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

/**
 * Lazily creates and caches preloaded Image instances for all cropped game sprites.
 * Safe to call from both Main GameCanvas and ISROTrainingArena renderers.
 */
export function getGameSprites(): GameSpriteAssets {
  if (!cachedSprites) {
    cachedSprites = {
      ship: loadSprite(SPRITE_PATHS.ship),
      astronaut: loadSprite(SPRITE_PATHS.astronaut),
      asteroids: SPRITE_PATHS.asteroids.map(loadSprite),
      lightnings: SPRITE_PATHS.lightnings.map(loadSprite),
      lootAmmo: loadSprite(SPRITE_PATHS.lootAmmo),
      lootHealth: loadSprite(SPRITE_PATHS.lootHealth),
      lootOxygen: loadSprite(SPRITE_PATHS.lootOxygen),
      octaBoss: loadSprite(SPRITE_PATHS.octaBoss),
      smallOctopuses: SPRITE_PATHS.smallOctopuses.map(loadSprite),
      octaBubble: loadSprite(SPRITE_PATHS.octaBubble),
      octaVortex: loadSprite(SPRITE_PATHS.octaVortex),
      octaTentacle: loadSprite(SPRITE_PATHS.octaTentacle),
      octaCore: loadSprite(SPRITE_PATHS.octaCore),
      octaExplosion: loadSprite(SPRITE_PATHS.octaExplosion),
      bb55Main: loadSprite(SPRITE_PATHS.bb55Main),
      bb55Clones: SPRITE_PATHS.bb55Clones.map(loadSprite),
      bb55WalkFrames: SPRITE_PATHS.bb55WalkFrames.map(loadSprite),
      finalSerpentFull: loadSprite(SPRITE_PATHS.finalSerpentFull),
      finalHeadFront: loadSprite(SPRITE_PATHS.finalHeadFront),
      finalHeadSide: loadSprite(SPRITE_PATHS.finalHeadSide),
      finalHeadNarrow: loadSprite(SPRITE_PATHS.finalHeadNarrow),
      finalTopStraight: loadSprite(SPRITE_PATHS.finalTopStraight),
      finalTopCurved: loadSprite(SPRITE_PATHS.finalTopCurved),
      finalTopSpiral: loadSprite(SPRITE_PATHS.finalTopSpiral),
      finalVortex: loadSprite(SPRITE_PATHS.finalVortex),
      finalEnergyBurst: loadSprite(SPRITE_PATHS.finalEnergyBurst),
      finalEnergyRing: loadSprite(SPRITE_PATHS.finalEnergyRing),
      finalHitSparks: SPRITE_PATHS.finalHitSparks.map(loadSprite),
      finalTargetFrame: loadSprite(SPRITE_PATHS.finalTargetFrame),
      finalBossIcon: loadSprite(SPRITE_PATHS.finalBossIcon),
      finalSkinBody: loadSprite(SPRITE_PATHS.finalSkinBody),
      finalSkinStrip: loadSprite(SPRITE_PATHS.finalSkinStrip),
      finalSkinSegment: loadSprite(SPRITE_PATHS.finalSkinSegment),
    };
  }
  return cachedSprites;
}
