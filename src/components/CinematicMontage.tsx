import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, FastForward } from 'lucide-react';
import { SUIT_TRIM_PALETTE } from '../config/gameConfig';
import { useViewportInfo } from '../hooks/useViewportInfo';
import { soundEngine } from '../services/soundEffects';
import { MontageKind, PlayerIdentity } from '../types/game';
import { AstronautPortrait } from './AstronautPortrait';
import { SpaceGunLogo } from './SpaceGunLogo';
import shuttleBridgeImg from '../assets/images/montage_shuttle_bridge_1797002392332.jpg';
import evaAirlockImg from '../assets/images/montage_eva_airlock_1797002394346.jpg';
import titleBackdropImg from '../assets/images/space_gun_title_backdrop_1797000811270.jpg';
import octaNebulaImg from '../assets/images/octa_arena_nebula_1797000812232.jpg';
import octaRevealImg from '../assets/images/montage_octa_reveal_1797002393998.jpg';

interface MontageScene {
  id: string;
  backdropUrl: string;
  kicker: string;
  headline: string;
  subtitle: string;
  durationMs: number;
  withHelmet: boolean;
  showPortrait: boolean;
  portraitSide: 'left' | 'right' | 'center';
  accent: 'amber' | 'sky' | 'purple' | 'emerald';
  audioTone: 'calm' | 'ominous' | 'triumph';
  panFrom: { scale: number; x: number; y: number };
  panTo: { scale: number; x: number; y: number };
}

interface CinematicMontageProps {
  kind: MontageKind;
  identity: PlayerIdentity;
  onComplete: () => void;
}

