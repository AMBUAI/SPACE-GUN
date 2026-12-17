import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ChevronRight,
  Cpu,
  FastForward,
  Mail,
  Rocket,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import { SUIT_TRIM_PALETTE } from '../config/gameConfig';
import { useViewportInfo } from '../hooks/useViewportInfo';
import { soundEngine } from '../services/soundEffects';
import { PlayerIdentity } from '../types/game';
import { AstronautPortrait } from './AstronautPortrait';
import { SpaceGunLogo } from './SpaceGunLogo';
import evaAirlockImg from '../assets/images/montage_eva_airlock_1797002394346.jpg';
import shuttleBridgeImg from '../assets/images/montage_shuttle_bridge_1797002392332.jpg';

interface ISROTrainingMontageProps {
  identity: PlayerIdentity;
  onStartTraining: () => void;
  onSkipToGameplay?: () => void;
}

type TrainingStageKey =
  | 'email'
  | 'fitness'
  | 'zerog'
  | 'simulation'
  | 'suit'
  | 'spacecraft';

interface TrainingMontageScene {
  id: TrainingStageKey;
  kicker: string;
  headline: string;
  subtitle: string;
  durationMs: number;
  withHelmet: boolean;
  backdropUrl?: string;
  accent: 'amber' | 'sky' | 'emerald';
  audioCue: 'dispatch' | 'calm' | 'triumph';
}

function buildTrainingScenes(pilotName: string): TrainingMontageScene[] {
  return [
    {
      id: 'email',
      kicker: 'Incoming Transmission · Civilian Terminal',
      headline: `Selection Notice: ${pilotName}`,
      subtitle:
        'An encrypted ISRO selection notice interrupts an ordinary evening. You have been chosen for a classified deep-space mission beyond standard orbital flights.',
      durationMs: 6500,
      withHelmet: false,
      accent: 'amber',
      audioCue: 'dispatch',
    },
    {
      id: 'fitness',
      kicker: 'ISRO Conditioning Complex · Phase A',
      headline: 'Physical Fitness & Endurance',
      subtitle:
        'Track sprints, high-load strength drills, endurance circuits, and agility tests reshape civilian reflexes for deep-space survival.',
      durationMs: 5600,
      withHelmet: false,
      backdropUrl: evaAirlockImg,
      accent: 'amber',
      audioCue: 'calm',
    },
    {
      id: 'zerog',
      kicker: 'Orbital Drop Tower · Phase B',
      headline: 'Zero-Gravity Chamber',
      subtitle:
        'Suspended inside the weightless chamber, ordinary steps find no floor. Walking and running fail completely—only controlled directional force can move your body.',
      durationMs: 5800,
      withHelmet: false,
      accent: 'sky',
      audioCue: 'calm',
    },
    {
      id: 'simulation',
      kicker: 'Deep-Space Simulator Bay · Phase C',
      headline: 'Spacecraft Simulation Training',
      subtitle:
        'Inside the full-motion cockpit simulator, navigation vectors, attitude recovery, and uncharted sector maneuvers prepare you for orbital vacuum.',
      durationMs: 5600,
      withHelmet: false,
      backdropUrl: shuttleBridgeImg,
      accent: 'sky',
      audioCue: 'calm',
    },
    {
      id: 'suit',
      kicker: 'EVA Gear Room · Phase D',
      headline: 'Spacesuit & Oxygen Integration',
      subtitle:
        'Custom EVA armor, visor helmet seal, oxygen reserve gauges, and the left-wrist tactical communicator lock directly onto your suit profile.',
      durationMs: 5800,
      withHelmet: true,
      backdropUrl: evaAirlockImg,
      accent: 'emerald',
      audioCue: 'calm',
    },
    {
      id: 'spacecraft',
      kicker: 'Launch Hangar · Phase E',
      headline: 'Corvette Familiarization',
      subtitle:
        'Interior instrumentation, Space Gun bay locks, and departure checklists complete. One step remains before launch: live Zero-G recoil qualification.',
      durationMs: 5600,
      withHelmet: true,
      backdropUrl: shuttleBridgeImg,
      accent: 'amber',
      audioCue: 'triumph',
    },
  ];
}

const ACCENT_STYLES = {
  amber: {
    kicker: 'text-amber-400',
    border: 'border-amber-500/40',
    bar: 'bg-amber-400',
    btn: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
  },
  sky: {
    kicker: 'text-sky-400',
    border: 'border-sky-500/40',
    bar: 'bg-sky-400',
    btn: 'bg-sky-400 hover:bg-sky-300 text-slate-950',
  },
  emerald: {
    kicker: 'text-emerald-400',
    border: 'border-emerald-500/40',
    bar: 'bg-emerald-400',
    btn: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
  },
} as const;

