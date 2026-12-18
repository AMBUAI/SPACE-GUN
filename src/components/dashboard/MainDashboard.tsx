import React, { useCallback, useState } from 'react';
import { Award, Crosshair, Maximize2, Minimize2, Play, Power, SlidersHorizontal } from 'lucide-react';
import { useFullscreen } from '../../hooks/useFullscreen';
import { useViewportInfo } from '../../hooks/useViewportInfo';
import { soundEngine } from '../../services/soundEffects';
import { GameSettings } from '../../types/game';
import { SpaceGunLogo } from '../SpaceGunLogo';
import { BackgroundSlideshow } from './BackgroundSlideshow';
import { CreditsPage } from './CreditsPage';
import { SettingsPage } from './SettingsPage';
import { ThreatLevelPage } from './ThreatLevelPage';

type DashboardView = 'MAIN' | 'THREAT_LEVEL' | 'SETTINGS' | 'CREDITS' | 'EXIT_STANDBY';

interface MainDashboardProps {
  settings: GameSettings;
  onPlay: () => void;
  onUpdateSettings: (next: GameSettings) => void;
}

interface MenuAction {
  id: Exclude<DashboardView, 'MAIN' | 'EXIT_STANDBY'>;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const SECONDARY_MENU_ACTIONS: MenuAction[] = [
  { id: 'THREAT_LEVEL', label: 'Threat Level', icon: Crosshair },
  { id: 'SETTINGS', label: 'Settings', icon: SlidersHorizontal },
  { id: 'CREDITS', label: 'Credits', icon: Award },
];

export const MainDashboard: React.FC<MainDashboardProps> = ({
  settings,
  onPlay,
  onUpdateSettings,
}) => {
  const [view, setView] = useState<DashboardView>('MAIN');
  const viewport = useViewportInfo();

  const handleFullscreenChange = useCallback(
    (active: boolean) => {
      if (settings.fullscreen !== active) {
        onUpdateSettings({ ...settings, fullscreen: active });
      }
    },
    [onUpdateSettings, settings]
  );

  const {
    isSupported: isFullscreenSupported,
    isFullscreen,
    toggleFullscreen,
  } = useFullscreen(handleFullscreenChange);

  const navigate = (next: DashboardView) => {
    soundEngine.playMenuSelect();
    setView(next);
  };

  const handleExitAction = () => {
    soundEngine.playMenuBack();
    setView('EXIT_STANDBY');
  };

  const isSubPage = view !== 'MAIN' && view !== 'EXIT_STANDBY';
  const isCompactLandscape = viewport.isShortLandscape && viewport.width >= 520;

  return (
    <div className="safe-area-shell relative h-full w-full overflow-hidden bg-[#03060f] text-slate-100 select-none">
      {/* Uninterrupted full-bleed silky cross-fading space photography */}
      <BackgroundSlideshow dimmed={isSubPage || view === 'EXIT_STANDBY'} />

      {view === 'MAIN' && (
        <main className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden px-5 pt-4 pb-10 sm:px-10 sm:pb-12">
          {/* Top-right Fullscreen Toggle (rendered only when browser supports Fullscreen API) */}
          {isFullscreenSupported && (
            <div className="scifi-bevel absolute top-3.5 right-3.5 z-30 bg-gradient-to-br from-sky-300/35 via-sky-400/20 to-sky-300/30 p-[1px] transition-all duration-200 hover:-translate-y-0.5 hover:from-sky-300/75 hover:via-sky-200/90 hover:to-sky-300/70 hover:shadow-[0_0_20px_rgba(56,189,248,0.28)] sm:top-5 sm:right-5">
              <button
                type="button"
                data-testid="dashboard-fullscreen-toggle"
                onClick={() => {
                  soundEngine.playMenuSelect();
                  void toggleFullscreen();
                }}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                aria-pressed={isFullscreen}
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                className="scifi-bevel flex h-10 w-10 cursor-pointer items-center justify-center bg-[#060f22]/82 text-sky-300 backdrop-blur-md transition-colors hover:bg-[#0c1e3e]/92 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:h-11 sm:w-11"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                ) : (
                  <Maximize2 className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                )}
              </button>
            </div>
          )}
          {/* Desktop atmospheric flanking compositions (pure visual framing, zero clutter) */}
          {!viewport.isShortLandscape && (
            <>
              {/* Subtle cosmic astrolabe / orbital reticle directly behind centered title & menu */}
              <svg
                aria-hidden="true"
                viewBox="0 0 820 820"
                className="pointer-events-none absolute top-1/2 left-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 opacity-45 sm:h-[700px] sm:w-[700px] lg:h-[860px] lg:w-[860px]"
              >
                <g className="sg-orbit-cw" style={{ transformOrigin: '410px 410px' }}>
                  <circle
                    cx="410"
                    cy="410"
                    r="356"
                    fill="none"
                    stroke="rgba(125,211,252,0.16)"
                    strokeWidth="1"
                    strokeDasharray="8 22 68 22"
                  />
                  <circle cx="410" cy="54" r="3" fill="#7dd3fc" opacity="0.85" />
                  <circle cx="766" cy="410" r="2.4" fill="#fbbf24" opacity="0.85" />
                </g>
                <g className="sg-orbit-ccw" style={{ transformOrigin: '410px 410px' }}>
                  <circle
                    cx="410"
                    cy="410"
                    r="268"
                    fill="none"
                    stroke="rgba(186,230,253,0.12)"
                    strokeWidth="1"
                    strokeDasharray="2 14"
                  />
                  <circle cx="410" cy="678" r="2.6" fill="#bae6fd" opacity="0.7" />
                </g>
                <circle
                  cx="410"
                  cy="410"
                  r="190"
                  fill="none"
                  stroke="rgba(56,189,248,0.1)"
                  strokeWidth="1"
                />
                <line x1="20" y1="410" x2="62" y2="410" stroke="rgba(125,211,252,0.28)" strokeWidth="1" />
                <line x1="758" y1="410" x2="800" y2="410" stroke="rgba(125,211,252,0.28)" strokeWidth="1" />
              </svg>

              {/* Soft left/right sci-fi hero sprites framing the centered title poster on lg+ */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden lg:block"
              >
                {/* Left: Drifting escape spacecraft */}
                <img
                  src="/assets/sprites/ship.png"
                  alt=""
                  className="sg-ship-hover absolute top-[20%] left-[8%] h-36 w-auto object-contain opacity-90 drop-shadow-[0_18px_36px_rgba(56,189,248,0.34)] xl:left-[12%] xl:h-44"
                />
                <img
                  src="/assets/sprites/loot_ammo.png"
                  alt=""
                  className="sg-loot-drift absolute bottom-[24%] left-[14%] h-10 w-auto object-contain drop-shadow-[0_0_16px_rgba(245,158,11,0.5)] xl:left-[17%]"
                  style={{ animationDelay: '0.4s' }}
                />

                {/* Right: Weightless astronaut + gentle pickup accents */}
                <img
                  src="/assets/sprites/astronaut.png"
                  alt=""
                  className="sg-float-hero absolute right-[7%] bottom-[16%] h-[320px] w-auto object-contain opacity-95 drop-shadow-[0_26px_44px_rgba(2,6,23,0.92)] xl:right-[11%] xl:h-[370px]"
                />
                <img
                  src="/assets/sprites/loot_oxygen.png"
                  alt=""
                  className="sg-loot-drift absolute top-[21%] right-[14%] h-10 w-auto object-contain drop-shadow-[0_0_16px_rgba(56,189,248,0.52)] xl:right-[18%]"
                  style={{ animationDelay: '1.9s' }}
                />
                <img
                  src="/assets/sprites/loot_health.png"
                  alt=""
                  className="sg-loot-drift absolute top-[46%] right-[24%] h-8 w-auto object-contain drop-shadow-[0_0_14px_rgba(74,222,128,0.48)] xl:right-[26%]"
                  style={{ animationDelay: '3.2s' }}
                />
              </div>
            </>
          )}

          {/* Centered Title Stack — Name Above, Options Below */}
          <section
            className={`relative z-20 flex w-full flex-col items-center text-center ${
              isCompactLandscape ? 'max-w-xl gap-4' : 'max-w-md gap-7 sm:gap-9'
            }`}
          >
            {/* Title Hero Cluster */}
            <header className="relative flex w-full flex-col items-center">
              {/* Soft breathing cyan atmospheric halo behind the logo */}
              <div
                aria-hidden="true"
                className="sg-halo-breathe pointer-events-none absolute -top-10 left-1/2 h-40 w-[340px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.28)_0%,rgba(14,165,233,0.08)_48%,transparent_76%)] blur-2xl sm:h-48 sm:w-[460px]"
              />

              {/* Subtle centered mobile ship/astronaut duo accent above title only when tall enough */}
              {viewport.isNarrowPortrait && (
                <div
                  aria-hidden="true"
                  className="relative mb-3 flex h-24 w-48 items-center justify-center"
                >
                  <img
                    src="/assets/sprites/ship.png"
                    alt=""
                    className="sg-ship-hover absolute top-1 left-2 h-14 w-auto object-contain opacity-90 drop-shadow-[0_8px_18px_rgba(56,189,248,0.34)]"
                  />
                  <img
                    src="/assets/sprites/astronaut.png"
                    alt=""
                    className="sg-float-hero relative z-10 h-24 w-auto object-contain drop-shadow-[0_14px_24px_rgba(2,6,23,0.92)]"
                  />
                </div>
              )}

              {/* Primary Game Emblem */}
              <div className="relative z-10">
                <SpaceGunLogo size={isCompactLandscape ? 'lg' : 'xl'} />
              </div>

              {/* Clean balanced tagline */}
              <p
                className={`mt-2.5 max-w-sm text-xs leading-relaxed tracking-[0.14em] text-slate-200/85 uppercase [text-wrap:balance] sm:mt-3.5 sm:text-[13px] ${
                  isCompactLandscape ? 'text-[11px]' : ''
                }`}
              >
                Zero-Gravity Deep Space Survival
              </p>

              {/* Delicate centered hairline divider with glowing diamond core */}
              <div
                aria-hidden="true"
                className={`mt-3 flex w-full max-w-[260px] items-center gap-3 sm:mt-4 sm:max-w-[320px] ${
                  isCompactLandscape ? 'mt-2.5' : ''
                }`}
              >
                <span className="h-px flex-1 bg-gradient-to-r from-transparent via-sky-300/55 to-sky-300/85" />
                <span className="h-1.5 w-1.5 rotate-45 bg-sky-300 shadow-[0_0_10px_rgba(125,211,252,0.95)]" />
                <span className="h-px flex-1 bg-gradient-to-l from-transparent via-sky-300/55 to-sky-300/85" />
              </div>
            </header>

            {/* Primary Centered Menu Stack (nothing below Exit) */}
            <nav
              aria-label="Main Menu"
              className={`w-full ${
                isCompactLandscape
                  ? 'grid max-w-lg grid-cols-2 gap-2.5'
                  : 'mx-auto flex max-w-[310px] flex-col gap-3 sm:max-w-[332px]'
              }`}
            >
              {/* Focal PLAY CTA — luminous double-layer octagonal bevel */}
              <div
                className={`scifi-bevel-lg bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 p-[1px] shadow-[0_14px_40px_rgba(245,158,11,0.34)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_48px_rgba(245,158,11,0.5)] active:translate-y-0 active:scale-[0.99] ${
                  isCompactLandscape ? 'col-span-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuSelect();
                    onPlay();
                  }}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className={`scifi-bevel-lg sg-cta-sheen flex w-full cursor-pointer items-center justify-center gap-2.5 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 px-8 text-sm font-extrabold tracking-[0.28em] whitespace-nowrap text-slate-950 uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:text-[15px] ${
                    isCompactLandscape ? 'min-h-[44px]' : 'min-h-[54px]'
                  }`}
                >
                  <Play className="h-4 w-4 fill-slate-950 stroke-slate-950" />
                  <span>Play</span>
                </button>
              </div>

              {/* Secondary Aerospace Beveled Options */}
              {SECONDARY_MENU_ACTIONS.map(({ id, label, icon: Icon }) => (
                <div
                  key={id}
                  className="scifi-bevel bg-gradient-to-r from-sky-300/20 via-sky-300/45 to-sky-300/20 p-[1px] transition-all duration-200 hover:-translate-y-0.5 hover:from-sky-300/65 hover:via-sky-200/95 hover:to-sky-300/65 hover:shadow-[0_10px_28px_rgba(56,189,248,0.24)] active:translate-y-0 active:scale-[0.99]"
                >
                  <button
                    type="button"
                    onClick={() => navigate(id)}
                    onMouseEnter={() => soundEngine.playMenuHover()}
                    className={`scifi-bevel group flex w-full cursor-pointer items-center justify-center gap-2.5 bg-[#060f22]/82 px-6 text-xs font-semibold tracking-[0.22em] whitespace-nowrap text-slate-100 uppercase backdrop-blur-md transition-colors hover:bg-[#0c1e3e]/92 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:text-[13px] ${
                      isCompactLandscape ? 'min-h-[42px]' : 'min-h-[48px]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-sky-400 transition-colors group-hover:text-sky-200" />
                    <span>{label}</span>
                  </button>
                </div>
              ))}

              {/* Quiet EXIT Control */}
              <div className="scifi-bevel bg-gradient-to-r from-slate-500/20 via-slate-400/35 to-slate-500/20 p-[1px] transition-all duration-200 hover:-translate-y-0.5 hover:from-rose-400/45 hover:via-rose-300/70 hover:to-rose-400/45 active:translate-y-0 active:scale-[0.99]">
                <button
                  type="button"
                  onClick={handleExitAction}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className={`scifi-bevel group flex w-full cursor-pointer items-center justify-center gap-2.5 bg-[#050a16]/76 px-6 text-xs font-semibold tracking-[0.22em] whitespace-nowrap text-slate-300 uppercase backdrop-blur-md transition-colors hover:bg-rose-950/55 hover:text-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400 sm:text-[13px] ${
                    isCompactLandscape ? 'min-h-[42px]' : 'min-h-[46px]'
                  }`}
                >
                  <Power className="h-3.5 w-3.5 text-slate-400 transition-colors group-hover:text-rose-300" />
                  <span>Exit</span>
                </button>
              </div>
            </nav>
          </section>

          {/* Subtle Developer Credit anchored cleanly near the bottom of the Main Dashboard */}
          <p className="pointer-events-none absolute inset-x-0 bottom-3 z-20 px-4 text-center text-[10px] font-medium tracking-[0.26em] text-slate-300/80 uppercase drop-shadow-[0_1px_6px_rgba(2,6,23,0.95)] sm:bottom-5 sm:text-[11px] sm:tracking-[0.3em]">
            DEVELOPED BY PRAKALP STUDIOS
          </p>
        </main>
      )}

