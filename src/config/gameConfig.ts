import {
  AppearanceConfig,
  EyeColorId,
  HairColorId,
  SkinToneId,
  SuitTrimId,
} from '../types/game';

/**
 * Centralized configurable gameplay parameters.
 * Values explicitly mandated by the Space Gun specification are marked as fixed;
 * unconfirmed balance values are isolated here for easy tuning.
 */
export const GAME_CONFIG = {
  // Initial Player Stats (Spec §4)
  INITIAL_HEALTH: 100,
  MAX_HEALTH: 100,
  INITIAL_OXYGEN: 100,
  MAX_OXYGEN: 100,
  INITIAL_AMMO: 100,

  // Oxygen Depletion (Spec §4: -1 every 2 seconds)
  OXYGEN_DRAIN_AMOUNT: 1,
  OXYGEN_DRAIN_INTERVAL_SEC: 2.0,

  // Loot Values (Spec §5)
  AMMO_PACK_AMOUNT: 50, // Exact value mandated by spec
  HEALTH_PACK_RESTORE_AMOUNT: 25, // Configurable unconfirmed value
  OXYGEN_PACK_RESTORE_AMOUNT: 25, // Configurable unconfirmed value

  // Loot Distribution (Spec §5) - extends out past 8 km final perimeter
  EXPLORATION_WORLD_RADIUS_M: 8600,
  MIN_LOOT_SPAWN_DISTANCE_M: 95,
  SAFE_SPAWN_CLEARANCE_M: 55,
  LOOT_COUNTS: {
    AMMO: 86,
    HEALTH: 56,
    OXYGEN: 76,
  },
  LOOT_RADIUS_M: 10,

  // Player Physics & Recoil (Spec §2)
  PLAYER_RADIUS_M: 12,
  RECOIL_IMPULSE_MPS: 65, // impulse applied opposite to shot vector
  MAX_PLAYER_SPEED_MPS: 240,
  SPACE_LINEAR_DRAG: 0, // zero friction in outer space; velocity persists until countered by recoil or collision
  FIRE_COOLDOWN_SEC: 0.17,
  BULLET_SPEED_MPS: 480,
  BULLET_RADIUS_M: 3.5,
  BULLET_LIFETIME_SEC: 1.65,
  PLAYER_CONTACT_COOLDOWN_SEC: 0.9,

  // Exploration & Boss Triggers
  BOSS_TRIGGER_DISTANCE_METERS: 3500, // Exact: sqrt(X^2 + Y^2) >= 3500 (OCTA-842)
  BB55_TRIGGER_DISTANCE_METERS: 5500, // Exact: sqrt(X^2 + Y^2) >= 5500 (BB-55)
  FINAL_BOSS_TRIGGER_DISTANCE_METERS: 8000, // Exact: sqrt(X^2 + Y^2) >= 8000 (Nameless Serpent)
  SPACECRAFT_POS: { x: -75, y: 0, radius: 38, rotation: -0.22 },
  EXPLORATION_PIXELS_PER_METER: 2.1,

  // Ordinary Enemies - Small Octopuses (Spec §7)
  EXPLORATION_ENEMY_COUNT: 78,
  MIN_ENEMY_SPAWN_DISTANCE_M: 220,
  SMALL_OCTOPUS_RADIUS_M: 14,
  SMALL_OCTOPUS_EXPLORATION_HP: 1, // All small octopuses die in one bullet hit
  SMALL_OCTOPUS_MIN_DAMAGE: 3, // Spec §7: 3 to 5 HP
  SMALL_OCTOPUS_MAX_DAMAGE: 5,
  SMALL_OCTOPUS_AGGRO_RANGE_M: 280,
  SMALL_OCTOPUS_WANDER_SPEED_MPS: 38,
  SMALL_OCTOPUS_CHASE_SPEED_MPS: 86,

  // Player Damage (Spec §8)
  PLAYER_BULLET_MIN_DAMAGE: 5, // Spec §8: 5 to 7 HP
  PLAYER_BULLET_MAX_DAMAGE: 7,

  // First Boss - OCTA-842 (Finalized Health: 100 HP)
  BOSS_NAME: 'OCTA-842',
  BOSS_MAX_HP: 100, // Finalized OCTA-842 health
  BOSS_RADIUS_M: 42,
  BOSS_TRANSITION_DURATION_SEC: 1.8,

  // Fixed-Screen Boss Arena (Spec §8 & BB-55 §14)
  ARENA_WIDTH_M: 640,
  ARENA_HEIGHT_M: 360,
  BOSS_ARENA_EDGE_PADDING_M: 4,

  // OCTA-842 Attack Systems (Spec §8)
  BOSS_TENTACLE_INTERVAL_SEC: 5.0, // Every 5 seconds
  BOSS_TENTACLE_MAX_REACH_M: 165, // Short understandable reach beneath boss
  BOSS_TENTACLE_WIDTH_M: 15,
  BOSS_TENTACLE_DAMAGE: 12, // Configurable
  BOSS_TENTACLE_COUNT_PER_VOLLEY: 3,

  BOSS_BUBBLE_INTERVAL_SEC: 10.0, // Every 10 seconds
  BOSS_BUBBLE_COUNT_PER_VOLLEY: 4,
  BOSS_BUBBLE_SPEED_MPS: 96,
  BOSS_BUBBLE_RADIUS_M: 13,
  BOSS_BUBBLE_DAMAGE: 10, // Configurable

  // OCTA-842 Minion Spawning (every 20 HP lost -> 20, 40, 60, 80, 100)
  BOSS_MINION_HP_THRESHOLDS: [20, 40, 60, 80, 100] as const,
  BOSS_MINIONS_PER_THRESHOLD: 2,
  BOSS_MINION_HP: 1, // Killed with one successful bullet hit
  BOSS_MINION_RADIUS_M: 13,
  BOSS_MINION_CHASE_SPEED_MPS: 82,

  // Second Boss - BB-55: The Moonwalking Alien
  BB55_NAME: 'BB-55',
  BB55_MAX_HP: 200, // Finalized BB-55 health
  BB55_RADIUS_M: 25,
  BB55_CLONE_INTERVAL_SEC: 10.0, // Configurable (~10 seconds)
  BB55_STRETCH_DURATION_SEC: 0.75,
  BB55_SPLIT_STEP_DURATION_SEC: 0.75,
  BB55_MOONWALK_SPEED_MPS: 78,

  // Post-Boss-1 Asteroid Belt (Main Hurdle between 3.5 km and 5.5 km)
  POST_OCTA_ASTEROID_COUNT: 92,
  POST_OCTA_ASTEROID_MIN_DIST_M: 3650,
  POST_OCTA_ASTEROID_MAX_DIST_M: 5450,
  POST_OCTA_ASTEROID_MIN_RADIUS_M: 20,
  POST_OCTA_ASTEROID_MAX_RADIUS_M: 46,

  // Final Boss - Nameless Serpent (No name/designation shown in UI)
  FINAL_BOSS_MAX_HP: 300,
  FINAL_BOSS_HEAD_RADIUS_M: 34,
  FINAL_BOSS_ENTRANCE_DURATION_SEC: 2.8,
  FINAL_BOSS_ATTACK_MIN_INTERVAL_SEC: 5.0,
  FINAL_BOSS_ATTACK_MAX_INTERVAL_SEC: 6.0,
  FINAL_BOSS_LASER_TELEGRAPH_SEC: 1.05,
  FINAL_BOSS_LASER_BEAM_DURATION_SEC: 0.55,
  FINAL_BOSS_LASER_DAMAGE: 16,
  FINAL_BOSS_LASER_WIDTH_M: 12,
  FINAL_BOSS_SPIKE_COUNT: 5,
  FINAL_BOSS_SPIKE_SPEED_MPS: 235,
  FINAL_BOSS_SPIKE_RADIUS_M: 6,
  FINAL_BOSS_SPIKE_DAMAGE: 12,
  FINAL_BOSS_SPIKE_SPREAD_RAD: 0.44,
  FINAL_BOSS_SPIKE_LIFETIME_SEC: 3.5,
  FINAL_BOSS_SEGMENT_COUNT: 30,

  // Journey Hazards (BB-55 -> Final Boss: 5.5 km to 8.0 km, ZERO DAMAGE)
  ENERGY_STRIKE_MIN_INTERVAL_SEC: 0.42,
  ENERGY_STRIKE_MAX_INTERVAL_SEC: 1.15,
  ENERGY_STRIKE_MAX_ACTIVE: 14,
} as const;

