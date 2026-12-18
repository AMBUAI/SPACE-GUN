import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, FastForward, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { getGameSprites } from '../game/renderer/gameSprites';
import { renderTrainingWorld } from '../game/renderer/trainingRenderer';
import { CameraViewportInsets, screenToWorld, updateCamera } from '../game/systems/cameraSystem';
import { updatePlayerPhysics } from '../game/systems/physicsSystem';
import {
  configureTrainingStage,
  createTrainingState,
  onTrainingPlayerShot,
  TRAINING_STAGES,
  TrainingStageMeta,
  TrainingWorldState,
  updateTrainingSimulation,
} from '../game/systems/trainingSystem';
import { attemptPlayerFire, updateBullets } from '../game/systems/weaponSystem';
import { useViewportInfo, ViewportInfo } from '../hooks/useViewportInfo';
import { GameSettings, PlayerIdentity } from '../types/game';
import { AstronautPortrait } from './AstronautPortrait';

interface ISROTrainingArenaProps {
  identity: PlayerIdentity;
  settings: GameSettings;
  onToggleSound: () => void;
  onComplete: () => void;
}

interface TrainingHudSnapshot {
  stageIndex: number;
  stage: TrainingStageMeta;
  ammo: number;
  speedMps: number;
  targetsDestroyed: number;
  totalTargets: number;
  waypointsCleared: number;
  totalWaypoints: number;
  bannerText: string | null;
}

function buildTrainingHud(t: TrainingWorldState): TrainingHudSnapshot {
  return {
    stageIndex: t.stageIndex,
    stage: t.stage,
    ammo: t.world.player.ammo,
    speedMps: Math.hypot(t.world.player.vx, t.world.player.vy),
    targetsDestroyed: t.targetsDestroyed,
    totalTargets: t.totalTargetsForStage,
    waypointsCleared: t.waypoints.filter((w) => w.cleared).length,
    totalWaypoints: t.waypoints.length,
    bannerText: t.stageBannerText,
  };
}

function computeTrainingInsets(viewport: ViewportInfo): CameraViewportInsets {
  const isCompact = viewport.isPhoneLayout || viewport.width < 860;
  if (!isCompact) {
    return { topPx: 120, bottomPx: 18, sidePx: 16, isPhoneLayout: false };
  }
  if (viewport.orientation === 'portrait') {
    return {
      topPx: 162,
      bottomPx: 32,
      sidePx: 10,
      isPhoneLayout: isCompact,
    };
  }
  return {
    topPx: 108,
    bottomPx: 26,
    sidePx: 12,
    isPhoneLayout: isCompact,
  };
}

