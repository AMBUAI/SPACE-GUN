import { GAME_CONFIG } from '../../config/gameConfig';
import { soundEngine } from '../../services/soundEffects';
import { ArenaBounds, GameWorldState } from '../../types/game';
import { createFreshRunState } from './runManager';

export type TrainingStageId =
  | 'UP'
  | 'DOWN'
  | 'LEFT'
  | 'RIGHT'
  | 'DIAGONAL'
  | 'SHOOT_TARGETS'
  | 'COMBINED'
  | 'SPACE_TRAVEL';

export interface TrainingTarget {
  id: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlashTimer: number;
  pulsePhase: number;
}

export interface TrainingObstacle {
  id: number;
  x: number;
  y: number;
  radius: number;
}

export interface TrainingWaypoint {
  id: number;
  x: number;
  y: number;
  radius: number;
  label: string;
  cleared: boolean;
}

export interface TrainingStageMeta {
  id: TrainingStageId;
  stepNumber: number;
  totalSteps: number;
  category: string;
  title: string;
  instruction: string;
  secondaryNote: string;
}

export interface TrainingWorldState {
  stageIndex: number;
  stage: TrainingStageMeta;
  world: GameWorldState;
  targets: TrainingTarget[];
  obstacles: TrainingObstacle[];
  waypoints: TrainingWaypoint[];
  activeWaypointIndex: number;
  recommendedShotAngle: number | null;
  hasFiredRequiredDirection: boolean;
  stageCompleteDelayTimer: number;
  stageBannerText: string | null;
  allCompleted: boolean;
  totalTargetsForStage: number;
  targetsDestroyed: number;
}

export const TRAINING_STAGES: TrainingStageMeta[] = [
  {
    id: 'UP',
    stepNumber: 1,
    totalSteps: 8,
    category: 'Recoil Movement · 1/5',
    title: 'Travel Upwards',
    instruction: 'To travel upwards, shoot downwards.',
    secondaryNote: 'Aim below your astronaut and fire to propel upward into the beacon.',
  },
  {
    id: 'DOWN',
    stepNumber: 2,
    totalSteps: 8,
    category: 'Recoil Movement · 2/5',
    title: 'Travel Downwards',
    instruction: 'To travel downwards, shoot upwards.',
    secondaryNote: 'Aim above your astronaut and fire to propel downward into the beacon.',
  },
  {
    id: 'LEFT',
    stepNumber: 3,
    totalSteps: 8,
    category: 'Recoil Movement · 3/5',
    title: 'Travel Left',
    instruction: 'To travel left, shoot right.',
    secondaryNote: 'Aim right and fire—recoil pushes you across the chamber to the left.',
  },
  {
    id: 'RIGHT',
    stepNumber: 4,
    totalSteps: 8,
    category: 'Recoil Movement · 4/5',
    title: 'Travel Right',
    instruction: 'To travel right, shoot left.',
    secondaryNote: 'Aim left and fire—recoil pushes you cleanly to the right.',
  },
  {
    id: 'DIAGONAL',
    stepNumber: 5,
    totalSteps: 8,
    category: 'Recoil Movement · 5/5',
    title: 'Diagonal Travelling',
    instruction: 'Shoot diagonally opposite your destination to combine axes.',
    secondaryNote: 'Aim lower-left and fire to glide diagonally toward the upper-right beacon.',
  },
  {
    id: 'SHOOT_TARGETS',
    stepNumber: 6,
    totalSteps: 8,
    category: 'Weapon & Recoil Control',
    title: 'Target Shooting',
    instruction: 'Destroy all 3 stationary targets. Every shot attacks ahead and pushes you backwards.',
    secondaryNote: 'Shooting serves two purposes: destroying targets and moving via recoil.',
  },
  {
    id: 'COMBINED',
    stepNumber: 7,
    totalSteps: 8,
    category: 'Combined Qualification',
    title: 'Move & Shoot Challenge',
    instruction: 'Reposition around the training barriers via recoil and destroy all 5 targets.',
    secondaryNote: 'Barriers deflect bullets and rebound your suit safely—maneuver for clear shots.',
  },
  {
    id: 'SPACE_TRAVEL',
    stepNumber: 8,
    totalSteps: 8,
    category: 'Deep-Space Navigation',
    title: 'Open Space Travelling',
    instruction: 'Use repeated recoil bursts to steer around obstacles through all 3 orbital gates.',
    secondaryNote: 'Real missions demand long-range travel across open space, not just combat.',
  },
];