export const SKIN_TONE_PALETTE: Record<
  SkinToneId,
  { label: string; base: string; shadow: string; highlight: string }
> = {
  porcelain: { label: 'Porcelain', base: '#F6DDD1', shadow: '#D9B19E', highlight: '#FFF2EB' },
  ivory: { label: 'Ivory', base: '#F0CBB4', shadow: '#CE9E82', highlight: '#FCE4D5' },
  sand: { label: 'Warm Sand', base: '#E2B38C', shadow: '#BE875D', highlight: '#F3CFAF' },
  olive: { label: 'Olive', base: '#CFA078', shadow: '#A7774F', highlight: '#E5BC96' },
  caramel: { label: 'Caramel', base: '#B47E56', shadow: '#8B5836', highlight: '#CB9972' },
  bronze: { label: 'Bronze', base: '#8B5A3C', shadow: '#653C24', highlight: '#A77454' },
  espresso: { label: 'Deep Espresso', base: '#5C3926', shadow: '#3D2316', highlight: '#784E37' },
};

export const HAIR_COLOR_PALETTE: Record<
  HairColorId,
  { label: string; primary: string; highlight: string }
> = {
  obsidian: { label: 'Black', primary: '#1A1C23', highlight: '#333845' },
  darkBrown: { label: 'Dark Brown', primary: '#3A261D', highlight: '#5B3E31' },
  chestnut: { label: 'Chestnut', primary: '#633B24', highlight: '#895638' },
  auburn: { label: 'Auburn', primary: '#873A26', highlight: '#B3553C' },
  blonde: { label: 'Blonde', primary: '#C9A25B', highlight: '#E5C581' },
  silver: { label: 'Silver', primary: '#9EA8B8', highlight: '#CFD8E6' },
};

