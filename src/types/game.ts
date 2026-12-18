export type SkinToneId =
  | 'porcelain'
  | 'ivory'
  | 'sand'
  | 'olive'
  | 'caramel'
  | 'bronze'
  | 'espresso';

export type HairStyleId =
  | 'shortCrop'
  | 'sidePart'
  | 'wavy'
  | 'curly'
  | 'longStraight'
  | 'highBun'
  | 'buzz'
  | 'bald';

export type HairColorId =
  | 'obsidian'
  | 'darkBrown'
  | 'chestnut'
  | 'auburn'
  | 'blonde'
  | 'silver';

export type EyeColorId =
  | 'darkBrown'
  | 'hazel'
  | 'amber'
  | 'emerald'
  | 'oceanBlue'
  | 'slate';

export type FacialHairId = 'none' | 'stubble' | 'trimmedBeard' | 'mustache';

export type SuitTrimId = 'amber' | 'cobalt' | 'emerald' | 'crimson' | 'titanium';

export interface AppearanceConfig {
  skinTone: SkinToneId;
  hairStyle: HairStyleId;
  hairColor: HairColorId;
  eyeColor: EyeColorId;
  facialHair: FacialHairId;
  suitTrim: SuitTrimId;
  freckles: boolean;
}

/**
 * Persistent identity architecture designed to stay identical across registration,
 * gameplay, HUD portraits, boss encounters, and future cinematics/training scenes.
 */
export interface PlayerIdentity {
  id: string;
  name: string;
  appearance: AppearanceConfig;
  createdAt: number;
  updatedAt: number;
}

export type QualityLevel = 'high' | 'medium' | 'low';
export type AspectMode = 'fill' | '16:9';
export type TouchControlMode = 'auto' | 'always' | 'off';
export type TouchControlSize = 'compact' | 'standard' | 'large';
export type TouchControlLayout = 'left-aim' | 'right-aim';

export interface KeyBindings {
  fire: string;
  pause: string;
  switchBoss: string;
}

export interface TouchControlSettings {
  mode: TouchControlMode;
  size: TouchControlSize;
  layout: TouchControlLayout;
}

export interface GameSettings {
  // Audio
  soundEnabled: boolean;
  soundVolume: number; // 0..1 (kept synced with masterVolume for backward compatibility)
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  // Display
  fullscreen: boolean;
  resolutionScale: 1 | 0.85 | 0.7;
  aspectMode: AspectMode;
  // Graphics
  graphicsQuality: QualityLevel;
  effectsQuality: QualityLevel;
  particleEffects: boolean;
  showSpaceGrid: boolean;
  // Controls
  keyBindings: KeyBindings;
  touchControls: TouchControlSettings;
  // Gameplay
  screenShake: boolean;
  showControlHints: boolean;
}

export type GameScreen =
  | 'DASHBOARD'
  | 'REGISTRATION'
  | 'INTRO_MONTAGE'
  | 'TRAINING_TUTORIAL'
  | 'DEPARTURE_MONTAGE'
  | 'PLAYING';

export type MontageKind =
  | 'INTRO_LAUNCH'
  | 'TRAINING_DEPARTURE'
  | 'BOSS_OCTA842'
  | 'BOSS_BB55'
  | 'BOSS_FINAL'
  | 'VICTORY_EXTRACTION';

export type ActiveBossType = 'NONE' | 'OCTA_842' | 'BB_55' | 'FINAL_BOSS';

export type RunPhase =
  | 'EXPLORATION'
  | 'BOSS_TRANSITION'
  | 'BOSS_ARENA'
  | 'PAUSED'
  | 'DEATH_TRANSITION'
  | 'VICTORY_MONTAGE'
  | 'VICTORY';

export type DeathCause = 'HEALTH_DEPLETED' | 'OXYGEN_DEPLETED' | null;

export interface Vec2 {
  x: number;
  y: number;
}

export interface PlayerState {
  x: number; // world meters
  y: number;
  vx: number; // m/s
  vy: number;
  radius: number; // meters
  aimAngle: number; // radians (direction weapon points)
  health: number;
  maxHealth: number;
  oxygen: number;
  maxOxygen: number;
  oxygenTickAccumulator: number; // counts up to 2.0s
  ammo: number;
  fireCooldown: number;
  contactDamageCooldown: number;
  invulnerableFlashTimer: number;
  recoilFlashTimer: number;
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  lifeRemaining: number;
}

export type LootType = 'AMMO' | 'HEALTH' | 'OXYGEN';

export interface LootItem {
  id: number;
  type: LootType;
  x: number;
  y: number;
  radius: number;
  pulsePhase: number;
  driftVx: number;
  driftVy: number;
}

export type EnemyKind = 'SMALL_OCTOPUS' | 'BOSS_MINION';

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  tentaclePhase: number;
  wanderAngle: number;
  wanderTimer: number;
  hitFlashTimer: number;
}

export interface TentacleAttack {
  id: number;
  baseAngle: number; // angle relative to boss downward arc
  targetAngle: number;
  length: number;
  maxReach: number;
  width: number;
  elapsed: number;
  telegraphDuration: number;
  extendDuration: number;
  holdDuration: number;
  retractDuration: number;
  hasHitPlayer: boolean;
}