function createTrainingArena(width: number, height: number): ArenaBounds {
  return {
    left: -width / 2,
    right: width / 2,
    top: -height / 2,
    bottom: height / 2,
    centerX: 0,
    centerY: 0,
    width,
    height,
  };
}

export function createTrainingState(): TrainingWorldState {
  const world = createFreshRunState();
  world.phase = 'EXPLORATION';
  world.enemies = [];
  world.loot = [];
  world.asteroids = [];
  world.energyStrikes = [];

  const state: TrainingWorldState = {
    stageIndex: 0,
    stage: TRAINING_STAGES[0],
    world,
    targets: [],
    obstacles: [],
    waypoints: [],
    activeWaypointIndex: 0,
    recommendedShotAngle: Math.PI / 2,
    hasFiredRequiredDirection: false,
    stageCompleteDelayTimer: 0,
    stageBannerText: null,
    allCompleted: false,
    totalTargetsForStage: 0,
    targetsDestroyed: 0,
  };

  configureTrainingStage(state, 0);
  return state;
}

export function configureTrainingStage(state: TrainingWorldState, index: number): void {
  const meta = TRAINING_STAGES[index];
  state.stageIndex = index;
  state.stage = meta;
  state.hasFiredRequiredDirection = false;
  state.stageCompleteDelayTimer = 0;
  state.stageBannerText = null;
  state.targetsDestroyed = 0;
  state.totalTargetsForStage = 0;
  state.activeWaypointIndex = 0;

  const { world } = state;
  world.bullets = [];
  world.particles = [];
  world.notices = [];
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.x = 0;
  world.player.y = 0;
  world.player.health = GAME_CONFIG.MAX_HEALTH;
  world.player.oxygen = GAME_CONFIG.MAX_OXYGEN;
  world.player.ammo = GAME_CONFIG.INITIAL_AMMO;
  world.player.fireCooldown = 0;

  state.targets = [];
  state.obstacles = [];
  state.waypoints = [];
  state.recommendedShotAngle = null;

  switch (meta.id) {
    case 'UP': {
      world.arena = createTrainingArena(560, 340);
      world.player.y = 65;
      world.player.aimAngle = Math.PI / 2;
      state.recommendedShotAngle = Math.PI / 2; // Shoot down to travel up
      state.waypoints = [{ id: 1, x: 0, y: -90, radius: 42, label: 'UP BEACON', cleared: false }];
      break;
    }
    case 'DOWN': {
      world.arena = createTrainingArena(560, 340);
      world.player.y = -65;
      world.player.aimAngle = -Math.PI / 2;
      state.recommendedShotAngle = -Math.PI / 2; // Shoot up to travel down
      state.waypoints = [{ id: 1, x: 0, y: 90, radius: 42, label: 'DOWN BEACON', cleared: false }];
      break;
    }
    case 'LEFT': {
      world.arena = createTrainingArena(560, 340);
      world.player.x = 85;
      world.player.aimAngle = 0;
      state.recommendedShotAngle = 0; // Shoot right to travel left
      state.waypoints = [{ id: 1, x: -120, y: 0, radius: 42, label: 'LEFT BEACON', cleared: false }];
      break;
    }
    case 'RIGHT': {
      world.arena = createTrainingArena(560, 340);
      world.player.x = -85;
      world.player.aimAngle = Math.PI;
      state.recommendedShotAngle = Math.PI; // Shoot left to travel right
      state.waypoints = [{ id: 1, x: 120, y: 0, radius: 42, label: 'RIGHT BEACON', cleared: false }];
      break;
    }
    case 'DIAGONAL': {
      world.arena = createTrainingArena(600, 360);
      world.player.x = -110;
      world.player.y = 75;
      const dx = -1 - 1;
      const dy = 1 - -1;
      state.recommendedShotAngle = Math.atan2(dy, dx); // Lower-left (3pi/4) propels upper-right (-pi/4)
      world.player.aimAngle = state.recommendedShotAngle;
      state.waypoints = [
        { id: 1, x: 125, y: -85, radius: 46, label: 'DIAGONAL BEACON', cleared: false },
      ];
      break;
    }
    case 'SHOOT_TARGETS': {
      world.arena = createTrainingArena(620, 360);
      world.player.x = 0;
      world.player.y = 15;
      world.player.aimAngle = -Math.PI * 0.75;
      state.targets = [
        { id: 1, x: -165, y: -78, radius: 18, hp: 10, maxHp: 10, hitFlashTimer: 0, pulsePhase: 0 },
        { id: 2, x: 165, y: -78, radius: 18, hp: 10, maxHp: 10, hitFlashTimer: 0, pulsePhase: 1.4 },
        { id: 3, x: 0, y: 112, radius: 18, hp: 10, maxHp: 10, hitFlashTimer: 0, pulsePhase: 2.8 },
      ];
      state.totalTargetsForStage = state.targets.length;
      break;
    }
    case 'COMBINED': {
      world.arena = createTrainingArena(660, 380);
      world.player.x = 0;
      world.player.y = 0;
      world.player.aimAngle = 0;
      state.obstacles = [
        { id: 1, x: -105, y: -35, radius: 24 },
        { id: 2, x: 105, y: -35, radius: 24 },
        { id: 3, x: 0, y: 82, radius: 24 },
      ];
      state.targets = [
        { id: 1, x: -215, y: -110, radius: 17, hp: 10, maxHp: 10, hitFlashTimer: 0, pulsePhase: 0 },
        { id: 2, x: 215, y: -110, radius: 17, hp: 10, maxHp: 10, hitFlashTimer: 0, pulsePhase: 0.9 },
        { id: 3, x: -225, y: 105, radius: 17, hp: 10, maxHp: 10, hitFlashTimer: 0, pulsePhase: 1.8 },
        { id: 4, x: 225, y: 105, radius: 17, hp: 10, maxHp: 10, hitFlashTimer: 0, pulsePhase: 2.7 },
        { id: 5, x: 0, y: -130, radius: 17, hp: 10, maxHp: 10, hitFlashTimer: 0, pulsePhase: 3.6 },
      ];
      state.totalTargetsForStage = state.targets.length;
      break;
    }
    case 'SPACE_TRAVEL': {
      // Open-space follow camera mode! No arena cage, safe corridor with obstacles & 3 orbital gates
      world.arena = null;
      world.player.x = 0;
      world.player.y = 0;
      world.player.aimAngle = Math.PI; // Aim left to propel right toward Gate 1
      state.obstacles = [
        { id: 1, x: 130, y: -15, radius: 24 },
        { id: 2, x: 280, y: 45, radius: 26 },
        { id: 3, x: 420, y: -55, radius: 28 },
        { id: 4, x: 560, y: 20, radius: 25 },
        { id: 5, x: 690, y: -35, radius: 27 },
      ];
      state.waypoints = [
        { id: 1, x: 235, y: -75, radius: 46, label: 'GATE 01', cleared: false },
        { id: 2, x: 495, y: 72, radius: 46, label: 'GATE 02', cleared: false },
        { id: 3, x: 765, y: -65, radius: 50, label: 'GATE 03', cleared: false },
      ];
      break;
    }
  }
}