export const EYE_COLOR_PALETTE: Record<EyeColorId, { label: string; iris: string }> = {
  darkBrown: { label: 'Dark Brown', iris: '#3F271B' },
  hazel: { label: 'Hazel', iris: '#7A6331' },
  amber: { label: 'Amber', iris: '#A86E24' },
  emerald: { label: 'Green', iris: '#2E7A58' },
  oceanBlue: { label: 'Blue', iris: '#2B6CB0' },
  slate: { label: 'Steel Gray', iris: '#5D6E82' },
};

export const SUIT_TRIM_PALETTE: Record<
  SuitTrimId,
  { label: string; primary: string; glow: string }
> = {
  amber: { label: 'Solar Amber', primary: '#F59E0B', glow: 'rgba(245, 158, 11, 0.35)' },
  cobalt: { label: 'Ion Cobalt', primary: '#0EA5E9', glow: 'rgba(14, 165, 233, 0.35)' },
  emerald: { label: 'Bio Emerald', primary: '#10B981', glow: 'rgba(16, 185, 129, 0.35)' },
  crimson: { label: 'Vanguard Red', primary: '#EF4444', glow: 'rgba(239, 68, 68, 0.35)' },
  titanium: { label: 'Titanium Gold', primary: '#E2E8F0', glow: 'rgba(226, 232, 240, 0.30)' },
};

export const DEFAULT_APPEARANCE: AppearanceConfig = {
  skinTone: 'sand',
  hairStyle: 'shortCrop',
  hairColor: 'darkBrown',
  eyeColor: 'hazel',
  facialHair: 'none',
  suitTrim: 'amber',
  freckles: false,
};
