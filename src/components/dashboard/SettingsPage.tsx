import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Music, RotateCcw, Trash2, Volume2 } from 'lucide-react';
import {
  clearCustomEndingAudio,
  loadCustomEndingAudioMeta,
  saveCustomEndingAudio,
} from '../../services/endingAudio';
import {
  DEFAULT_KEY_BINDINGS,
  DEFAULT_SETTINGS,
  DEFAULT_TOUCH_CONTROLS,
} from '../../services/identityStorage';
import { soundEngine } from '../../services/soundEffects';
import { CreditsContent } from './CreditsPage';
import {
  AspectMode,
  GameSettings,
  QualityLevel,
} from '../../types/game';

interface SettingsPageProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onBack: () => void;
}

type SettingsTab = 'audio' | 'display' | 'graphics' | 'gameplay' | 'credits';

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('audio');
  const [isFullscreenActive, setIsFullscreenActive] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [fullscreenNote, setFullscreenNote] = useState<string>('');
  const [endingTrackName, setEndingTrackName] = useState<string | null>(null);
  const trackInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void loadCustomEndingAudioMeta().then((meta) => {
      if (meta) setEndingTrackName(meta.name);
    });
  }, []);

  useEffect(() => {
    const syncFs = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreenActive(fs);
    };
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const handleToggleFullscreen = async () => {
    setFullscreenNote('');
    soundEngine.playMenuSelect();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        onUpdateSettings({ ...settings, fullscreen: true });
      } else {
        await document.exitFullscreen();
        onUpdateSettings({ ...settings, fullscreen: false });
      }
    } catch {
      setFullscreenNote('Fullscreen is restricted by the current embed container.');
    }
  };

  const handleRestoreDefaults = () => {
    soundEngine.playMenuSelect();
    onUpdateSettings({
      ...DEFAULT_SETTINGS,
      keyBindings: { ...DEFAULT_KEY_BINDINGS },
      touchControls: { ...DEFAULT_TOUCH_CONTROLS },
      fullscreen: isFullscreenActive,
    });
  };

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'audio', label: 'Audio' },
    { id: 'display', label: 'Display' },
    { id: 'graphics', label: 'Graphics' },
    { id: 'gameplay', label: 'Gameplay' },
    { id: 'credits', label: 'Credits' },
  ];

  return (
    <div className="relative z-10 mx-auto flex h-full w-full max-w-5xl flex-col px-4 py-4 sm:px-8 sm:py-8">
      {/* Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-sky-500/20 pb-4">
        <div>
          <p className="text-[11px] font-medium tracking-wider text-sky-400 uppercase sm:text-xs">
            System Configuration
          </p>
          <h1 className="font-display mt-0.5 text-xl font-bold text-slate-50 sm:text-3xl">
            Settings
          </h1>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleRestoreDefaults}
            onMouseEnter={() => soundEngine.playMenuHover()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/75 px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Restore Defaults</span>
            <span className="sm:hidden">Reset</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuBack();
              onBack();
            }}
            onMouseEnter={() => soundEngine.playMenuHover()}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/85 px-4 py-2 text-xs font-semibold whitespace-nowrap text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        </div>
      </div>

      {/* Category Tabs (horizontally scrollable on very narrow phones) */}
      <div className="my-3.5 flex shrink-0 gap-1.5 overflow-x-auto rounded-xl border border-slate-800/90 bg-slate-950/75 p-1.5 backdrop-blur-md sm:my-5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.playMenuSelect();
                setActiveTab(tab.id);
              }}
              onMouseEnter={() => soundEngine.playMenuHover()}
              className={`min-h-[40px] flex-1 shrink-0 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4 sm:text-sm ${
                active
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/50'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Settings Panel */}
      <div className="scifi-panel flex-1 overflow-y-auto rounded-xl p-4 backdrop-blur-md sm:p-8">
        {activeTab === 'audio' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">Master Audio</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Enable or mute all synthesized weapons, ambient space audio, and menu effects.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextEnabled = !settings.soundEnabled;
                  onUpdateSettings({ ...settings, soundEnabled: nextEnabled });
                  if (nextEnabled) {
                    setTimeout(() => soundEngine.playMenuSelect(), 20);
                  }
                }}
                className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  settings.soundEnabled
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                }`}
              >
                {settings.soundEnabled ? 'Enabled' : 'Muted'}
              </button>
            </div>

            {/* Volume sliders */}
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="master-vol" className="font-medium text-slate-200">
                    Master Volume
                  </label>
                  <span className="font-mono-tabular text-xs font-semibold text-sky-300">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  id="master-vol"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.masterVolume * 100)}
                  onChange={(e) => {
                    const val = Number(e.target.value) / 100;
                    onUpdateSettings({
                      ...settings,
                      masterVolume: val,
                      soundVolume: val,
                    });
                  }}
                  className="h-2 w-full cursor-pointer accent-amber-400"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="music-vol" className="font-medium text-slate-200">
                    Music &amp; Space Ambience Volume
                  </label>
                  <span className="font-mono-tabular text-xs font-semibold text-sky-300">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  id="music-vol"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.musicVolume * 100)}
                  onChange={(e) => {
                    const val = Number(e.target.value) / 100;
                    onUpdateSettings({ ...settings, musicVolume: val });
                    soundEngine.ensureAmbience();
                  }}
                  className="h-2 w-full cursor-pointer accent-sky-400"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="sfx-vol" className="font-medium text-slate-200">
                    Sound Effects Volume
                  </label>
                  <span className="font-mono-tabular text-xs font-semibold text-sky-300">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  id="sfx-vol"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.sfxVolume * 100)}
                  onChange={(e) => {
                    const val = Number(e.target.value) / 100;
                    onUpdateSettings({ ...settings, sfxVolume: val });
                  }}
                  className="h-2 w-full cursor-pointer accent-sky-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => soundEngine.playShoot()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/60"
              >
                <Volume2 className="h-3.5 w-3.5 text-sky-300" />
                Test Weapon Sound
              </button>
            </div>

            <div className="border-t border-slate-800 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    Ending Soundtrack (The Last Mission)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {endingTrackName
                      ? `Loaded: ${endingTrackName}`
                      : 'Optional local .mp4 / .mp3 / .wav recording for the 1:50 ending montage.'}
                  </p>
                  <p className="mt-1 text-[11px] text-sky-300/90">
                    Original Song: &ldquo;Тёмная ночь&rdquo; (Dark Is the Night, 1943) · Original
                    Singer: Mark Bernes
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={trackInputRef}
                    type="file"
                    accept="audio/*,video/mp4,video/webm"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const ok = await saveCustomEndingAudio(file);
                      if (ok) {
                        setEndingTrackName(file.name);
                      }
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => trackInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/60"
                  >
                    <Music className="h-3.5 w-3.5 text-sky-300" />
                    {endingTrackName ? 'Replace Audio' : 'Attach Soundtrack'}
                  </button>
                  {endingTrackName && (
                    <button
                      type="button"
                      onClick={async () => {
                        await clearCustomEndingAudio();
                        setEndingTrackName(null);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'display' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">Fullscreen</h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Expand SPACE GUN to fill your display when supported by the browser.
                </p>
                {fullscreenNote && <p className="mt-1 text-xs text-amber-400">{fullscreenNote}</p>}
              </div>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  isFullscreenActive
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-400/60'
                }`}
              >
                {isFullscreenActive ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              </button>
            </div>

            <div>
              <div className="mb-2">
                <h3 className="text-sm font-medium text-slate-200">Render Resolution Scale</h3>
                <p className="text-xs text-slate-400">
                  Controls gameplay canvas pixel density for performance or crispness.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {([1, 0.85, 0.7] as const).map((scale) => {
                  const active = settings.resolutionScale === scale;
                  return (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuSelect();
                        onUpdateSettings({ ...settings, resolutionScale: scale });
                      }}
                      className={`font-mono-tabular cursor-pointer rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {Math.round(scale * 100)}% {scale === 1 ? 'Native' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2">
                <h3 className="text-sm font-medium text-slate-200">Screen Scaling &amp; Aspect Ratio</h3>
                <p className="text-xs text-slate-400">
                  Fill the entire window or constrain gameplay to a 16:9 widescreen frame.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'fill', label: 'Fill Viewport' },
                    { id: '16:9', label: '16:9 Widescreen' },
                  ] as { id: AspectMode; label: string }[]
                ).map((mode) => {
                  const active = settings.aspectMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuSelect();
                        onUpdateSettings({ ...settings, aspectMode: mode.id });
                      }}
                      className={`cursor-pointer rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'graphics' && (
          <div className="space-y-6">
            <div>
              <div className="mb-2">
                <h3 className="text-sm font-medium text-slate-200">Graphics Quality</h3>
                <p className="text-xs text-slate-400">
                  Adjusts starfield layers, nebula shading, and environmental detail.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {(['high', 'medium', 'low'] as QualityLevel[]).map((lvl) => {
                  const active = settings.graphicsQuality === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuSelect();
                        onUpdateSettings({ ...settings, graphicsQuality: lvl });
                      }}
                      className={`cursor-pointer rounded-lg border px-3 py-2.5 text-xs font-semibold capitalize transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2">
                <h3 className="text-sm font-medium text-slate-200">Visual Effects Quality</h3>
                <p className="text-xs text-slate-400">
                  Controls plasma glow halos, energy strikes, and laser bloom rendering.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {(['high', 'medium', 'low'] as QualityLevel[]).map((lvl) => {
                  const active = settings.effectsQuality === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuSelect();
                        onUpdateSettings({ ...settings, effectsQuality: lvl });
                      }}
                      className={`cursor-pointer rounded-lg border px-3 py-2.5 text-xs font-semibold capitalize transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-5 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 p-4">
                <div>
                  <div className="text-sm font-medium text-slate-200">Particle Effects</div>
                  <div className="text-xs text-slate-400">Thruster sparks &amp; impact bursts</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuSelect();
                    onUpdateSettings({ ...settings, particleEffects: !settings.particleEffects });
                  }}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold ${
                    settings.particleEffects
                      ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/50'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {settings.particleEffects ? 'On' : 'Off'}
                </button>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 p-4">
                <div>
                  <div className="text-sm font-medium text-slate-200">Sector Distance Rings</div>
                  <div className="text-xs text-slate-400">500 m &amp; boss perimeter arcs</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuSelect();
                    onUpdateSettings({ ...settings, showSpaceGrid: !settings.showSpaceGrid });
                  }}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold ${
                    settings.showSpaceGrid
                      ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/50'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {settings.showSpaceGrid ? 'On' : 'Off'}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'gameplay' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 p-4">
              <div>
                <div className="text-sm font-medium text-slate-200">Camera Screen Shake</div>
                <div className="text-xs text-slate-400">
                  Subtle camera impact feedback on hull damage and boss strikes.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuSelect();
                  onUpdateSettings({ ...settings, screenShake: !settings.screenShake });
                }}
                className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold ${
                  settings.screenShake
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/50'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.screenShake ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 p-4">
              <div>
                <div className="text-sm font-medium text-slate-200">In-Flight Control Hints</div>
                <div className="text-xs text-slate-400">
                  Display brief recoil propulsion reminder at the start of exploration.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuSelect();
                  onUpdateSettings({ ...settings, showControlHints: !settings.showControlHints });
                }}
                className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold ${
                  settings.showControlHints
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/50'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.showControlHints ? 'On' : 'Off'}
              </button>
            </div>
          </div>
        )}
        {activeTab === 'credits' && <CreditsContent />}
      </div>
    </div>
  );
};