export function onTrainingPlayerShot(state: TrainingWorldState, shotAngle: number): void {
  const stageId = state.stage.id;
  if (stageId === 'UP' && Math.sin(shotAngle) > 0.35) {
    state.hasFiredRequiredDirection = true;
    state.world.notices.push({
      id: state.world.nextEntityId++,
      x: state.world.player.x,
      y: state.world.player.y - 24,
      text: '↑ RECOIL UP',
      color: '#38BDF8',
      life: 0.7,
      maxLife: 0.7,
    });
  } else if (stageId === 'DOWN' && Math.sin(shotAngle) < -0.35) {
    state.hasFiredRequiredDirection = true;
    state.world.notices.push({
      id: state.world.nextEntityId++,
      x: state.world.player.x,
      y: state.world.player.y + 24,
      text: '↓ RECOIL DOWN',
      color: '#38BDF8',
      life: 0.7,
      maxLife: 0.7,
    });
  } else if (stageId === 'LEFT' && Math.cos(shotAngle) > 0.35) {
    state.hasFiredRequiredDirection = true;
    state.world.notices.push({
      id: state.world.nextEntityId++,
      x: state.world.player.x - 24,
      y: state.world.player.y - 18,
      text: '← RECOIL LEFT',
      color: '#38BDF8',
      life: 0.7,
      maxLife: 0.7,
    });
  } else if (stageId === 'RIGHT' && Math.cos(shotAngle) < -0.35) {
    state.hasFiredRequiredDirection = true;
    state.world.notices.push({
      id: state.world.nextEntityId++,
      x: state.world.player.x + 24,
      y: state.world.player.y - 18,
      text: 'RECOIL RIGHT →',
      color: '#38BDF8',
      life: 0.7,
      maxLife: 0.7,
    });
  } else if (
    stageId === 'DIAGONAL' &&
    Math.cos(shotAngle) < -0.18 &&
    Math.sin(shotAngle) > 0.18
  ) {
    state.hasFiredRequiredDirection = true;
    state.world.notices.push({
      id: state.world.nextEntityId++,
      x: state.world.player.x + 20,
      y: state.world.player.y - 22,
      text: '↗ DIAGONAL THRUST',
      color: '#34D399',
      life: 0.75,
      maxLife: 0.75,
    });
  }
}