export const ISROTrainingMontage: React.FC<ISROTrainingMontageProps> = ({
  identity,
  onStartTraining,
  onSkipToGameplay,
}) => {
  const scenes = useMemo(() => buildTrainingScenes(identity.name), [identity.name]);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [suitHelmetLocked, setSuitHelmetLocked] = useState(false);
  const viewport = useViewportInfo();

  const current = scenes[sceneIndex];
  const accent = ACCENT_STYLES[current.accent];
  const suitTrim = SUIT_TRIM_PALETTE[identity.appearance.suitTrim];

  const portraitSize = viewport.isShortLandscape
    ? 86
    : viewport.isNarrowPortrait
      ? 106
      : 156;

  // Trigger helmet lock animation midway through the Spacesuit Preparation stage
  useEffect(() => {
    setSuitHelmetLocked(false);
    if (current.id !== 'suit') return;
    const t = window.setTimeout(() => setSuitHelmetLocked(true), 1900);
    return () => window.clearTimeout(t);
  }, [current.id]);

  // Audio cue & auto-advance timer
  useEffect(() => {
    if (current.audioCue === 'dispatch') {
      soundEngine.playDispatchChime();
    } else {
      soundEngine.playCinematicCue(current.audioCue);
    }

    const timer = window.setTimeout(() => {
      if (sceneIndex < scenes.length - 1) {
        setSceneIndex((i) => i + 1);
      } else {
        onStartTraining();
      }
    }, current.durationMs);

    return () => window.clearTimeout(timer);
  }, [sceneIndex, scenes.length, current.durationMs, current.audioCue, onStartTraining]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        onStartTraining();
      } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
        e.preventDefault();
        if (sceneIndex < scenes.length - 1) {
          setSceneIndex((i) => i + 1);
        } else {
          onStartTraining();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sceneIndex, scenes.length, onStartTraining]);

  const handleNext = () => {
    if (sceneIndex < scenes.length - 1) {
      setSceneIndex((i) => i + 1);
    } else {
      onStartTraining();
    }
  };

  const showHelmetOnPortrait =
    current.id === 'suit' ? suitHelmetLocked : current.withHelmet;

  return (
    <div className="safe-area-shell fixed inset-0 z-40 flex flex-col justify-between bg-[#03050B] select-none">
      {/* Top Cinema Letterbox Bar */}
      <div className="relative z-20 flex h-13 shrink-0 items-center justify-between gap-2 border-b border-slate-900 bg-black px-3 sm:h-16 sm:px-8">
        <div className="flex min-w-0 items-center gap-2 text-xs text-slate-400">
          <SpaceGunLogo size="sm" />
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <span className="font-mono-tabular hidden whitespace-nowrap sm:inline">
            ISRO File {sceneIndex + 1} / {scenes.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onSkipToGameplay && (
            <button
              type="button"
              onClick={onSkipToGameplay}
              className="min-h-[38px] cursor-pointer rounded-lg border border-slate-800/80 bg-transparent px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-200 sm:text-xs"
            >
              Skip All
            </button>
          )}
          <button
            type="button"
            onClick={onStartTraining}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-[11px] font-medium whitespace-nowrap text-slate-200 transition-colors hover:border-sky-500/50 hover:text-white sm:text-xs"
          >
            <FastForward className="h-3.5 w-3.5 text-sky-400" />
            <span>Skip to Training</span>
          </button>
        </div>
      </div>

      {/* Main Theatrical Stage */}
      <div className="relative flex-1 overflow-hidden bg-[#050812]">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
            className="absolute inset-0"
          >
            {/* Dynamic Environmental Backdrop per Stage */}
            {current.backdropUrl ? (
              <motion.img
                src={current.backdropUrl}
                alt={current.headline}
                initial={{ scale: 1.02, x: -10 }}
                animate={{ scale: 1.1, x: 10 }}
                transition={{ duration: current.durationMs / 1000, ease: 'linear' }}
                className="h-full w-full object-cover opacity-55"
              />
            ) : current.id === 'email' ? (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(245,158,11,0.12),transparent_48%),radial-gradient(circle_at_80%_75%,rgba(14,165,233,0.14),transparent_52%),linear-gradient(180deg,#090E1B_0%,#040710_100%)]" />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(56,189,248,0.18),transparent_60%),linear-gradient(180deg,#061124_0%,#03060E_100%)]" />
            )}

            {/* Holographic / Architectural Motion Grids */}
            {(current.id === 'zerog' || current.id === 'simulation') && (
              <div
                className="pointer-events-none absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(56,189,248,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.22) 1px, transparent 1px)',
                  backgroundSize: '42px 42px',
                }}
              />
            )}

            {/* Vignettes */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/92 via-black/40 to-black/72" />
            <div className="pointer-events-none absolute inset-3 border border-white/5 sm:inset-5" />

            {/* Stage Content Composition */}
            <div className="relative z-10 mx-auto flex h-full max-w-6xl items-center overflow-y-auto px-4 py-4 sm:px-10">
              <div className="my-auto grid w-full grid-cols-1 items-center gap-4 md:grid-cols-12 md:gap-8">
                {/* Left / Visual Stage Module */}
                <div className="flex flex-col items-center justify-center md:col-span-5">
                  <motion.div
                    animate={
                      current.id === 'zerog'
                        ? {
                            y: [-10, 10, -10],
                            rotate: [-4, 5, -4],
                          }
                        : current.id === 'fitness'
                          ? { y: [0, -6, 0, -4, 0], scale: [1, 1.03, 1] }
                          : { y: [0, -3, 0] }
                    }
                    transition={{
                      duration: current.id === 'fitness' ? 1.4 : 4.2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="relative flex flex-col items-center"
                  >
                    {current.id === 'zerog' && (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
                        className="pointer-events-none absolute -inset-5 rounded-full border border-dashed border-sky-400/45"
                      />
                    )}
                    <div
                      className="rounded-full p-1.5 shadow-2xl transition-all duration-500"
                      style={{
                        boxShadow: `0 0 48px ${suitTrim.glow}`,
                        border: `1.5px solid ${suitTrim.primary}`,
                        background: 'rgba(6, 10, 22, 0.8)',
                      }}
                    >
                      <AstronautPortrait
                        appearance={identity.appearance}
                        size={portraitSize}
                        withHelmet={showHelmetOnPortrait}
                        withWristComm={current.id === 'suit' || current.id === 'spacecraft'}
                        commActive={current.id === 'suit' && suitHelmetLocked}
                      />
                    </div>
                    <div className="font-mono-tabular mt-2.5 text-xs font-semibold tracking-wider text-slate-200">
                      {identity.name}
                    </div>
                  </motion.div>

                  {/* Stage-Specific Animated Telemetry Strip */}
                  {current.id === 'fitness' && (
                    <div className="scifi-panel mt-3 grid w-full max-w-xs grid-cols-2 gap-2 rounded-xl p-3 text-[11px]">
                      {[
                        { label: 'Track Sprint', pct: '96%' },
                        { label: 'Endurance', pct: '92%' },
                        { label: 'Strength Load', pct: '94%' },
                        { label: 'Agility Sync', pct: '98%' },
                      ].map((metric, idx) => (
                        <div key={metric.label}>
                          <div className="flex justify-between text-slate-300">
                            <span>{metric.label}</span>
                            <span className="font-mono-tabular text-amber-400">{metric.pct}</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-900">
                            <motion.div
                              initial={{ width: '15%' }}
                              animate={{ width: metric.pct }}
                              transition={{ duration: 1.4, delay: idx * 0.25 }}
                              className="h-full bg-amber-400"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {current.id === 'zerog' && (
                    <div className="scifi-panel mt-3 flex w-full max-w-xs items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-[11px]">
                      <div className="flex items-center gap-2 text-sky-300">
                        <Wind className="h-4 w-4 shrink-0" />
                        <span>Surface Traction: 0.00 G</span>
                      </div>
                      <span className="font-mono-tabular font-semibold text-rose-400">
                        NO WALK
                      </span>
                    </div>
                  )}

                  {current.id === 'simulation' && (
                    <div className="scifi-panel mt-3 grid w-full max-w-xs grid-cols-3 gap-2 rounded-xl p-2.5 text-center text-[10px]">
                      <div>
                        <div className="text-slate-400">ATTITUDE</div>
                        <div className="font-mono-tabular mt-0.5 font-semibold text-sky-300">
                          LOCKED
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">COCKPIT</div>
                        <div className="font-mono-tabular mt-0.5 font-semibold text-emerald-400">
                          ACTIVE
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">VECTOR</div>
                        <div className="font-mono-tabular mt-0.5 font-semibold text-amber-300">
                          SIM-03
                        </div>
                      </div>
                    </div>
                  )}

                  {current.id === 'suit' && (
                    <div className="scifi-panel mt-3 grid w-full max-w-xs grid-cols-2 gap-2 rounded-xl p-3 text-[11px]">
                      <div className="flex items-center gap-1.5 text-slate-200">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                        <span>{suitHelmetLocked ? 'Visor Sealed' : 'Fitting Helmet'}</span>
                      </div>
                      <div className="font-mono-tabular text-right text-sky-300">O₂ · 100%</div>
                      <div className="flex items-center gap-1.5 text-slate-200">
                        <Activity className="h-3.5 w-3.5 text-emerald-400" />
                        <span>L-Wrist Comm</span>
                      </div>
                      <div className="font-mono-tabular text-right text-emerald-400">LOCKED</div>
                    </div>
                  )}

                  {current.id === 'spacecraft' && (
                    <div className="scifi-panel mt-3 flex w-full max-w-xs items-center justify-between rounded-xl px-3.5 py-2.5 text-[11px]">
                      <div className="flex items-center gap-2 text-amber-300">
                        <Rocket className="h-4 w-4 shrink-0" />
                        <span>Corvette Pre-Flight Check</span>
                      </div>
                      <span className="font-mono-tabular font-semibold text-emerald-400">
                        READY
                      </span>
                    </div>
                  )}
                </div>

                {/* Right / Story & ISRO Email Dispatch */}
                <div className="md:col-span-7">
                  {current.id === 'email' ? (
                    <motion.div
                      initial={{ opacity: 0, y: 18, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.55 }}
                      className="scifi-panel overflow-hidden rounded-2xl !border-amber-500/45 bg-[#060B18]/92 shadow-2xl backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between border-b border-amber-500/25 bg-amber-500/10 px-4 py-2.5 sm:px-6">
                        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                          <Mail className="h-4 w-4" />
                          <span>ISRO // CLASSIFIED SELECTION DISPATCH</span>
                        </div>
                        <span className="font-mono-tabular text-[10px] text-amber-200/80 uppercase">
                          Priority Alpha
                        </span>
                      </div>
                      <div className="space-y-3 p-4 text-xs sm:p-6 sm:text-sm">
                        <div className="font-mono-tabular grid grid-cols-1 gap-1 border-b border-slate-800 pb-3 text-[11px] text-slate-400 sm:grid-cols-2">
                          <div>
                            FROM:{' '}
                            <span className="text-slate-200">
                              ISRO Special Projects Directorate
                            </span>
                          </div>
                          <div>
                            TO: <span className="font-semibold text-amber-300">{identity.name}</span>
                          </div>
                        </div>

                        <h2 className="font-display text-lg font-bold text-slate-50 sm:text-2xl">
                          Special Deep-Space Mission Selection
                        </h2>

                        <p className="leading-relaxed text-slate-200">
                          Candidate <span className="font-semibold text-amber-300">{identity.name}</span>,
                          you have been selected by the Indian Space Research Organisation for an
                          urgent, classified deep-space operation outside standard orbital flight
                          programmes.
                        </p>
                        <p className="leading-relaxed text-slate-300">
                          Full mission parameters remain sealed. Report immediately to the ISRO
                          Astronaut Conditioning Facility to begin physical, zero-gravity, and
                          spacecraft qualification.
                        </p>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5 }}
                      className={`rounded-2xl border ${accent.border} bg-[#060A16]/85 p-4 backdrop-blur-md sm:p-7`}
                    >
                      <div className="flex items-center gap-2">
                        <Cpu className={`h-3.5 w-3.5 ${accent.kicker}`} />
                        <p className={`text-xs font-semibold tracking-wide uppercase ${accent.kicker}`}>
                          {current.kicker}
                        </p>
                      </div>
                      <h2 className="font-display mt-1.5 text-xl font-bold text-slate-50 sm:text-3xl">
                        {current.headline}
                      </h2>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-200 sm:mt-3 sm:text-base">
                        {current.subtitle}
                      </p>
                    </motion.div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Bottom Progress Bar */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-slate-900">
          <motion.div
            key={`train-bar-${current.id}`}
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: current.durationMs / 1000, ease: 'linear' }}
            className={`h-full ${accent.bar}`}
          />
        </div>
      </div>

      {/* Bottom Cinema Letterbox Bar */}
      <div className="relative z-20 flex h-14 shrink-0 items-center justify-between border-t border-slate-900 bg-black px-4 sm:h-18 sm:px-8">
        <div className="flex items-center gap-2">
          {scenes.map((scene, idx) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => setSceneIndex(idx)}
              aria-label={`Jump to stage ${idx + 1}: ${scene.headline}`}
              className={`h-2.5 cursor-pointer rounded-full transition-all ${
                idx === sceneIndex
                  ? 'w-7 bg-slate-100'
                  : idx < sceneIndex
                    ? 'w-2.5 bg-slate-500 hover:bg-slate-400'
                    : 'w-2.5 bg-slate-800 hover:bg-slate-600'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleNext}
          className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${accent.btn}`}
        >
          {sceneIndex < scenes.length - 1 ? 'Next Stage' : 'Enter Zero-G Simulation'}
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