export interface BubbleProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  wobblePhase: number;
}

export interface BossState {
  name: string;
  active: boolean;
  x: number;
  y: number;
  baseY: number;
  radius: number;
  hp: number;
  maxHp: number;
  tentacleTimer: number; // triggers every 5s
  bubbleTimer: number; // triggers every 10s
  triggeredThresholds: number[]; // thresholds from [20, 40, 60, 80, 100]
  tentacles: TentacleAttack[];
  bubbles: BubbleProjectile[];
  hitFlashTimer: number;
  swayPhase: number;
}

export type BB55CloningPhase = 'IDLE' | 'STRETCHING' | 'SPLIT_FIRST' | 'SPLIT_SECOND';

export interface BB55Entity {
  id: number;
  slotIndex: number; // 0, 1, or 2
  isReal: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  radius: number;
  moonwalkPhase: number;
  steerTimer: number;
  hitRippleTimer: number;
  spawnMergeProgress: number; // 0 -> 1 during organic split emergence
  // Subtle anatomical clue: real BB-55 has a faint asymmetric left-shoulder dermal ridge
  hasAsymmetricRidge: boolean;
}

export interface BB55State {
  name: string;
  active: boolean;
  hp: number;
  maxHp: number;
  cloneTimer: number; // triggers cloning sequence every ~10s
  cloningPhase: BB55CloningPhase;
  cloningElapsed: number;
  entities: BB55Entity[];
  cloneCycleCount: number;
}

export interface EnergyStrike {
  id: number;
  x: number;
  y: number;
  endX: number;
  endY: number;
  angle: number;
  length: number;
  elapsed: number;
  duration: number;
  seed: number;
}

export interface SerpentSegment {
  x: number;
  y: number;
  radius: number;
}

export interface SerpentLaserAttack {
  targetX: number;
  targetY: number;
  elapsed: number;
  telegraphDuration: number;
  beamDuration: number;
  hasHitPlayer: boolean;
}

export type FinalBossAttackType = 'LASER' | 'SPIKES';

export interface SerpentSpikeProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  lifeRemaining: number;
}

export interface FinalBossState {
  active: boolean;
  hp: number;
  maxHp: number;
  headX: number;
  headY: number;
  headRadius: number;
  entranceCorner: 'TOP_LEFT' | 'TOP_RIGHT';
  entranceElapsed: number;
  entranceDuration: number;
  isCentered: boolean;
  segments: SerpentSegment[];
  attackTimer: number;
  nextAttackInterval: number;
  lastAttackType: FinalBossAttackType | null;
  consecutiveAttackCount: number;
  activeLaser: SerpentLaserAttack | null;
  spikes: SerpentSpikeProjectile[];
  spikeFlashTimer: number;
  hitFlashTimer: number;
  slitherPhase: number;
}

export interface ArenaBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
}

export interface CameraState {
  mode: 'EXPLORATION' | 'BOSS_ARENA';
  x: number;
  y: number;
  pixelsPerMeter: number;
  shakeTimer: number;
  shakeIntensity: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface FloatingNotice {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RunStats {
  elapsedTime: number;
  shotsFired: number;
  lootCollected: number;
  enemiesDefeated: number;
  bubblesDestroyed: number;
  maxDistanceMeters: number;
}

export interface SpacecraftObstacle {
  x: number;
  y: number;
  radius: number;
  rotation: number;
}

export interface AsteroidFragment {
  offsetX: number;
  offsetY: number;
  radius: number;
  angle: number;
}

export interface Asteroid {
  id: number;
  x: number;
  y: number;
  radius: number;
  rotation: number;
  rotSpeed: number;
  driftVx: number;
  driftVy: number;
  shapePoints: number[]; // radial multipliers for craggy rock silhouette
  craters: { x: number; y: number; r: number }[];
  fragments: AsteroidFragment[];
  hitFlashTimer: number;
}

export interface BriefingsShownMap {
  OCTA_842: boolean;
  BB_55: boolean;
  FINAL_BOSS: boolean;
}

export interface GameWorldState {
  phase: RunPhase;
  activeBossType: ActiveBossType;
  pendingBossType: ActiveBossType;
  briefingsShown: BriefingsShownMap;
  octaDefeated: boolean;
  bb55Defeated: boolean;
  finalBossDefeated: boolean;
  deathCause: DeathCause;
  player: PlayerState;
  spacecraft: SpacecraftObstacle;
  bullets: Bullet[];
  enemies: Enemy[];
  asteroids: Asteroid[];
  energyStrikes: EnergyStrike[];
  energyStrikeSpawnTimer: number;
  loot: LootItem[];
  boss: BossState;
  bb55: BB55State;
  finalBoss: FinalBossState;
  arena: ArenaBounds | null;
  camera: CameraState;
  particles: Particle[];
  notices: FloatingNotice[];
  stats: RunStats;
  transitionTimer: number;
  nextEntityId: number;
}