function buildScenes(kind: MontageKind, pilotName: string): MontageScene[] {
  if (kind === 'INTRO_LAUNCH') {
    return [
      {
        id: 'intro-bridge',
        backdropUrl: shuttleBridgeImg,
        kicker: 'Flight Deck · Base Corvette',
        headline: `Mission Briefing: ${pilotName}`,
        subtitle:
          'Long-range telemetry detects hostile cephalopod swarms 3.5 km beyond the perimeter. Suit integrity and life support are synced to your profile.',
        durationMs: 4600,
        withHelmet: false,
        showPortrait: true,
        portraitSide: 'left',
        accent: 'amber',
        audioTone: 'calm',
        panFrom: { scale: 1.02, x: -12, y: 0 },
        panTo: { scale: 1.1, x: 10, y: -6 },
      },
      {
        id: 'intro-airlock',
        backdropUrl: evaAirlockImg,
        kicker: 'EVA Airlock · Zero-Friction Protocol',
        headline: 'Recoil Propulsion Only',
        subtitle:
          'Conventional thrusters are offline. Fire your Space Gun opposite the direction you want to travel—there is no friction in open space.',
        durationMs: 4800,
        withHelmet: true,
        showPortrait: true,
        portraitSide: 'right',
        accent: 'sky',
        audioTone: 'calm',
        panFrom: { scale: 1.08, x: 12, y: 4 },
        panTo: { scale: 1.0, x: -8, y: -4 },
      },
      {
        id: 'intro-void',
        backdropUrl: titleBackdropImg,
        kicker: 'Target Perimeter · 3,500 Meters',
        headline: 'Into the Outer Sector',
        subtitle:
          'Collect floating Ammo (+50), Health, and O₂ packs as you navigate deep space. Reach 3,500 m from the ship to confront OCTA-842.',
        durationMs: 4600,
        withHelmet: true,
        showPortrait: true,
        portraitSide: 'center',
        accent: 'amber',
        audioTone: 'triumph',
        panFrom: { scale: 1.0, x: 0, y: 8 },
        panTo: { scale: 1.11, x: 0, y: -8 },
      },
    ];
  }

  if (kind === 'TRAINING_DEPARTURE') {
    return [
      {
        id: 'departure-certified',
        backdropUrl: evaAirlockImg,
        kicker: 'ISRO Training Complete · Cleared for Flight',
        headline: `Astronaut Qualified: ${pilotName}`,
        subtitle:
          'Zero-gravity recoil propulsion, target engagement, and orbital navigation certified. You are officially cleared for mission departure.',
        durationMs: 4400,
        withHelmet: true,
        showPortrait: true,
        portraitSide: 'left',
        accent: 'emerald',
        audioTone: 'triumph',
        panFrom: { scale: 1.02, x: -10, y: 0 },
        panTo: { scale: 1.09, x: 10, y: 0 },
      },
      {
        id: 'departure-launch',
        backdropUrl: shuttleBridgeImg,
        kicker: 'ISRO Launch Complex · Liftoff',
        headline: 'Boarding & Leaving Earth',
        subtitle:
          'Sealed aboard the mission spacecraft, main ignition lifts you clear of Earth atmosphere into deep interplanetary transit.',
        durationMs: 4500,
        withHelmet: false,
        showPortrait: true,
        portraitSide: 'right',
        accent: 'amber',
        audioTone: 'calm',
        panFrom: { scale: 1.06, x: 10, y: 4 },
        panTo: { scale: 1.0, x: -10, y: -4 },
      },
      {
        id: 'departure-jupiter',
        backdropUrl: titleBackdropImg,
        kicker: 'Jupiter Orbit · Forward Human Outpost',
        headline: 'Approaching the Jupiter Station',
        subtitle:
          'After crossing deep space, the human-built space station near Jupiter comes into view. Prepare for EVA deployment—your Space Gun is your only thrust.',
        durationMs: 5000,
        withHelmet: true,
        showPortrait: true,
        portraitSide: 'center',
        accent: 'sky',
        audioTone: 'triumph',
        panFrom: { scale: 1.0, x: 0, y: 8 },
        panTo: { scale: 1.11, x: 0, y: -8 },
      },
    ];
  }

  if (kind === 'BOSS_OCTA842') {
    return [
      {
        id: 'boss-perimeter',
        backdropUrl: octaNebulaImg,
        kicker: 'Radial Distance 3,500 m Reached',
        headline: `${pilotName} · Containment Active`,
        subtitle:
          'Exploration thrusters locked. Fixed combat arena boundaries are now active—wall impacts will rebound your trajectory.',
        durationMs: 3400,
        withHelmet: true,
        showPortrait: true,
        portraitSide: 'left',
        accent: 'purple',
        audioTone: 'ominous',
        panFrom: { scale: 1.02, x: -10, y: 0 },
        panTo: { scale: 1.09, x: 8, y: 0 },
      },
      {
        id: 'boss-octa-reveal',
        backdropUrl: octaRevealImg,
        kicker: 'Apex Threat Detected · 100 HP',
        headline: 'OCTA-842',
        subtitle:
          'Evade 5-second tentacle sweeps, shoot incoming 10-second bubbles, and eliminate minion pairs spawned every 20 HP lost.',
        durationMs: 3900,
        withHelmet: true,
        showPortrait: false,
        portraitSide: 'left',
        accent: 'purple',
        audioTone: 'ominous',
        panFrom: { scale: 1.0, x: 0, y: 6 },
        panTo: { scale: 1.12, x: 0, y: -8 },
      },
    ];
  }

  if (kind === 'BOSS_BB55') {
    return [
      {
        id: 'bb55-perimeter',
        backdropUrl: titleBackdropImg,
        kicker: 'Radial Distance 5,500 m Reached',
        headline: `${pilotName} · Unidentified Silhouette`,
        subtitle:
          'A solitary figure is moving across the sector without a spacesuit. It glides backward while facing your position.',
        durationMs: 3600,
        withHelmet: true,
        showPortrait: true,
        portraitSide: 'left',
        accent: 'sky',
        audioTone: 'ominous',
        panFrom: { scale: 1.02, x: -8, y: 0 },
        panTo: { scale: 1.08, x: 8, y: 0 },
      },
      {
        id: 'bb55-designation',
        backdropUrl: octaNebulaImg,
        kicker: 'Specimen Designation · 200 HP',
        headline: 'BB-55',
        subtitle:
          'Fixed arena containment re-engaged. Only one entity is real when it splits—observe closely before firing.',
        durationMs: 3800,
        withHelmet: true,
        showPortrait: true,
        portraitSide: 'right',
        accent: 'sky',
        audioTone: 'ominous',
        panFrom: { scale: 1.0, x: 0, y: 4 },
        panTo: { scale: 1.09, x: 0, y: -6 },
      },
    ];
  }

  if (kind === 'BOSS_FINAL') {
    return [
      {
        id: 'final-perimeter',
        backdropUrl: titleBackdropImg,
        kicker: 'Radial Distance 8,000 m Reached',
        headline: `${pilotName} · Signal Blackout`,
        subtitle:
          'Every star directly ahead has been blotted out. Deep-space telemetry returns no match for what occupies the void.',
        durationMs: 3600,
        withHelmet: true,
        showPortrait: true,
        portraitSide: 'left',
        accent: 'emerald',
        audioTone: 'ominous',
        panFrom: { scale: 1.02, x: -10, y: 0 },
        panTo: { scale: 1.09, x: 8, y: 0 },
      },
      {
        id: 'final-eyes',
        backdropUrl: octaNebulaImg,
        kicker: 'Containment Arena Locked · 300 HP',
        headline: 'Hold Your Ground',
        subtitle:
          'Something immense is sliding in from the edge of the sector. Evade the emerald flashes every 5 seconds.',
        durationMs: 3800,
        withHelmet: true,
        showPortrait: true,
        portraitSide: 'right',
        accent: 'emerald',
        audioTone: 'ominous',
        panFrom: { scale: 1.0, x: 0, y: 4 },
        panTo: { scale: 1.1, x: 0, y: -6 },
      },
    ];
  }

  return [
    {
      id: 'victory-clear',
      backdropUrl: octaNebulaImg,
      kicker: 'Final Threat Neutralized',
      headline: 'Outer Sector Cleared',
      subtitle:
        'All outer perimeters—3.5 km, 5.5 km, and 8.0 km—are clear. Deep-space telemetry confirms no remaining anomalies.',
      durationMs: 3600,
      withHelmet: true,
      showPortrait: true,
      portraitSide: 'right',
      accent: 'emerald',
      audioTone: 'triumph',
      panFrom: { scale: 1.04, x: 8, y: 0 },
      panTo: { scale: 1.1, x: -8, y: 0 },
    },
    {
      id: 'victory-bridge',
      backdropUrl: shuttleBridgeImg,
      kicker: 'Extraction Complete',
      headline: `Welcome Back, ${pilotName}`,
      subtitle:
        'Airlock sealed and oxygen stabilized. Your pilot record remains logged for the next deployment.',
      durationMs: 4000,
      withHelmet: false,
      showPortrait: true,
      portraitSide: 'center',
      accent: 'emerald',
      audioTone: 'triumph',
      panFrom: { scale: 1.08, x: 0, y: -4 },
      panTo: { scale: 1.0, x: 0, y: 4 },
    },
  ];
}

