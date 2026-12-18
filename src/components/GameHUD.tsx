import React from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import { GAME_CONFIG } from '../config/gameConfig';
import { useViewportInfo } from '../hooks/useViewportInfo';
import { ActiveBossType, GameSettings, PlayerIdentity, RunPhase } from '../types/game';
import { AstronautPortrait } from './AstronautPortrait';

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  oxygen: number;
  maxOxygen: number;
  ammo: number;
  distanceMeters: number;
  speedMps: number;
  phase: RunPhase;
  activeBossType: ActiveBossType;
  octaDefeated: boolean;
  bb55Defeated: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  posX: number;
  posY: number;
}

interface GameHUDProps {
  identity: PlayerIdentity;
  hud: HudSnapshot;
  settings: GameSettings;
  onToggleSound: () => void;
  onPause: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  identity,
  hud,
  settings,
  onToggleSound,
  onPause,
}) => {
  const viewport = useViewportInfo();
  const isCompactHud = viewport.isPhoneLayout || viewport.width < 880;

  const healthPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const oxygenPct = Math.max(0, Math.min(100, (hud.oxygen / hud.maxOxygen) * 100));

  const targetDistance = !hud.octaDefeated
    ? GAME_CONFIG.BOSS_TRIGGER_DISTANCE_METERS
    : !hud.bb55Defeated
      ? GAME_CONFIG.BB55_TRIGGER_DISTANCE_METERS
      : GAME_CONFIG.FINAL_BOSS_TRIGGER_DISTANCE_METERS;
  const targetLabel = !hud.octaDefeated
    ? 'OCTA-842 Perimeter'
    : !hud.bb55Defeated
      ? 'BB-55 Perimeter'
      : '8,000 m Perimeter';
  const compactTargetLabel = !hud.octaDefeated
    ? '3.5 km'
    : !hud.bb55Defeated
      ? '5.5 km'
      : '8.0 km';
  const distProgressPct = Math.max(0, Math.min(100, (hud.distanceMeters / targetDistance) * 100));

  const bossPct = Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100));
  const isBB55 = hud.activeBossType === 'BB_55';
  const isFinalBoss = hud.activeBossType === 'FINAL_BOSS';

  const lowHealth = hud.health <= 25;
  const lowOxygen = hud.oxygen <= 25;
  const lowAmmo = hud.ammo <= 15;

  if (isCompactHud) {
    return (
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col gap-1.5"
        style={{
          paddingTop: 'max(0.45rem, var(--safe-top))',
          paddingLeft: 'max(0.5rem, var(--safe-left))',
          paddingRight: 'max(0.5rem, var(--safe-right))',
        }}
      >
        {/* Compact Row 1: Pilot + Distance Progress + Mute/Pause */}
        <div className="flex items-center gap-1.5">
          <div className="scifi-panel pointer-events-auto flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-2">
              <AstronautPortrait
                appearance={identity.appearance}
                size={30}
                withHelmet={true}
                className="shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display truncate text-xs font-semibold text-slate-100">
                    {identity.name}
                  </span>
                  <span className="font-mono-tabular shrink-0 text-[10px] text-sky-300/85">
                    {Math.round(hud.speedMps)}m/s
                  </span>
                </div>
                {!hud.bossActive && (
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="font-mono-tabular text-[10px] font-semibold text-sky-300">
                      {Math.round(hud.distanceMeters).toLocaleString()}m
                    </span>
                    <div className="h-1.5 w-16 overflow-hidden rounded-sm border border-sky-500/30 bg-slate-950/90 sm:w-28">
                      <div
                        className={`h-full transition-all duration-150 ${
                          !hud.octaDefeated
                            ? 'bg-gradient-to-r from-purple-600 via-fuchsia-500 to-sky-400'
                            : !hud.bb55Defeated
                              ? 'bg-gradient-to-r from-sky-500 to-indigo-400'
                              : 'bg-gradient-to-r from-emerald-600 via-green-400 to-cyan-300'
                        }`}
                        style={{ width: `${distProgressPct}%` }}
                      />
                    </div>
                    <span className="font-mono-tabular text-[10px] text-slate-400">
                      {compactTargetLabel}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Inline compact vitals on landscape phones (>= 560px wide) to minimize vertical HUD height */}
            {viewport.isShortLandscape && viewport.width >= 540 && (
              <div className="flex shrink-0 items-center gap-2.5 border-l border-sky-500/20 pl-2.5">
                <div className="flex items-center gap-1">
                  <img
                    src="/assets/sprites/loot_health.png"
                    alt="Health"
                    className="h-4 w-4 shrink-0 object-contain"
                  />
                  <div className="h-2 w-12 overflow-hidden rounded-sm border border-red-500/30 bg-slate-950/90">
                    <div
                      className={`h-full ${lowHealth ? 'bg-red-500' : 'bg-gradient-to-r from-red-700 to-rose-400'}`}
                      style={{ width: `${healthPct}%` }}
                    />
                  </div>
                  <span className="font-mono-tabular text-[11px] font-semibold text-slate-100">
                    {hud.health}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <img
                    src="/assets/sprites/loot_oxygen.png"
                    alt="Oxygen"
                    className="h-4 w-4 shrink-0 object-contain"
                  />
                  <div className="h-2 w-12 overflow-hidden rounded-sm border border-sky-500/30 bg-slate-950/90">
                    <div
                      className={`h-full ${lowOxygen ? 'bg-red-500' : 'bg-gradient-to-r from-sky-600 to-cyan-300'}`}
                      style={{ width: `${oxygenPct}%` }}
                    />
                  </div>
                  <span className="font-mono-tabular text-[11px] font-semibold text-slate-100">
                    {hud.oxygen}
                  </span>
                </div>

                <div className="flex items-center gap-1 border-l border-sky-500/20 pl-2">
                  <img
                    src="/assets/sprites/loot_ammo.png"
                    alt="Ammo"
                    className="h-4 w-4 shrink-0 object-contain"
                  />
                  <span
                    className={`font-mono-tabular text-[11px] font-bold ${
                      hud.ammo === 0 ? 'text-red-400' : lowAmmo ? 'text-amber-300' : 'text-slate-100'
                    }`}
                  >
                    {hud.ammo}
                  </span>
                </div>
              </div>
            )}
          </div>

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
            onClick={onPause}
            title="Pause Game"
            aria-label="Pause Game"
            className="scifi-panel pointer-events-auto flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-200 backdrop-blur-md transition-colors hover:border-sky-400/70"
          >
            <Pause className="h-4 w-4 text-sky-300" />
          </button>
        </div>

        {/* Portrait / Narrow Row 2: Compact 3-segment Vitals Strip */}
        {!(viewport.isShortLandscape && viewport.width >= 540) && (
          <div className="scifi-panel pointer-events-auto flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 backdrop-blur-md">
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <img
                src="/assets/sprites/loot_health.png"
                alt="Health"
                className="h-4 w-4 shrink-0 object-contain"
              />
              <div className="h-2 min-w-[34px] flex-1 overflow-hidden rounded-sm border border-red-500/30 bg-slate-950/90">
                <div
                  className={`h-full transition-all duration-150 ${
                    lowHealth ? 'bg-red-500' : 'bg-gradient-to-r from-red-700 via-red-500 to-rose-400'
                  }`}
                  style={{ width: `${healthPct}%` }}
                />
              </div>
              <span className="font-mono-tabular shrink-0 text-[11px] font-semibold text-slate-100">
                {hud.health}
              </span>
            </div>

            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <img
                src="/assets/sprites/loot_oxygen.png"
                alt="Oxygen"
                className="h-4 w-4 shrink-0 object-contain"
              />
              <div className="h-2 min-w-[34px] flex-1 overflow-hidden rounded-sm border border-sky-500/30 bg-slate-950/90">
                <div
                  className={`h-full transition-all duration-150 ${
                    lowOxygen ? 'bg-red-500' : 'bg-gradient-to-r from-sky-600 via-sky-400 to-cyan-300'
                  }`}
                  style={{ width: `${oxygenPct}%` }}
                />
              </div>
              <span className="font-mono-tabular shrink-0 text-[11px] font-semibold text-slate-100">
                {hud.oxygen}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1 border-l border-sky-500/25 pl-2">
              <img
                src="/assets/sprites/loot_ammo.png"
                alt="Ammo"
                className="h-4 w-4 shrink-0 object-contain"
              />
              <span
                className={`font-mono-tabular text-xs font-bold ${
                  hud.ammo === 0 ? 'text-red-400' : lowAmmo ? 'text-amber-300' : 'text-slate-100'
                }`}
              >
                {hud.ammo === 0 ? 'EMPTY' : hud.ammo}
              </span>
            </div>
          </div>
        )}

        {/* Slim Boss Health Bar when inside a Boss Arena */}
        {hud.bossActive && (
          <div
            className={`scifi-panel pointer-events-auto mx-auto w-full max-w-md rounded-lg px-3 py-1.5 backdrop-blur-md ${
              isFinalBoss
                ? '!border-green-500/55'
                : isBB55
                  ? '!border-slate-400/50'
                  : '!border-purple-500/60'
            }`}
          >
            <div className="flex items-center justify-between gap-4 text-[11px]">
              {isFinalBoss ? (
                <span className="flex items-center py-0.5" aria-hidden="true">
                  <img
                    src="/assets/sprites/final_boss_icon.png"
                    alt=""
                    className="h-5 w-auto object-contain drop-shadow-[0_0_6px_rgba(74,222,128,0.75)]"
                  />
                </span>
              ) : (
                <span
                  className={`font-display font-bold tracking-wide ${
                    isBB55 ? 'text-slate-200' : 'text-purple-300'
                  }`}
                >
                  {hud.bossName}
                </span>
              )}
              <span className="font-mono-tabular font-semibold text-slate-100">
                {hud.bossHp} / {hud.bossMaxHp} HP
              </span>
            </div>
            <div
              className={`relative mt-1 h-2 w-full overflow-hidden rounded-sm border bg-slate-950/90 ${
                isFinalBoss
                  ? 'border-green-500/45'
                  : isBB55
                    ? 'border-slate-500/40'
                    : 'border-purple-500/45'
              }`}
            >
              <div
                className={`h-full transition-all duration-150 ${
                  isFinalBoss
                    ? 'bg-gradient-to-r from-emerald-700 via-green-500 to-lime-300'
                    : isBB55
                      ? 'bg-gradient-to-r from-slate-500 via-slate-300 to-indigo-200'
                      : 'bg-gradient-to-r from-purple-700 via-fuchsia-500 to-violet-400'
                }`}
                style={{ width: `${bossPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col gap-3 p-4"
      style={{
        paddingTop: 'max(1rem, var(--safe-top))',
        paddingLeft: 'max(1rem, var(--safe-left))',
        paddingRight: 'max(1rem, var(--safe-right))',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        {/* Pilot Identity & Independent Vitals */}
        <div className="scifi-panel pointer-events-auto flex items-center gap-4 rounded-xl px-4 py-2.5 backdrop-blur-md">
          <AstronautPortrait
            appearance={identity.appearance}
            size={48}
            withHelmet={true}
            className="shrink-0"
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="font-display text-sm font-semibold tracking-wide text-slate-100">
                {identity.name}
              </span>
              <span className="text-sky-500/50" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-tabular text-slate-400">
                X {Math.round(hud.posX)}m / Y {Math.round(hud.posY)}m
              </span>
              <span className="text-sky-500/50" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-tabular text-sky-300/85">
                {Math.round(hud.speedMps)} m/s
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {/* Health Bar */}
              <div className="flex items-center gap-1.5">
                <img
                  src="/assets/sprites/loot_health.png"
                  alt="Health"
                  className="h-5 w-5 shrink-0 object-contain"
                />
                <span
                  className={`text-xs font-semibold ${
                    lowHealth ? 'text-red-400' : 'text-rose-400'
                  }`}
                >
                  HP
                </span>
                <div className="h-2.5 w-24 overflow-hidden rounded-sm border border-red-500/30 bg-slate-950/90">
                  <div
                    className={`h-full transition-all duration-150 ${
                      lowHealth
                        ? 'bg-red-500'
                        : 'bg-gradient-to-r from-red-700 via-red-500 to-rose-400'
                    }`}
                    style={{ width: `${healthPct}%` }}
                  />
                </div>
                <span className="font-mono-tabular w-12 text-xs font-semibold text-slate-100">
                  {hud.health}/{hud.maxHealth}
                </span>
              </div>

              {/* Oxygen Bar */}
              <div className="flex items-center gap-1.5">
                <img
                  src="/assets/sprites/loot_oxygen.png"
                  alt="Oxygen"
                  className="h-5 w-5 shrink-0 object-contain"
                />
                <span
                  className={`text-xs font-semibold ${lowOxygen ? 'text-red-400' : 'text-sky-400'}`}
                >
                  O₂
                </span>
                <div className="h-2.5 w-24 overflow-hidden rounded-sm border border-sky-500/30 bg-slate-950/90">
                  <div
                    className={`h-full transition-all duration-150 ${
                      lowOxygen
                        ? 'bg-red-500'
                        : 'bg-gradient-to-r from-sky-600 via-sky-400 to-cyan-300'
                    }`}
                    style={{ width: `${oxygenPct}%` }}
                  />
                </div>
                <span className="font-mono-tabular w-12 text-xs font-semibold text-slate-100">
                  {hud.oxygen}/{hud.maxOxygen}
                </span>
                {lowOxygen && (
                  <span className="text-xs font-semibold text-red-400">LOW O₂</span>
                )}
              </div>

              {/* Ammo Counter */}
              <div className="flex items-center gap-1.5 border-l border-sky-500/25 pl-3">
                <img
                  src="/assets/sprites/loot_ammo.png"
                  alt="Ammo"
                  className="h-5 w-5 shrink-0 object-contain"
                />
                <span className="text-xs font-semibold text-amber-400">AMMO</span>
                <span
                  className={`font-mono-tabular text-sm font-bold ${
                    hud.ammo === 0
                      ? 'text-red-400'
                      : lowAmmo
                        ? 'text-amber-300'
                        : 'text-slate-100'
                  }`}
                >
                  {hud.ammo}
                </span>
                {hud.ammo === 0 && (
                  <span className="text-xs font-semibold text-red-400">EMPTY</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Center/Right Radar Distance or Boss Bar + Controls */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          {!hud.bossActive ? (
            <div className="scifi-panel rounded-xl px-4 py-2.5 backdrop-blur-md">
              <div className="flex items-center justify-between gap-6 text-xs">
                <span className="text-slate-300">{targetLabel}</span>
                <span className="font-mono-tabular font-semibold text-sky-300">
                  {Math.round(hud.distanceMeters).toLocaleString()} /{' '}
                  {targetDistance.toLocaleString()} m
                </span>
              </div>
              <div className="mt-1.5 h-2 w-56 overflow-hidden rounded-sm border border-sky-500/30 bg-slate-950/90">
                <div
                  className={`h-full transition-all duration-150 ${
                    !hud.octaDefeated
                      ? 'bg-gradient-to-r from-purple-600 via-fuchsia-500 to-sky-400'
                      : !hud.bb55Defeated
                        ? 'bg-gradient-to-r from-sky-500 to-indigo-400'
                        : 'bg-gradient-to-r from-emerald-600 via-green-400 to-cyan-300'
                  }`}
                  style={{ width: `${distProgressPct}%` }}
                />
              </div>
            </div>
          ) : (
            <div
              className={`scifi-panel rounded-xl px-4 py-2.5 backdrop-blur-md ${
                isFinalBoss
                  ? '!border-green-500/55'
                  : isBB55
                    ? '!border-slate-400/50'
                    : '!border-purple-500/60'
              }`}
            >
              <div className="flex items-center justify-between gap-6 text-xs">
                {isFinalBoss ? (
                  <span className="flex items-center py-0.5" aria-hidden="true">
                    <img
                      src="/assets/sprites/final_boss_icon.png"
                      alt=""
                      className="h-5 w-auto object-contain drop-shadow-[0_0_6px_rgba(74,222,128,0.75)]"
                    />
                  </span>
                ) : (
                  <span
                    className={`font-display font-bold tracking-wide ${
                      isBB55 ? 'text-slate-200' : 'text-purple-300'
                    }`}
                  >
                    {hud.bossName}
                  </span>
                )}
                <span className="font-mono-tabular font-semibold text-slate-100">
                  {hud.bossHp} / {hud.bossMaxHp} HP
                </span>
              </div>
              {/* Boss Health Bar */}
              <div
                className={`relative mt-1.5 h-2.5 w-64 overflow-hidden rounded-sm border bg-slate-950/90 ${
                  isFinalBoss
                    ? 'border-green-500/45'
                    : isBB55
                      ? 'border-slate-500/40'
                      : 'border-purple-500/45'
                }`}
              >
                <div
                  className={`h-full transition-all duration-150 ${
                    isFinalBoss
                      ? 'bg-gradient-to-r from-emerald-700 via-green-500 to-lime-300'
                      : isBB55
                        ? 'bg-gradient-to-r from-slate-500 via-slate-300 to-indigo-200'
                        : 'bg-gradient-to-r from-purple-700 via-fuchsia-500 to-violet-400'
                  }`}
                  style={{ width: `${bossPct}%` }}
                />
                {!isBB55 &&
                  !isFinalBoss &&
                  [20, 40, 60, 80].map((pct) => (
                    <div
                      key={pct}
                      className="pointer-events-none absolute inset-y-0 w-px bg-slate-950/80"
                      style={{ left: `${pct}%` }}
                    />
                  ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            title={settings.soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
            aria-label={settings.soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
            className="scifi-panel flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-slate-200 backdrop-blur-md transition-colors hover:border-sky-400/70 hover:bg-slate-800/90"
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-sky-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>

          <button
            type="button"
            onClick={onPause}
            title="Pause Game"
            aria-label="Pause Game"
            className="scifi-panel flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-slate-200 backdrop-blur-md transition-colors hover:border-sky-400/70 hover:bg-slate-800/90"
          >
            <Pause className="h-4 w-4 text-sky-300" />
          </button>
        </div>
      </div>
    </div>
  );
};
