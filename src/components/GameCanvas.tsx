import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { GAME_CONFIG } from '../config/gameConfig';
import { getGameSprites } from '../game/renderer/gameSprites';
import { renderGameWorld } from '../game/renderer/spriteRenderer';
import {
  handleBulletAsteroidCollisions,
  updateAsteroids,
} from '../game/systems/asteroidSystem';
import {
  initializeBB55Encounter,
  resumeExplorationAfterBB55,
  updateBB55Arena,
} from '../game/systems/bb55System';
import {
  checkBossDistanceTrigger,
  initializeBossEncounter,
  resumeExplorationAfterOcta,
  updateBossArena,
} from '../game/systems/bossSystem';
import {
  CameraViewportInsets,
  screenToWorld,
  updateCamera,
} from '../game/systems/cameraSystem';
import { handleBulletEnemyCollisions, updateEnemies } from '../game/systems/enemySystem';
import { updateEnergyStrikes } from '../game/systems/energyStrikeSystem';
import {
  initializeFinalBossEncounter,
  updateFinalBossArena,
} from '../game/systems/finalBossSystem';
import { updateLoot } from '../game/systems/lootSystem';
import { updatePlayerPhysics } from '../game/systems/physicsSystem';
import { createFreshRunState } from '../game/systems/runManager';
import { updateVitals } from '../game/systems/vitalsSystem';
import { attemptPlayerFire, updateBullets } from '../game/systems/weaponSystem';
import { useViewportInfo, ViewportInfo } from '../hooks/useViewportInfo';
import { soundEngine } from '../services/soundEffects';
import {
  ActiveBossType,
  DeathCause,
  GameSettings,
  GameWorldState,
  PlayerIdentity,
  RunPhase,
} from '../types/game';
import { BossBriefingOverlay } from './BossBriefingOverlay';
import { GameHUD, HudSnapshot } from './GameHUD';
import { RunOverlay } from './RunOverlay';
import { TheLastMissionMontage } from './TheLastMissionMontage';

interface GameCanvasProps {
  identity: PlayerIdentity;
  settings: GameSettings;
  onToggleSound: () => void;
  onEditIdentity: () => void;
  onReplayIntro: () => void;
  onDeathToDashboard: () => void;
  onReturnToDashboard: () => void;
}

const DEATH_TRANSITION_MS = 1150;

function buildHudSnapshot(world: GameWorldState): HudSnapshot {
  const isBB55 = world.activeBossType === 'BB_55';
  const isFinalBoss = world.activeBossType === 'FINAL_BOSS';
  const bossActive = world.activeBossType !== 'NONE';
  return {
    health: world.player.health,
    maxHealth: world.player.maxHealth,
    oxygen: world.player.oxygen,
    maxOxygen: world.player.maxOxygen,
    ammo: world.player.ammo,
    distanceMeters: Math.hypot(world.player.x, world.player.y),
    speedMps: Math.hypot(world.player.vx, world.player.vy),
    phase: world.phase,
    activeBossType: world.activeBossType,
    octaDefeated: world.octaDefeated,
    bb55Defeated: world.bb55Defeated,
    bossName: isFinalBoss ? '' : isBB55 ? world.bb55.name : world.boss.name,
    bossHp: isFinalBoss
      ? world.finalBoss.hp
      : isBB55
        ? world.bb55.hp
        : world.boss.hp,
    bossMaxHp: isFinalBoss
      ? world.finalBoss.maxHp
      : isBB55
        ? world.bb55.maxHp
        : world.boss.maxHp,
    bossActive,
    posX: world.player.x,
    posY: world.player.y,
  };
}