export const ISROTrainingArena: React.FC<ISROTrainingArenaProps> = ({
  identity,
  settings,
  onToggleSound,
  onComplete,
}) => {
  const viewportInfo = useViewportInfo();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trainingRef = useRef<TrainingWorldState>(createTrainingState());
  const completionFiredRef = useRef(false);

  const keyFiringRef = useRef(false);
  const canvasPointerFiringRef = useRef(false);
  const canvasPointerIdRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<'mouse' | 'touch' | 'pen'>(
    viewportInfo.isTouchCapable ? 'touch' : 'mouse'
  );

  const mouseScreenRef = useRef({ x: 640, y: 360 });
  const viewportRef = useRef({ width: window.innerWidth, height: window.innerHeight });
  const viewportInfoRef = useRef<ViewportInfo>(viewportInfo);

  const [hud, setHud] = useState<TrainingHudSnapshot>(() => buildTrainingHud(trainingRef.current));

  useEffect(() => {
    viewportInfoRef.current = viewportInfo;
  }, [viewportInfo]);

  const handleResetCurrentStage = useCallback(() => {
    const t = trainingRef.current;
    configureTrainingStage(t, t.stageIndex);
    setHud(buildTrainingHud(t));
  }, []);

  // Keyboard Fire support (locked to canonical Space binding)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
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
  }, []);

  // Simulation & rendering loop
  useEffect(() => {
    getGameSprites();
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

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const training = trainingRef.current;
      const { world } = training;
      const { width: vw, height: vh } = viewportRef.current;
      const liveViewport = viewportInfoRef.current;
      const insets = computeTrainingInsets(liveViewport);

      if (!training.allCompleted) {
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

        if (
          !training.stageCompleteDelayTimer &&
          (keyFiringRef.current || canvasPointerFiringRef.current)
        ) {
          const fired = attemptPlayerFire(world);
          if (fired) {
            onTrainingPlayerShot(training, world.player.aimAngle);
          }
        }

        updatePlayerPhysics(world.player, dt, world.arena, null, []);
        updateBullets(world, dt, world.arena);
        updateTrainingSimulation(training, dt);
        updateCamera(world.camera, world.player, world.arena, vw, vh, dt, insets);
      } else if (!completionFiredRef.current) {
        completionFiredRef.current = true;
        onComplete();
        return;
      }

      renderTrainingWorld(
        ctx,
        training,
        identity,
        settings,
        vw,
        vh,
        mouseScreenRef.current.x,
        mouseScreenRef.current.y,
        lastPointerTypeRef.current === 'mouse'
      );

      hudAccumulator += dt;
      if (hudAccumulator >= 0.06) {
        hudAccumulator = 0;
        setHud(buildTrainingHud(training));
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
  }, [identity, onComplete, settings]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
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

  const stageProgressPct = ((hud.stageIndex + 1) / TRAINING_STAGES.length) * 100;
  const objectiveBadge =
    hud.totalTargets > 0
      ? `Targets ${hud.targetsDestroyed}/${hud.totalTargets}`
      : hud.stage.id === 'SPACE_TRAVEL'
        ? `Gates ${hud.waypointsCleared}/${hud.totalWaypoints}`
        : `Step ${hud.stage.stepNumber}/${hud.stage.totalSteps}`;

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#030711] select-none">
      <div ref={containerRef} className="relative h-full w-full overflow-hidden">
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

        {/* Top Safe-Area Training Header & Step Instruction Card (never overlaps bottom touch pads) */}
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col gap-1.5"
          style={{
            paddingTop: 'max(0.45rem, var(--safe-top))',
            paddingLeft: 'max(0.5rem, var(--safe-left))',
            paddingRight: 'max(0.5rem, var(--safe-right))',
          }}
        >
          {/* Row 1: Pilot Badge, Sim Progress, Audio, Reset, Skip */}
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2">
            <div className="scifi-panel pointer-events-auto flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 backdrop-blur-md sm:px-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <AstronautPortrait
                  appearance={identity.appearance}
                  size={viewportInfo.isPhoneLayout ? 30 : 38}
                  withHelmet={true}
                  className="shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display truncate text-xs font-semibold text-slate-100 sm:text-sm">
                      {identity.name}
                    </span>
                    <span className="font-mono-tabular hidden text-[11px] text-sky-400 sm:inline">
                      · ISRO ZERO-G SIM
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-400 sm:text-xs">
                    <span className="font-mono-tabular text-sky-300">
                      {Math.round(hud.speedMps)} m/s
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-amber-300">AMMO {hud.ammo}</span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="font-mono-tabular text-[10px] font-semibold text-emerald-300 sm:text-xs">
                  {objectiveBadge}
                </span>
                <div className="hidden h-2 w-24 overflow-hidden rounded-sm border border-sky-500/30 bg-slate-950 sm:block">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${stageProgressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetCurrentStage}
              title="Reset Current Exercise"
              aria-label="Reset Current Exercise"
              className="scifi-panel pointer-events-auto flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-200 backdrop-blur-md transition-colors hover:border-sky-400/70"
            >
              <RotateCcw className="h-4 w-4 text-sky-300" />
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title={settings.soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
              aria-label={settings.soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
              className="scifi-panel pointer-events-auto flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-200 backdrop-blur-md transition-colors hover:border-sky-400/70"
            >
              {settings.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-sky-300" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
            </button>

            <button
              type="button"
              onClick={onComplete}
              className="scifi-panel pointer-events-auto inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-semibold text-slate-200 backdrop-blur-md transition-colors hover:border-sky-400/70 sm:px-3.5 sm:text-xs"
            >
              <FastForward className="h-3.5 w-3.5 text-amber-400" />
              <span>Skip</span>
            </button>
          </div>

          {/* Row 2: Active Exercise Instruction Banner */}
          <div className="scifi-panel pointer-events-none mx-auto w-full max-w-2xl rounded-xl !border-sky-400/45 px-3.5 py-2 backdrop-blur-md sm:px-5 sm:py-2.5">
            <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-wider text-sky-400 uppercase sm:text-[11px]">
              <span>{hud.stage.category}</span>
              <span className="font-mono-tabular text-slate-400">
                {hud.stage.stepNumber} / {hud.stage.totalSteps}
              </span>
            </div>
            <div className="font-display mt-0.5 text-sm font-bold text-slate-50 sm:text-lg">
              {hud.stage.instruction}
            </div>
            {!viewportInfo.isShortLandscape && (
              <p className="mt-0.5 text-[11px] text-slate-300 sm:text-xs">
                {hud.stage.secondaryNote}
              </p>
            )}
          </div>
        </div>

        {/* Celebratory Stage Cleared Toast */}
        {hud.bannerText && (
          <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-4">
            <div className="scifi-panel flex items-center gap-2.5 rounded-xl !border-emerald-400/70 bg-[#05131E]/95 px-5 py-3 shadow-2xl backdrop-blur-md">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              <span className="font-display text-base font-bold text-emerald-200 sm:text-lg">
                {hud.bannerText}
              </span>
            </div>
          </div>
        )}

        {(viewportInfo.isTouchCapable || viewportInfo.isPhoneLayout) && (
          <div
            data-testid="tap-opposite-hint"
            className="pointer-events-none fixed inset-x-0 z-20 flex justify-center px-4"
            style={{ bottom: 'calc(var(--safe-bottom) + 0.75rem)' }}
          >
            <p className="rounded-md bg-slate-950/65 px-2.5 py-1 text-center text-[11px] font-medium text-slate-300/90 backdrop-blur-sm">
              You will move in the opposite direction of where you tap.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
