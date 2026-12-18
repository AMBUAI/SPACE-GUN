import React from 'react';
import { Film, Home } from 'lucide-react';
import { GAME_CONFIG } from '../config/gameConfig';
import { PlayerIdentity, RunPhase, RunStats } from '../types/game';
import { AstronautPortrait } from './AstronautPortrait';

interface RunOverlayProps {
  phase: RunPhase;
  identity: PlayerIdentity;
  stats: RunStats;
  octaHpRemaining: number;
  bb55HpRemaining: number;
  finalBossHpRemaining: number;
  onResume: () => void;
  onRestartRun: () => void;
  onEditIdentity: () => void;
  onReplayIntro: () => void;
  onReturnToDashboard: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Overlay strictly for PAUSED and VICTORY states.
 * Death never shows a Game Over, Retry, or Continue screen—it transitions directly to the Main Dashboard.
 */
export const RunOverlay: React.FC<RunOverlayProps> = ({
  phase,
  identity,
  stats,
  octaHpRemaining,
  bb55HpRemaining,
  finalBossHpRemaining,
  onResume,
  onRestartRun,
  onEditIdentity,
  onReplayIntro,
  onReturnToDashboard,
}) => {
  if (phase !== 'PAUSED' && phase !== 'VICTORY') {
    return null;
  }

  const isVictory = phase === 'VICTORY';

  return (
    <div
      data-testid={isVictory ? 'victory-results-screen' : 'pause-overlay'}
      className="safe-area-shell fixed inset-0 z-30 flex items-center justify-center bg-[#03050C]/88 p-3 backdrop-blur-sm sm:p-4"
    >
      <div className="scifi-panel max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl p-5 sm:p-7">
        <div className="flex items-center gap-3.5 border-b border-sky-500/20 pb-4 sm:gap-4 sm:pb-5">
          <AstronautPortrait
            appearance={identity.appearance}
            size={60}
            withHelmet={phase !== 'VICTORY'}
            withWristComm={true}
            className="shrink-0"
          />
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-slate-50 sm:text-2xl">
              {isVictory ? 'Mission Statistics' : 'Mission Paused'}
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {isVictory
                ? `${identity.name} cleared all encounters out to 8,000 m.`
                : `Pilot: ${identity.name}`}
            </p>
          </div>
        </div>

        <div className="my-4 grid grid-cols-2 gap-2 text-xs sm:my-5 sm:grid-cols-3 sm:gap-2.5">
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 sm:p-3">
            <span className="text-slate-400">Max Distance</span>
            <div className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100 sm:text-base">
              {Math.round(stats.maxDistanceMeters).toLocaleString()} m
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 sm:p-3">
            <span className="text-slate-400">Time</span>
            <div className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100 sm:text-base">
              {formatDuration(stats.elapsedTime)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 sm:p-3">
            <span className="text-slate-400">Shots Fired</span>
            <div className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100 sm:text-base">
              {stats.shotsFired.toLocaleString()}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 sm:p-3">
            <span className="text-slate-400">Octopuses</span>
            <div className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100 sm:text-base">
              {stats.enemiesDefeated}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 sm:p-3">
            <span className="text-slate-400">Bubbles Cleared</span>
            <div className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100 sm:text-base">
              {stats.bubblesDestroyed}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 sm:p-3">
            <span className="text-slate-400">Loot Found</span>
            <div className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100 sm:text-base">
              {stats.lootCollected}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 sm:p-3">
            <span className="text-slate-400">OCTA-842 HP</span>
            <div className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100 sm:text-base">
              {octaHpRemaining}/{GAME_CONFIG.BOSS_MAX_HP}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 sm:p-3">
            <span className="text-slate-400">BB-55 HP</span>
            <div className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100 sm:text-base">
              {bb55HpRemaining}/{GAME_CONFIG.BB55_MAX_HP}
            </div>
          </div>
          <div className="col-span-2 rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 sm:col-span-1 sm:p-3">
            <span className="flex items-center gap-1.5 text-slate-400">
              <img
                src="/assets/sprites/final_boss_icon.png"
                alt=""
                aria-hidden="true"
                className="h-4 w-auto object-contain drop-shadow-[0_0_4px_rgba(74,222,128,0.75)]"
              />
              <span>HP</span>
            </span>
            <div className="font-mono-tabular mt-1 text-sm font-semibold text-slate-100 sm:text-base">
              {finalBossHpRemaining}/{GAME_CONFIG.FINAL_BOSS_MAX_HP}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {phase === 'PAUSED' && (
            <button
              type="button"
              onClick={onResume}
              className="min-h-[46px] w-full cursor-pointer rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
            >
              Resume
            </button>
          )}

          {isVictory ? (
            <>
              <div
                data-testid="victory-music-credits"
                className="rounded-lg border border-sky-500/20 bg-slate-900/55 px-3.5 py-2.5 text-xs"
              >
                <div className="text-[10px] font-semibold tracking-wider text-sky-400 uppercase">
                  Credits · Ending Soundtrack
                </div>
                <div className="mt-1 font-medium text-slate-100">
                  &ldquo;Тёмная ночь&rdquo; (Dark Is the Night, 1943)
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  Original Singer: <span className="text-slate-200">Mark Bernes</span> · Music:
                  Nikita Bogoslovsky · Lyrics: Vladimir Agatov
                </div>
              </div>

              <button
                type="button"
                onClick={onReturnToDashboard}
                className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
              >
                <Home className="h-4 w-4" />
                Return to Main Dashboard
              </button>

              <button
                type="button"
                onClick={onRestartRun}
                className="min-h-[44px] w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-800/85 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700"
              >
                Play Again
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onRestartRun}
                className="min-h-[46px] w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-700"
              >
                Restart Run
              </button>

              <button
                type="button"
                onClick={onReturnToDashboard}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/75 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white"
              >
                <Home className="h-3.5 w-3.5" />
                Main Dashboard
              </button>
            </>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onEditIdentity}
              className="min-h-[42px] cursor-pointer rounded-lg border border-slate-800 bg-transparent px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800/70"
            >
              Edit Pilot
            </button>
            <button
              type="button"
              onClick={onReplayIntro}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-transparent px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800/70"
            >
              <Film className="h-3.5 w-3.5" />
              Replay Intro
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