      {view === 'THREAT_LEVEL' && <ThreatLevelPage onBack={() => setView('MAIN')} />}

      {view === 'SETTINGS' && (
        <SettingsPage
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onBack={() => setView('MAIN')}
        />
      )}

      {view === 'CREDITS' && <CreditsPage onBack={() => setView('MAIN')} />}

      {view === 'EXIT_STANDBY' && (
        <div className="relative z-10 flex h-full w-full items-center justify-center p-5">
          <div className="scifi-bevel-lg bg-gradient-to-br from-sky-300/50 via-sky-500/20 to-sky-300/40 p-[1px] shadow-[0_24px_60px_rgba(2,6,23,0.85)]">
            <div className="scifi-bevel-lg w-full max-w-md bg-[#060e20]/94 p-6 text-center backdrop-blur-md sm:p-8">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-sky-400/35 bg-slate-900/90">
                <Power className="h-5 w-5 text-sky-300" />
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-50">Session Standby</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Browser embeds prevent windows from closing automatically. You may safely close this
                tab, or return to the Main Dashboard below.
              </p>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuSelect();
                  setView('MAIN');
                }}
                className="scifi-bevel mt-6 min-h-[46px] w-full cursor-pointer bg-amber-400 px-5 py-2.5 text-sm font-bold tracking-[0.16em] text-slate-950 uppercase transition-colors hover:bg-amber-300"
              >
                Return to Main Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