function computeCameraInsets(
  world: GameWorldState,
  viewport: ViewportInfo
): CameraViewportInsets {
  const isCompactLayout = viewport.isPhoneLayout || viewport.width < 880;
  if (!isCompactLayout) {
    return { topPx: 0, bottomPx: 0, sidePx: 0, isPhoneLayout: false };
  }

  const bossActive = world.activeBossType !== 'NONE';
  if (viewport.orientation === 'portrait') {
    return {
      topPx: bossActive ? 136 : 102,
      bottomPx: 32,
      sidePx: 10,
      isPhoneLayout: isCompactLayout,
    };
  }

  // Landscape mobile: compact HUD and bottom tap notice clearance
  return {
    topPx: bossActive ? 98 : 66,
    bottomPx: 26,
    sidePx: 12,
    isPhoneLayout: isCompactLayout,
  };
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  identity,
  settings,
  onToggleSound,
  onEditIdentity,
  onReplayIntro,
  onDeathToDashboard,
  onReturnToDashboard,
}) => {
  const viewportInfo = useViewportInfo();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<GameWorldState>(createFreshRunState());
  const phaseBeforePauseRef = useRef<RunPhase>('EXPLORATION');

  // Independent firing sources so direct tap/click and keyboard never conflict
  const keyFiringRef = useRef(false);
  const canvasPointerFiringRef = useRef(false);
  const canvasPointerIdRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<'mouse' | 'touch' | 'pen'>(
    viewportInfo.isTouchCapable ? 'touch' : 'mouse'
  );

  const mouseScreenRef = useRef({ x: 640, y: 360 });
  const viewportRef = useRef({ width: window.innerWidth, height: window.innerHeight });
  const viewportInfoRef = useRef<ViewportInfo>(viewportInfo);
  const arenaImageRef = useRef<HTMLImageElement | null>(null);
  const deathTriggeredRef = useRef(false);
  const deathTimerRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(worldRef.current));
  const [overlayState, setOverlayState] = useState<{
    phase: RunPhase;
    pendingBossType: ActiveBossType;
    deathCause: DeathCause;
    stats: GameWorldState['stats'];
    octaHp: number;
    bb55Hp: number;
    finalBossHp: number;
  }>({
    phase: worldRef.current.phase,
    pendingBossType: worldRef.current.pendingBossType,
    deathCause: null,
    stats: { ...worldRef.current.stats },
    octaHp: worldRef.current.boss.hp,
    bb55Hp: worldRef.current.bb55.hp,
    finalBossHp: worldRef.current.finalBoss.hp,
  });
  const [showControlHint, setShowControlHint] = useState(() => settings.showControlHints);
  const [portraitHintDismissed, setPortraitHintDismissed] = useState(false);

  useEffect(() => {
    viewportInfoRef.current = viewportInfo;
  }, [viewportInfo]);

  const clearAllFiring = useCallback(() => {
    keyFiringRef.current = false;
    canvasPointerFiringRef.current = false;
    canvasPointerIdRef.current = null;
  }, []);

  const syncOverlay = useCallback((world: GameWorldState) => {
    setOverlayState({
      phase: world.phase,
      pendingBossType: world.pendingBossType,
      deathCause: world.deathCause,
      stats: { ...world.stats },
      octaHp: world.boss.hp,
      bb55Hp: world.bb55.hp,
      finalBossHp: world.finalBoss.hp,
    });
    setHud(buildHudSnapshot(world));
  }, []);

  /**
   * Mandatory Death-to-Dashboard flow:
   * Immediately halts gameplay, disables all input, plays a brief non-interactive fade transition,
   * and returns the player straight to the Main Dashboard (zero Game Over / Retry / Continue buttons).
   */
  const triggerDeathTransition = useCallback(
    (world: GameWorldState, cause: Exclude<DeathCause, null>) => {
      if (deathTriggeredRef.current) return;
      deathTriggeredRef.current = true;
      clearAllFiring();
      world.deathCause = cause;
      world.phase = 'DEATH_TRANSITION';
      soundEngine.playDeathSignalLost();
      syncOverlay(world);

      if (deathTimerRef.current !== null) {
        window.clearTimeout(deathTimerRef.current);
      }
      deathTimerRef.current = window.setTimeout(() => {
        deathTimerRef.current = null;
        onDeathToDashboard();
      }, DEATH_TRANSITION_MS);
    },
    [clearAllFiring, onDeathToDashboard, syncOverlay]
  );

  useEffect(() => {
    return () => {
      if (deathTimerRef.current !== null) {
        window.clearTimeout(deathTimerRef.current);
        deathTimerRef.current = null;
      }
    };
  }, []);

  const handleRestartRun = useCallback(() => {
    if (deathTimerRef.current !== null) {
      window.clearTimeout(deathTimerRef.current);
      deathTimerRef.current = null;
    }
    deathTriggeredRef.current = false;
    const fresh = createFreshRunState();
    worldRef.current = fresh;
    phaseBeforePauseRef.current = 'EXPLORATION';
    clearAllFiring();
    setShowControlHint(settings.showControlHints);
    syncOverlay(fresh);
  }, [clearAllFiring, settings.showControlHints, syncOverlay]);

  const handlePause = useCallback(() => {
    if (deathTriggeredRef.current) return;
    const world = worldRef.current;
    if (world.phase === 'EXPLORATION' || world.phase === 'BOSS_ARENA') {
      phaseBeforePauseRef.current = world.phase;
      world.phase = 'PAUSED';
      clearAllFiring();
      syncOverlay(world);
    } else if (world.phase === 'PAUSED') {
      world.phase = phaseBeforePauseRef.current;
      syncOverlay(world);
    }
  }, [clearAllFiring, syncOverlay]);

  const handleSwitchBossShortcut = useCallback(() => {
    if (deathTriggeredRef.current) return;
    const world = worldRef.current;
    const validPhase =
      world.phase === 'EXPLORATION' ||
      world.phase === 'BOSS_ARENA' ||
      world.phase === 'BOSS_TRANSITION';
    if (!validPhase) {
      return;
    }

    clearAllFiring();

    if (world.activeBossType === 'OCTA_842') {
      world.octaDefeated = true;
      world.boss.hp = 0;
      world.bb55Defeated = false;
      world.finalBossDefeated = false;
      world.player.x = GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS;
      world.player.y = 0;
      world.player.vx = 0;
      world.player.vy = 0;
      world.stats.maxDistanceMeters = Math.max(
        world.stats.maxDistanceMeters,
        GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS
      );
      initializeBB55Encounter(world, world.briefingsShown.BB_55);
    } else if (world.activeBossType === 'BB_55') {
      world.octaDefeated = true;
      world.boss.hp = 0;
      world.bb55Defeated = true;
      world.bb55.hp = 0;
      world.finalBossDefeated = false;
      world.player.x = GAME_CONFIG.FINAL_BOSS_TRIGGER_DISTANCE_METERS;
      world.player.y = 0;
      world.player.vx = 0;
      world.player.vy = 0;
      world.stats.maxDistanceMeters = Math.max(
        world.stats.maxDistanceMeters,
        GAME_CONFIG.FINAL_BOSS_TRIGGER_DISTANCE_METERS
      );
      initializeFinalBossEncounter(world, world.briefingsShown.FINAL_BOSS);
    } else if (world.activeBossType === 'FINAL_BOSS') {
      world.octaDefeated = false;
      world.bb55Defeated = false;
      world.finalBossDefeated = false;
      world.player.x = GAME_CONFIG.BOSS_TRIGGER_DISTANCE_METERS;
      world.player.y = 0;
      world.player.vx = 0;
      world.player.vy = 0;
      initializeBossEncounter(world, world.briefingsShown.OCTA_842);
    } else if (!world.octaDefeated) {
      world.player.x = GAME_CONFIG.BOSS_TRIGGER_DISTANCE_METERS;
      world.player.y = 0;
      world.player.vx = 0;
      world.player.vy = 0;
      world.stats.maxDistanceMeters = Math.max(
        world.stats.maxDistanceMeters,
        GAME_CONFIG.BOSS_TRIGGER_DISTANCE_METERS
      );
      initializeBossEncounter(world, world.briefingsShown.OCTA_842);
    } else if (!world.bb55Defeated) {
      world.bb55Defeated = false;
      world.player.x = GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS;
      world.player.y = 0;
      world.player.vx = 0;
      world.player.vy = 0;
      world.stats.maxDistanceMeters = Math.max(
        world.stats.maxDistanceMeters,
        GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS
      );
      initializeBB55Encounter(world, world.briefingsShown.BB_55);
    } else {
      world.finalBossDefeated = false;
      world.player.x = GAME_CONFIG.FINAL_BOSS_TRIGGER_DISTANCE_METERS;
      world.player.y = 0;
      world.player.vx = 0;
      world.player.vy = 0;
      world.stats.maxDistanceMeters = Math.max(
        world.stats.maxDistanceMeters,
        GAME_CONFIG.FINAL_BOSS_TRIGGER_DISTANCE_METERS
      );
      initializeFinalBossEncounter(world, world.briefingsShown.FINAL_BOSS);
    }

    const { width: vw, height: vh } = viewportRef.current;
    const insets = computeCameraInsets(world, viewportInfoRef.current);
    updateCamera(world.camera, world.player, world.arena, vw, vh, 0, insets);
    syncOverlay(world);
  }, [clearAllFiring, syncOverlay]);

  const handleBossMontageComplete = useCallback(() => {
    const world = worldRef.current;
    if (world.phase === 'BOSS_TRANSITION') {
      world.phase = 'BOSS_ARENA';
      clearAllFiring();
      syncOverlay(world);
    }
  }, [clearAllFiring, syncOverlay]);

  const handleVictoryMontageComplete = useCallback(() => {
    const world = worldRef.current;
    if (world.phase === 'VICTORY_MONTAGE') {
      world.phase = 'VICTORY';
      syncOverlay(world);
    }
  }, [syncOverlay]);

  // Preload in-game deep-space background image and cropped sprite sheets
  useEffect(() => {
    const img = new Image();
    img.src = '/assets/aistudio/image_7b0d95db.png';
    arenaImageRef.current = img;
    getGameSprites();
  }, []);

  // Fade initial movement hint gently after 8 seconds
  useEffect(() => {
    if (!showControlHint) return;
    const timer = window.setTimeout(() => setShowControlHint(false), 8000);
    return () => window.clearTimeout(timer);
  }, [showControlHint]);

  // Fixed mission keyboard controls (Space to fire/recoil, Esc or P to pause, S to cycle bosses for testing)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (deathTriggeredRef.current) return;
      const phase = worldRef.current.phase;
      if (
        phase === 'DEATH_TRANSITION' ||
        phase === 'VICTORY_MONTAGE' ||
        phase === 'VICTORY'
      ) {
        return;
      }

      if (e.code === 'KeyS' && !e.repeat) {
        e.preventDefault();
        handleSwitchBossShortcut();
        return;
      }

      if (phase === 'BOSS_TRANSITION') {
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        handlePause();
      } else if (e.code === 'Space') {
        e.preventDefault();
        keyFiringRef.current = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        keyFiringRef.current = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handlePause, handleSwitchBossShortcut]);

  // Canvas resize, orientation adaptability & 60fps simulation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateCanvasSize = () => {
      const tier = viewportInfoRef.current.hardwareTier;
      const maxDprForDevice =
        tier === 'low' || settings.graphicsQuality === 'low'
          ? 1.25
          : tier === 'medium' || settings.graphicsQuality === 'medium'
            ? 1.5
            : 2;
      const baseDpr = Math.min(window.devicePixelRatio || 1, maxDprForDevice);
      const effectiveDpr = Math.max(0.75, baseDpr * settings.resolutionScale);
      const rect = container.getBoundingClientRect();
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      viewportRef.current = { width: w, height: h };
      canvas.width = Math.floor(w * effectiveDpr);
      canvas.height = Math.floor(h * effectiveDpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(effectiveDpr, 0, 0, effectiveDpr, 0, 0);
    };

    updateCanvasSize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateCanvasSize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', updateCanvasSize);
    window.addEventListener('orientationchange', updateCanvasSize);
    window.visualViewport?.addEventListener('resize', updateCanvasSize);
    document.addEventListener('fullscreenchange', updateCanvasSize);
    document.addEventListener('webkitfullscreenchange', updateCanvasSize as EventListener);

    let lastTime = performance.now();
    let hudAccumulator = 0;
    let frameId = 0;

    const stepSimulation = (world: GameWorldState, dt: number) => {
      const { width: vw, height: vh } = viewportRef.current;
      const liveViewport = viewportInfoRef.current;
      const insets = computeCameraInsets(world, liveViewport);

      if (world.phase === 'DEATH_TRANSITION') {
        return;
      }

      if (world.phase === 'BOSS_TRANSITION') {
        updateCamera(world.camera, world.player, world.arena, vw, vh, dt, insets);
        return;
      }

      if (world.phase !== 'EXPLORATION' && world.phase !== 'BOSS_ARENA') {
        return;
      }

      world.stats.elapsedTime += dt;

      // Aim toward pointer/tap position; shooting propels the player in the opposite direction
      const worldCursor = screenToWorld(
        mouseScreenRef.current.x,
        mouseScreenRef.current.y,
        vw,
        vh,
        world.camera
      );
      world.player.aimAngle = Math.atan2(
        worldCursor.y - world.player.y,
        worldCursor.x - world.player.x
      );

      // Firing & Recoil Propulsion from direct tap/click or keyboard
      if (keyFiringRef.current || canvasPointerFiringRef.current) {
        attemptPlayerFire(world);
      }

      // Independent Health & Oxygen systems
      const deathCause = updateVitals(world, dt);
      if (deathCause) {
        triggerDeathTransition(world, deathCause);
        return;
      }

      // Physics & Arena boundary bounce
      updatePlayerPhysics(
        world.player,
        dt,
        world.arena,
        world.phase === 'EXPLORATION' ? world.spacecraft : null,
        world.phase === 'EXPLORATION' ? world.asteroids : []
      );

      // Bullets
      updateBullets(world, dt, world.arena);

      // Mode-specific systems
      if (world.phase === 'EXPLORATION') {
        updateLoot(world, dt);
        updateAsteroids(world, dt);
        updateEnergyStrikes(world, dt);
        updateEnemies(world, dt, null);
        handleBulletAsteroidCollisions(world);
        handleBulletEnemyCollisions(world);

        const trigger = checkBossDistanceTrigger(world);
        if (trigger === 'OCTA_842') {
          initializeBossEncounter(world);
          clearAllFiring();
          syncOverlay(world);
          return;
        }
        if (trigger === 'BB_55') {
          initializeBB55Encounter(world);
          clearAllFiring();
          syncOverlay(world);
          return;
        }
        if (trigger === 'FINAL_BOSS') {
          initializeFinalBossEncounter(world);
          clearAllFiring();
          syncOverlay(world);
          return;
        }
      } else if (world.phase === 'BOSS_ARENA') {
        if (world.activeBossType === 'OCTA_842') {
          updateEnemies(world, dt, world.arena);
          handleBulletEnemyCollisions(world);
          const octaDefeated = updateBossArena(world, dt);
          if (octaDefeated) {
            resumeExplorationAfterOcta(world);
            soundEngine.playVictory();
            syncOverlay(world);
            return;
          }
        } else if (world.activeBossType === 'BB_55') {
          const bb55Defeated = updateBB55Arena(world, dt);
          if (bb55Defeated) {
            resumeExplorationAfterBB55(world);
            soundEngine.playVictory();
            syncOverlay(world);
            return;
          }
        } else if (world.activeBossType === 'FINAL_BOSS') {
          const finalDefeated = updateFinalBossArena(world, dt);
          if (finalDefeated) {
            world.finalBossDefeated = true;
            world.finalBoss.active = false;
            world.finalBoss.activeLaser = null;
            world.finalBoss.spikes = [];
            const allThreeBossesDefeated =
              world.octaDefeated && world.bb55Defeated && world.finalBossDefeated;
            world.phase = allThreeBossesDefeated ? 'VICTORY_MONTAGE' : 'VICTORY';
            clearAllFiring();
            if (!allThreeBossesDefeated) {
              soundEngine.playVictory();
            }
            syncOverlay(world);
            return;
          }
        }
      }

      if (world.player.health <= 0) {
        triggerDeathTransition(world, 'HEALTH_DEPLETED');
        return;
      }

      // Particles & floating notices (capped on constrained mobile hardware for steady FPS)
      if (settings.particleEffects) {
        const maxParticles =
          liveViewport.hardwareTier === 'low' || settings.graphicsQuality === 'low'
            ? 36
            : liveViewport.hardwareTier === 'medium'
              ? 80
              : 180;
        const alive = world.particles.filter((p) => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          return p.life > 0;
        });
        world.particles =
          alive.length > maxParticles ? alive.slice(alive.length - maxParticles) : alive;
      } else if (world.particles.length > 0) {
        world.particles = [];
      }

      world.notices = world.notices.filter((n) => {
        n.y -= 18 * dt;
        n.life -= dt;
        return n.life > 0;
      });

      // Responsive Camera update (Exploration follow vs Fixed Arena)
      updateCamera(world.camera, world.player, world.arena, vw, vh, dt, insets);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const world = worldRef.current;
      stepSimulation(world, dt);

      const { width: vw, height: vh } = viewportRef.current;
      const liveViewport = viewportInfoRef.current;
      const insets = computeCameraInsets(world, liveViewport);

      renderGameWorld(
        ctx,
        world,
        identity,
        settings,
        vw,
        vh,
        mouseScreenRef.current.x,
        mouseScreenRef.current.y,
        arenaImageRef.current,
        {
          isPhoneLayout: insets.isPhoneLayout,
          topInsetPx: insets.topPx,
          showCursorReticle: lastPointerTypeRef.current === 'mouse',
          hardwareTier: liveViewport.hardwareTier,
        }
      );

      hudAccumulator += dt;
      if (hudAccumulator >= 0.06) {
        hudAccumulator = 0;
        setHud(buildHudSnapshot(world));
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateCanvasSize);
      window.removeEventListener('orientationchange', updateCanvasSize);
      window.visualViewport?.removeEventListener('resize', updateCanvasSize);
      document.removeEventListener('fullscreenchange', updateCanvasSize);
      document.removeEventListener('webkitfullscreenchange', updateCanvasSize as EventListener);
    };
  }, [clearAllFiring, identity, settings, syncOverlay, triggerDeathTransition]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (deathTriggeredRef.current) return;
    if (e.pointerType === 'touch' && canvasPointerIdRef.current !== e.pointerId) return;
    lastPointerTypeRef.current =
      e.pointerType === 'touch' ? 'touch' : e.pointerType === 'pen' ? 'pen' : 'mouse';
    const rect = e.currentTarget.getBoundingClientRect();
    mouseScreenRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (deathTriggeredRef.current) return;
    const phase = worldRef.current.phase;
    if (phase !== 'EXPLORATION' && phase !== 'BOSS_ARENA') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    lastPointerTypeRef.current =
      e.pointerType === 'touch' ? 'touch' : e.pointerType === 'pen' ? 'pen' : 'mouse';
    canvasPointerIdRef.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseScreenRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    canvasPointerFiringRef.current = true;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch' && canvasPointerIdRef.current !== e.pointerId) return;
    canvasPointerIdRef.current = null;
    canvasPointerFiringRef.current = false;
  };

  const isWidescreenFramed = settings.aspectMode === '16:9';
  const showHud =
    overlayState.phase !== 'BOSS_TRANSITION' &&
    overlayState.phase !== 'VICTORY_MONTAGE' &&
    overlayState.phase !== 'DEATH_TRANSITION';

  const showLandscapeRecommendation =
    viewportInfo.isNarrowPortrait &&
    !portraitHintDismissed &&
    (overlayState.phase === 'EXPLORATION' || overlayState.phase === 'BOSS_ARENA');

  return (
    <div className="relative flex h-full w-full items-center justify-center select-none overflow-hidden bg-[#020308]">
      <div
        ref={containerRef}
        className={`relative overflow-hidden bg-[#04060E] ${
          isWidescreenFramed
            ? 'aspect-video max-h-full w-full max-w-full border border-slate-800/80 shadow-2xl'
            : 'h-full w-full'
        }`}
      >
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onContextMenu={(e) => e.preventDefault()}
          className="block h-full w-full cursor-crosshair touch-none"
        />

        {showHud && (
          <GameHUD
            identity={identity}
            hud={hud}
            settings={settings}
            onToggleSound={onToggleSound}
            onPause={handlePause}
          />
        )}

        {/* Non-blocking portrait orientation recommendation */}
        {showLandscapeRecommendation && (
          <div
            className="pointer-events-none fixed inset-x-0 z-20 flex justify-center px-3"
            style={{
              top: hud.bossActive
                ? 'calc(var(--safe-top) + 142px)'
                : 'calc(var(--safe-top) + 106px)',
            }}
          >
            <div className="scifi-panel pointer-events-auto flex items-center gap-2 rounded-lg px-3 py-1.5 text-[11px] text-slate-200 backdrop-blur-md">
              <Smartphone className="h-3.5 w-3.5 shrink-0 rotate-90 text-sky-400" />
              <span>Rotate to landscape for wider arena visibility</span>
              <button
                type="button"
                aria-label="Dismiss orientation recommendation"
                onClick={() => setPortraitHintDismissed(true)}
                className="ml-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {(viewportInfo.isTouchCapable || viewportInfo.isPhoneLayout) &&
        (overlayState.phase === 'EXPLORATION' || overlayState.phase === 'BOSS_ARENA') ? (
          <div
            data-testid="tap-opposite-hint"
            className="pointer-events-none fixed inset-x-0 z-20 flex justify-center px-4"
            style={{ bottom: 'calc(var(--safe-bottom) + 0.75rem)' }}
          >
            <p className="rounded-md bg-slate-950/65 px-2.5 py-1 text-center text-[11px] font-medium text-slate-300/90 backdrop-blur-sm">
              You will move in the opposite direction of where you tap.
            </p>
          </div>
        ) : (
          showControlHint &&
          settings.showControlHints &&
          overlayState.phase === 'EXPLORATION' && (
            <div
              data-testid="tap-opposite-hint"
              className="pointer-events-none fixed inset-x-0 z-20 flex justify-center px-4"
              style={{ bottom: 'calc(var(--safe-bottom) + 1.25rem)' }}
            >
              <div className="scifi-panel max-w-md rounded-lg px-3.5 py-2 text-center text-[11px] text-slate-200 backdrop-blur-md sm:text-xs">
                Tap or click anywhere to fire — you will move in the opposite direction · Hold{' '}
                <span className="font-mono-tabular font-semibold text-sky-300">Space</span> to fire
              </div>
            </div>
          )
        )}

        {overlayState.phase === 'BOSS_TRANSITION' && (
          <BossBriefingOverlay
            bossType={
              overlayState.pendingBossType === 'FINAL_BOSS'
                ? 'FINAL_BOSS'
                : overlayState.pendingBossType === 'BB_55'
                  ? 'BB_55'
                  : 'OCTA_842'
            }
            identity={identity}
            onComplete={handleBossMontageComplete}
          />
        )}

        {overlayState.phase === 'VICTORY_MONTAGE' && (
          <TheLastMissionMontage
            identity={identity}
            settings={settings}
            onComplete={handleVictoryMontageComplete}
          />
        )}

        {/* Brief automatic non-interactive fade transition on death directly back to Main Dashboard */}
        {overlayState.phase === 'DEATH_TRANSITION' && (
          <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#03050B]/95 transition-opacity duration-700">
            <div className="text-center">
              <p className="font-mono-tabular text-xs tracking-[0.28em] text-rose-400 uppercase">
                {overlayState.deathCause === 'OXYGEN_DEPLETED'
                  ? 'Life Support Exhausted'
                  : 'Suit Integrity Lost'}
              </p>
              <h2 className="font-display mt-2 text-2xl font-bold text-slate-100">
                Signal Lost
              </h2>
            </div>
          </div>
        )}

        <RunOverlay
          phase={overlayState.phase}
          identity={identity}
          stats={overlayState.stats}
          octaHpRemaining={overlayState.octaHp}
          bb55HpRemaining={overlayState.bb55Hp}
          finalBossHpRemaining={overlayState.finalBossHp}
          onResume={handlePause}
          onRestartRun={handleRestartRun}
          onEditIdentity={onEditIdentity}
          onReplayIntro={onReplayIntro}
          onReturnToDashboard={onReturnToDashboard}
        />
      </div>
    </div>
  );
};