const ACCENT_MAP = {
  amber: {
    kicker: 'text-amber-400',
    bar: 'bg-amber-400',
    border: 'border-amber-500/40',
    btn: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
  },
  sky: {
    kicker: 'text-sky-400',
    bar: 'bg-sky-400',
    border: 'border-sky-500/40',
    btn: 'bg-sky-400 hover:bg-sky-300 text-slate-950',
  },
  purple: {
    kicker: 'text-purple-400',
    bar: 'bg-purple-500',
    border: 'border-purple-500/50',
    btn: 'bg-purple-500 hover:bg-purple-400 text-white',
  },
  emerald: {
    kicker: 'text-emerald-400',
    bar: 'bg-emerald-400',
    border: 'border-emerald-500/40',
    btn: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
  },
} as const;

export const CinematicMontage: React.FC<CinematicMontageProps> = ({
  kind,
  identity,
  onComplete,
}) => {
  const scenes = useMemo(() => buildScenes(kind, identity.name), [kind, identity.name]);
  const [sceneIndex, setSceneIndex] = useState(0);
  const viewport = useViewportInfo();
  const current = scenes[sceneIndex];
  const suitTrim = SUIT_TRIM_PALETTE[identity.appearance.suitTrim];
  const accent = ACCENT_MAP[current.accent];
  const portraitSize = viewport.isShortLandscape
    ? 96
    : viewport.isNarrowPortrait
      ? 124
      : current.portraitSide === 'center'
        ? 190
        : 210;

  useEffect(() => {
    setSceneIndex(0);
  }, [kind]);

  useEffect(() => {
    if (!kind.startsWith('BOSS_')) {
      soundEngine.playCinematicCue(current.audioTone);
    }
    const timer = window.setTimeout(() => {
      if (sceneIndex < scenes.length - 1) {
        setSceneIndex((i) => i + 1);
      } else {
        onComplete();
      }
    }, current.durationMs);

    return () => window.clearTimeout(timer);
  }, [kind, sceneIndex, scenes.length, current.durationMs, current.audioTone, onComplete]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        onComplete();
      } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
        e.preventDefault();
        if (sceneIndex < scenes.length - 1) {
          setSceneIndex((i) => i + 1);
        } else {
          onComplete();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sceneIndex, scenes.length, onComplete]);

  const handleNext = () => {
    if (sceneIndex < scenes.length - 1) {
      setSceneIndex((i) => i + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="safe-area-shell fixed inset-0 z-40 flex flex-col justify-between bg-[#03050B] select-none">
      {/* Top Cinema Letterbox Bar */}
      <div className="relative z-20 flex h-13 shrink-0 items-center justify-between border-b border-slate-900 bg-black px-4 sm:h-16 sm:px-10">
        <div className="flex items-center gap-2.5 text-xs text-slate-400">
          <SpaceGunLogo size="sm" />
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular whitespace-nowrap">
            Scene {sceneIndex + 1} / {scenes.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
        >
          <FastForward className="h-3.5 w-3.5" />
          Skip
        </button>
      </div>

      {/* Widescreen Cinematic Viewport */}
      <div className="relative flex-1 overflow-hidden bg-[#050812]">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeInOut' }}
            className="absolute inset-0"
          >
            {/* Ken Burns moving backdrop plate */}
            <motion.img
              src={current.backdropUrl}
              alt={current.headline}
              referrerPolicy="no-referrer"
              initial={{
                scale: current.panFrom.scale,
                x: current.panFrom.x,
                y: current.panFrom.y,
              }}
              animate={{
                scale: current.panTo.scale,
                x: current.panTo.x,
                y: current.panTo.y,
              }}
              transition={{ duration: current.durationMs / 1000, ease: 'linear' }}
              className="h-full w-full object-cover"
            />

            {/* Measured cinematic contrast vignette */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/65" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/75 via-transparent to-black/65" />

            {/* Subtle film-frame corner ticks */}
            <div className="pointer-events-none absolute inset-3 border border-white/5 sm:inset-6" />

            {/* Customized Pilot Composition */}
            <div className="relative z-10 mx-auto flex h-full max-w-6xl items-center overflow-y-auto px-4 py-4 sm:px-12">
              <div
                className={`my-auto flex w-full flex-col items-center gap-4 sm:flex-row sm:gap-6 ${
                  current.portraitSide === 'right'
                    ? 'sm:flex-row-reverse sm:justify-between'
                    : current.portraitSide === 'center' && !viewport.isShortLandscape
                      ? 'sm:flex-col sm:justify-center sm:text-center'
                      : 'sm:justify-between'
                }`}
              >
                {current.showPortrait && (
                  <motion.div
                    initial={{ opacity: 0, y: 18, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.7, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className={`relative flex shrink-0 flex-col items-center ${
                      current.portraitSide === 'center' ? '' : 'sm:mx-4'
                    }`}
                  >
                    <div
                      className="rounded-full p-1 shadow-2xl sm:p-1.5"
                      style={{
                        boxShadow: `0 0 55px ${suitTrim.glow}`,
                        border: `1px solid ${suitTrim.primary}`,
                        background: 'rgba(6, 9, 19, 0.72)',
                      }}
                    >
                      <AstronautPortrait
                        appearance={identity.appearance}
                        size={portraitSize}
                        withHelmet={current.withHelmet}
                        withWristComm={true}
                      />
                    </div>
                    <div className="mt-2 font-mono-tabular text-xs font-medium text-slate-300 sm:mt-3">
                      {identity.name}
                    </div>
                  </motion.div>
                )}

                {/* Cinematic Dialogue / Narrative Overlay */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className={`w-full max-w-xl rounded-xl border ${accent.border} bg-[#060913]/82 p-4 backdrop-blur-md sm:p-6 ${
                    current.portraitSide === 'center' && !viewport.isShortLandscape
                      ? 'mx-auto text-center'
                      : ''
                  }`}
                >
                  <p className={`text-xs font-semibold tracking-wide ${accent.kicker}`}>
                    {current.kicker}
                  </p>
                  <h2 className="font-display mt-1 text-xl font-bold text-slate-50 sm:mt-1.5 sm:text-4xl">
                    {current.headline}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-200 sm:mt-3 sm:text-base">
                    {current.subtitle}
                  </p>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Scene progress bar along bottom edge of cinema frame */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-slate-900">
          <motion.div
            key={`bar-${current.id}`}
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: current.durationMs / 1000, ease: 'linear' }}
            className={`h-full ${accent.bar}`}
          />
        </div>
      </div>

      {/* Bottom Cinema Letterbox Bar */}
      <div className="relative z-20 flex h-14 shrink-0 items-center justify-between border-t border-slate-900 bg-black px-4 sm:h-20 sm:px-10">
        <div className="flex items-center gap-2">
          {scenes.map((scene, idx) => (
            <button
              key={scene.id}
              type="button"
              onClick={() => setSceneIndex(idx)}
              aria-label={`Jump to scene ${idx + 1}`}
              className={`h-2.5 cursor-pointer rounded-full transition-all ${
                idx === sceneIndex
                  ? 'w-8 bg-slate-100'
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
          {sceneIndex < scenes.length - 1 ? 'Next Scene' : 'Continue'}
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