export function updateTrainingSimulation(state: TrainingWorldState, dt: number): void {
  const { world } = state;

  // Cooldowns & seamless training sim ammo replenishment (uses standard ammo & gun, never soft-locks)
  if (world.player.fireCooldown > 0) {
    world.player.fireCooldown = Math.max(0, world.player.fireCooldown - dt);
  }
  if (world.player.ammo <= 12) {
    world.player.ammo = GAME_CONFIG.INITIAL_AMMO;
  }
  world.player.health = GAME_CONFIG.MAX_HEALTH;
  world.player.oxygen = GAME_CONFIG.MAX_OXYGEN;

  // Obstacle collisions for player (safe zero-damage bounce)
  for (const obs of state.obstacles) {
    const dx = world.player.x - obs.x;
    const dy = world.player.y - obs.y;
    const minDist = world.player.radius + obs.radius;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.001 && dist < minDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      world.player.x = obs.x + nx * minDist;
      world.player.y = obs.y + ny * minDist;
      const radialVel = world.player.vx * nx + world.player.vy * ny;
      if (radialVel < 0) {
        world.player.vx -= 1.6 * radialVel * nx;
        world.player.vy -= 1.6 * radialVel * ny;
      }
      world.notices.push({
        id: world.nextEntityId++,
        x: obs.x + nx * (obs.radius + 10),
        y: obs.y + ny * (obs.radius + 10),
        text: 'DEFLECTED',
        color: '#94A3B8',
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  // Bullet collisions against obstacles & training targets
  const survivingBullets = [];
  for (const b of world.bullets) {
    let consumed = false;

    for (const obs of state.obstacles) {
      if (Math.hypot(b.x - obs.x, b.y - obs.y) <= b.radius + obs.radius) {
        consumed = true;
        for (let i = 0; i < 4; i++) {
          const ang = Math.random() * Math.PI * 2;
          world.particles.push({
            x: b.x,
            y: b.y,
            vx: Math.cos(ang) * 70,
            vy: Math.sin(ang) * 70,
            radius: 1.8,
            color: '#94A3B8',
            alpha: 1,
            life: 0.22,
            maxLife: 0.22,
          });
        }
        break;
      }
    }
    if (consumed) continue;

    for (let i = state.targets.length - 1; i >= 0; i--) {
      const target = state.targets[i];
      if (Math.hypot(b.x - target.x, b.y - target.y) <= b.radius + target.radius) {
        consumed = true;
        const dmg =
          GAME_CONFIG.PLAYER_BULLET_MIN_DAMAGE +
          Math.floor(
            Math.random() *
              (GAME_CONFIG.PLAYER_BULLET_MAX_DAMAGE - GAME_CONFIG.PLAYER_BULLET_MIN_DAMAGE + 1)
          );
        target.hp = Math.max(0, target.hp - dmg);
        target.hitFlashTimer = 0.16;

        for (let p = 0; p < 8; p++) {
          const ang = (Math.PI * 2 * p) / 8 + Math.random() * 0.3;
          const spd = 65 + Math.random() * 95;
          world.particles.push({
            x: target.x,
            y: target.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 2.2,
            color: target.hp === 0 ? '#34D399' : '#38BDF8',
            alpha: 1,
            life: 0.32,
            maxLife: 0.32,
          });
        }

        if (target.hp <= 0) {
          soundEngine.playBubblePop();
          state.targetsDestroyed += 1;
          world.notices.push({
            id: world.nextEntityId++,
            x: target.x,
            y: target.y - 16,
            text: 'TARGET DESTROYED',
            color: '#34D399',
            life: 0.85,
            maxLife: 0.85,
          });
          state.targets.splice(i, 1);
        } else {
          soundEngine.playEnemyHit();
          world.notices.push({
            id: world.nextEntityId++,
            x: target.x,
            y: target.y - 16,
            text: 'HIT!',
            color: '#38BDF8',
            life: 0.55,
            maxLife: 0.55,
          });
        }
        break;
      }
    }

    if (!consumed) {
      survivingBullets.push(b);
    }
  }
  world.bullets = survivingBullets;

  // Target animations
  for (const t of state.targets) {
    t.pulsePhase += dt * 3.5;
    if (t.hitFlashTimer > 0) t.hitFlashTimer = Math.max(0, t.hitFlashTimer - dt);
  }

  // Particles & notices
  world.particles = world.particles.filter((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    return p.life > 0;
  });
  world.notices = world.notices.filter((n) => {
    n.y -= 18 * dt;
    n.life -= dt;
    return n.life > 0;
  });

  // Handle stage completion hold timer before advancing to next exercise
  if (state.stageCompleteDelayTimer > 0) {
    state.stageCompleteDelayTimer -= dt;
    if (state.stageCompleteDelayTimer <= 0) {
      if (state.stageIndex < TRAINING_STAGES.length - 1) {
        configureTrainingStage(state, state.stageIndex + 1);
      } else {
        state.allCompleted = true;
      }
    }
    return;
  }

  // Evaluate completion criteria for current exercise
  let stageCleared = false;
  const { player } = world;
  const stageId = state.stage.id;

  if (
    stageId === 'UP' ||
    stageId === 'DOWN' ||
    stageId === 'LEFT' ||
    stageId === 'RIGHT' ||
    stageId === 'DIAGONAL'
  ) {
    const wp = state.waypoints[0];
    if (wp) {
      const dist = Math.hypot(player.x - wp.x, player.y - wp.y);
      if (dist <= wp.radius + player.radius * 0.5 && state.hasFiredRequiredDirection) {
        wp.cleared = true;
        stageCleared = true;
      }
    }
  } else if (stageId === 'SHOOT_TARGETS' || stageId === 'COMBINED') {
    if (state.targets.length === 0) {
      stageCleared = true;
    }
  } else if (stageId === 'SPACE_TRAVEL') {
    const activeWp = state.waypoints[state.activeWaypointIndex];
    if (activeWp) {
      const dist = Math.hypot(player.x - activeWp.x, player.y - activeWp.y);
      if (dist <= activeWp.radius + player.radius * 0.6) {
        activeWp.cleared = true;
        soundEngine.playPickup('OXYGEN');
        world.notices.push({
          id: world.nextEntityId++,
          x: activeWp.x,
          y: activeWp.y - 22,
          text: `${activeWp.label} CLEARED`,
          color: '#34D399',
          life: 0.9,
          maxLife: 0.9,
        });
        if (state.activeWaypointIndex < state.waypoints.length - 1) {
          state.activeWaypointIndex += 1;
        } else {
          stageCleared = true;
        }
      }
    }
  }

  if (stageCleared) {
    soundEngine.playTrainingStageClear();
    state.stageBannerText =
      state.stageIndex < TRAINING_STAGES.length - 1
        ? `${state.stage.title} Complete`
        : 'All Training Exercises Complete';
    state.stageCompleteDelayTimer = 1.05;
  }
}
