import React, { useState } from 'react';
import { Power } from 'lucide-react';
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

export const MainDashboard: React.FC<MainDashboardProps> = ({
  settings,
  onPlay,
  onUpdateSettings,
}) => {
  const [view, setView] = useState<DashboardView>('MAIN');
  const viewport = useViewportInfo();

  const navigate = (next: DashboardView) => {
    soundEngine.playMenuSelect();
    setView(next);
  };

  const handleExitAction = () => {
    soundEngine.playMenuBack();
    setView('EXIT_STANDBY');
  };

  const isSubPage = view !== 'MAIN' && view !== 'EXIT_STANDBY';
  const useTwoColLandscape = viewport.isShortLandscape && viewport.width >= 520;
  const compactLandscapeGrid = viewport.isShortLandscape && viewport.height < 390;

  return (
    <div className="safe-area-shell relative h-full w-full overflow-hidden bg-[#040711] text-slate-100 select-none">
      <BackgroundSlideshow dimmed={isSubPage || view === 'EXIT_STANDBY'} />

      {view === 'MAIN' && (
        <main className="relative z-10 flex h-full w-full overflow-y-auto px-5 py-6 sm:px-10 md:px-14 lg:px-20">
          {useTwoColLandscape ? (
            /* Short landscape phone layout: two balanced columns so all 4 buttons stay above fold */
            <div className="my-auto grid w-full grid-cols-12 items-center gap-6">
              <header className="col-span-5 flex flex-col justify-center">
                <SpaceGunLogo size="md" className="origin-left" />
                <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-slate-300 sm:text-sm">
                  Top-down zero-friction space survival. Fire opposite your target trajectory to
                  navigate deep space.
                </p>
              </header>

              <nav
                aria-label="Main Menu"
                className={`col-span-7 grid gap-2.5 ${
                  compactLandscapeGrid ? 'grid-cols-2' : 'grid-cols-1 max-w-sm ml-auto w-full'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuSelect();
                    onPlay();
                  }}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-lg bg-amber-500 px-5 text-sm font-bold tracking-widest text-slate-950 uppercase shadow-lg shadow-amber-500/20 transition-all duration-150 hover:bg-amber-400 active:scale-[0.99] ${
                    compactLandscapeGrid ? 'col-span-2' : ''
                  }`}
                >
                  <span>PLAY</span>
                  {!compactLandscapeGrid && (
                    <span className="font-mono-tabular text-xs font-semibold text-slate-900/80">
                      Start Run
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('THREAT_LEVEL')}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className="flex min-h-[42px] w-full cursor-pointer items-center justify-between rounded-lg border border-slate-700/75 bg-[#091022]/85 px-5 text-sm font-semibold tracking-wider text-slate-100 uppercase backdrop-blur-md transition-all duration-150 hover:border-sky-400/65 hover:bg-[#0D1730]/90"
                >
                  <span>THREAT LEVEL</span>
                  {!compactLandscapeGrid && (
                    <span className="font-mono-tabular text-xs text-slate-400">3 Contacts</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('SETTINGS')}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className="flex min-h-[42px] w-full cursor-pointer items-center justify-between rounded-lg border border-slate-700/75 bg-[#091022]/85 px-5 text-sm font-semibold tracking-wider text-slate-100 uppercase backdrop-blur-md transition-all duration-150 hover:border-sky-400/65 hover:bg-[#0D1730]/90"
                >
                  <span>SETTINGS</span>
                  {!compactLandscapeGrid && (
                    <span className="font-mono-tabular text-xs text-slate-400">Audio · Display</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('CREDITS')}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className="flex min-h-[42px] w-full cursor-pointer items-center justify-between rounded-lg border border-slate-700/75 bg-[#091022]/85 px-5 text-sm font-semibold tracking-wider text-slate-100 uppercase backdrop-blur-md transition-all duration-150 hover:border-sky-400/65 hover:bg-[#0D1730]/90"
                >
                  <span>CREDITS</span>
                  {!compactLandscapeGrid && (
                    <span className="font-mono-tabular text-xs text-slate-400">Music · Cast</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleExitAction}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className="flex min-h-[42px] w-full cursor-pointer items-center justify-between rounded-lg border border-slate-800/80 bg-[#070B17]/80 px-5 text-sm font-semibold tracking-wider text-slate-300 uppercase backdrop-blur-md transition-all duration-150 hover:border-rose-500/50 hover:text-rose-200"
                >
                  <span>EXIT</span>
                </button>
              </nav>
            </div>
          ) : (
            /* Portrait phone & standard desktop layout */
            <div
              className={`flex w-full flex-col ${
                viewport.isNarrowPortrait
                  ? 'mx-auto max-w-sm justify-between py-4'
                  : 'my-auto max-w-md justify-center gap-9'
              }`}
            >
              <header className={viewport.isNarrowPortrait ? 'mt-4 text-center' : ''}>
                <div className={viewport.isNarrowPortrait ? 'flex justify-center' : ''}>
                  <SpaceGunLogo
                    size={viewport.width < 380 ? 'md' : 'lg'}
                    className={viewport.isNarrowPortrait ? '' : 'origin-left sm:scale-110'}
                  />
                </div>
                <p
                  className={`mt-3 text-sm leading-relaxed text-slate-300 ${
                    viewport.isNarrowPortrait ? 'mx-auto max-w-xs' : 'max-w-sm'
                  }`}
                >
                  Top-down zero-friction space survival. Fire opposite your target trajectory to
                  navigate deep space.
                </p>
              </header>

              {/* Primary Navigation Buttons (nothing below EXIT) */}
              <nav
                aria-label="Main Menu"
                className={`flex flex-col gap-2.5 ${viewport.isNarrowPortrait ? 'mb-3' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuSelect();
                    onPlay();
                  }}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className="flex min-h-[50px] w-full cursor-pointer items-center justify-between rounded-lg bg-amber-500 px-6 text-sm font-bold tracking-widest text-slate-950 uppercase shadow-lg shadow-amber-500/20 transition-all duration-150 hover:translate-x-1 hover:bg-amber-400 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  <span>PLAY</span>
                  <span className="font-mono-tabular text-xs font-semibold text-slate-900/80">
                    Start Run
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('THREAT_LEVEL')}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className="flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-lg border border-slate-700/75 bg-[#091022]/85 px-6 text-sm font-semibold tracking-wider text-slate-100 uppercase backdrop-blur-md transition-all duration-150 hover:translate-x-1 hover:border-sky-400/65 hover:bg-[#0D1730]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <span>THREAT LEVEL</span>
                  <span className="font-mono-tabular text-xs text-slate-400">3 Contacts</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('SETTINGS')}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className="flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-lg border border-slate-700/75 bg-[#091022]/85 px-6 text-sm font-semibold tracking-wider text-slate-100 uppercase backdrop-blur-md transition-all duration-150 hover:translate-x-1 hover:border-sky-400/65 hover:bg-[#0D1730]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <span>SETTINGS</span>
                  <span className="font-mono-tabular text-xs text-slate-400">Audio · Display</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('CREDITS')}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className="flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-lg border border-slate-700/75 bg-[#091022]/85 px-6 text-sm font-semibold tracking-wider text-slate-100 uppercase backdrop-blur-md transition-all duration-150 hover:translate-x-1 hover:border-sky-400/65 hover:bg-[#0D1730]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  <span>CREDITS</span>
                  <span className="font-mono-tabular text-xs text-slate-400">Music · Program</span>
                </button>

                <button
                  type="button"
                  onClick={handleExitAction}
                  onMouseEnter={() => soundEngine.playMenuHover()}
                  className="flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-lg border border-slate-800/80 bg-[#070B17]/80 px-6 text-sm font-semibold tracking-wider text-slate-300 uppercase backdrop-blur-md transition-all duration-150 hover:translate-x-1 hover:border-rose-500/50 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
                >
                  <span>EXIT</span>
                </button>
              </nav>
            </div>
          )}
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
          <div className="scifi-panel w-full max-w-md rounded-2xl p-6 text-center backdrop-blur-md sm:p-8">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-slate-700 bg-slate-900">
              <Power className="h-5 w-5 text-slate-300" />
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
              className="mt-6 min-h-[46px] w-full cursor-pointer rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
            >
              Return to Main Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
