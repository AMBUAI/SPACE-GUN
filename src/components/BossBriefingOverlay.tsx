import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, FastForward, Radio, ShieldAlert } from 'lucide-react';
import {
  BOSS_INTELLIGENCE_DB,
  BossBriefingKey,
  BossBriefingLine,
} from '../config/bossDatabase';
import { SUIT_TRIM_PALETTE } from '../config/gameConfig';
import { useViewportInfo } from '../hooks/useViewportInfo';
import { PlayerIdentity } from '../types/game';
import { AstronautPortrait } from './AstronautPortrait';
import { BossBriefingArt } from './BossBriefingArt';
import { SpaceGunLogo } from './SpaceGunLogo';
import { WristCommunicator, WristCommState } from './WristCommunicator';

interface BossBriefingOverlayProps {
  bossType: BossBriefingKey;
  identity: PlayerIdentity;
  onComplete: () => void;
}

type BriefingStage = 'REVEAL' | 'INTEL' | 'CLOSING';

const ACCENT_THEME = {
  purple: {
    badge: 'text-purple-300 border-purple-500/45 bg-purple-950/55',
    border: 'border-purple-500/45',
    bar: 'bg-purple-500',
    btn: 'bg-purple-500 hover:bg-purple-400 text-white',
    glow: 'rgba(168, 85, 247, 0.25)',
    kicker: 'text-purple-300',
  },
  slate: {
    badge: 'text-sky-300 border-sky-400/45 bg-slate-900/75',
    border: 'border-slate-400/45',
    bar: 'bg-sky-400',
    btn: 'bg-sky-400 hover:bg-sky-300 text-slate-950',
    glow: 'rgba(56, 189, 248, 0.22)',
    kicker: 'text-sky-300',
  },
  green: {
    badge: 'text-green-300 border-green-500/50 bg-green-950/55',
    border: 'border-green-500/50',
    bar: 'bg-green-400',
    btn: 'bg-green-500 hover:bg-green-400 text-slate-950',
    glow: 'rgba(74, 222, 128, 0.24)',
    kicker: 'text-green-400',
  },
} as const;

export const BossBriefingOverlay: React.FC<BossBriefingOverlayProps> = ({
  bossType,
  identity,
  onComplete,
}) => {
  const intel = BOSS_INTELLIGENCE_DB[bossType];
  const theme = ACCENT_THEME[intel.accent];
  const suitTrim = SUIT_TRIM_PALETTE[identity.appearance.suitTrim];
  const viewport = useViewportInfo();

  const revealLines = useMemo(
    () => intel.buildRevealLines(identity.name),
    [intel, identity.name]
  );
  const briefingLines = useMemo(
    () => intel.buildBriefingLines(identity.name),
    [intel, identity.name]
  );

  const [stage, setStage] = useState<BriefingStage>('REVEAL');
  const [lineIndex, setLineIndex] = useState(0);

  const activeLines: BossBriefingLine[] =
    stage === 'REVEAL' ? revealLines : stage === 'INTEL' ? briefingLines : [];
  const activeLine = activeLines[lineIndex] ?? null;

  const commState: WristCommState =
    stage === 'REVEAL'
      ? 'incoming'
      : stage === 'INTEL'
        ? 'transmitting'
        : 'closed';

  // Reset stage cleanly if bossType changes
  useEffect(() => {
    setStage('REVEAL');
    setLineIndex(0);
  }, [bossType]);

  // Silent text briefing progression (no spoken or radio audio during boss intro)
  useEffect(() => {
    if (stage === 'CLOSING') {
      const closeTimer = window.setTimeout(() => {
        onComplete();
      }, 420);
      return () => window.clearTimeout(closeTimer);
    }

    if (!activeLine) return;

    const timer = window.setTimeout(() => {
      if (lineIndex < activeLines.length - 1) {
        setLineIndex((i) => i + 1);
      } else if (stage === 'REVEAL') {
        setStage('INTEL');
        setLineIndex(0);
      } else {
        setStage('CLOSING');
      }
    }, activeLine.durationMs);

    return () => window.clearTimeout(timer);
  }, [stage, lineIndex, activeLine, activeLines.length, onComplete]);

  const handleAdvance = () => {
    if (stage === 'CLOSING') return;
    if (stage === 'REVEAL') {
      if (lineIndex < revealLines.length - 1) {
        setLineIndex((i) => i + 1);
      } else {
        setStage('INTEL');
        setLineIndex(0);
      }
    } else if (lineIndex < briefingLines.length - 1) {
      setLineIndex((i) => i + 1);
    } else {
      setStage('CLOSING');
    }
  };

  const handleSkip = () => {
    if (stage === 'CLOSING') return;
    setStage('CLOSING');
  };

  // Keyboard progression / skip (Escape or Space/Enter/ArrowRight)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        handleSkip();
      } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const isCompactMobile = viewport.isNarrowPortrait || viewport.isShortLandscape;
  const isLandscapeCompact = viewport.isShortLandscape || (viewport.orientation === 'landscape' && viewport.height < 520);
  const portraitSize = isLandscapeCompact
    ? 52
    : viewport.isNarrowPortrait
      ? 54
      : 88;

  return (
    <div
      data-testid="boss-briefing-overlay"
      data-boss-type={bossType}
      data-briefing-stage={stage}
      className={`safe-area-shell pointer-events-auto fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#03050B] transition-opacity duration-400 select-none ${
        stage === 'CLOSING' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Top Tactical Comms Letterbox Bar */}
      <div
        className={`relative z-20 flex shrink-0 items-center justify-between gap-2 border-b border-slate-900 bg-black/95 px-3 sm:px-8 ${
          isLandscapeCompact ? 'h-9' : 'h-10 sm:h-12'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2 text-xs text-slate-300">
          <SpaceGunLogo size="sm" />
          <span aria-hidden="true" className="hidden text-slate-600 sm:inline">
            ·
          </span>
          <span className="font-mono-tabular truncate text-[10px] font-semibold tracking-wider text-sky-300 uppercase sm:text-[11px]">
            {stage === 'REVEAL'
              ? 'Briefing 1 / 2 · Visual Reveal'
              : stage === 'INTEL'
                ? 'Briefing 2 / 2 · Threat Intelligence'
                : 'Comms Closing · Engaging'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white sm:px-3 sm:text-xs"
        >
          <FastForward className="h-3.5 w-3.5" />
          <span>Skip Briefing</span>
        </button>
      </div>

      {/* Main Two-Image Briefing Viewport (flex-fitted so communication device & boss info fit on-screen without scrolling) */}
      <div
        data-testid="briefing-viewport"
        className="relative min-h-0 flex-1 overflow-hidden bg-[#040712]"
      >
        <AnimatePresence mode="wait">
          {stage === 'REVEAL' ? (
            <motion.div
              key="briefing-image-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="relative flex h-full w-full flex-col justify-between overflow-hidden"
            >
              {/* Full-bleed Boss Identification & Reveal Canvas */}
              <div className="absolute inset-0">
                <BossBriefingArt bossType={bossType} mode="reveal" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03050B] via-transparent to-black/75" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-black/55" />
              </div>

              {/* Top Threat Header & Active Left-Wrist Comms HUD */}
              <div
                className={`relative z-10 mx-auto flex w-full max-w-6xl gap-2.5 px-3 pt-2.5 sm:px-8 sm:pt-5 ${
                  isLandscapeCompact
                    ? 'flex-row items-start justify-between'
                    : 'flex-col sm:flex-row sm:items-start sm:justify-between'
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase backdrop-blur-md sm:px-2.5 sm:py-1 sm:text-xs ${theme.badge}`}
                  >
                    <ShieldAlert className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                    <span>{intel.revealBadge}</span>
                  </div>
                  <h1
                    className={`font-display mt-1.5 font-bold tracking-tight text-slate-50 drop-shadow-lg ${
                      isLandscapeCompact ? 'text-xl' : 'text-2xl sm:text-4xl lg:text-5xl'
                    }`}
                  >
                    {intel.revealHeadline}
                  </h1>
                  <p
                    className={`mt-0.5 max-w-md text-slate-300 ${
                      isLandscapeCompact ? 'line-clamp-2 text-[11px]' : 'text-xs sm:text-sm'
                    }`}
                  >
                    {intel.appearanceSummary}
                  </p>
                </div>

                {/* Astronaut + Left-Wrist Communication Device Live Incoming Link */}
                <div className="scifi-panel flex shrink-0 items-center gap-2.5 self-start rounded-2xl p-2 backdrop-blur-md sm:gap-3 sm:p-2.5">
                  <div
                    className="shrink-0 rounded-full p-0.5"
                    style={{
                      border: `1.5px solid ${suitTrim.primary}`,
                      boxShadow: `0 0 24px ${suitTrim.glow}`,
                    }}
                  >
                    <AstronautPortrait
                      appearance={identity.appearance}
                      size={portraitSize}
                      withHelmet={true}
                      withWristComm={true}
                      commActive={true}
                    />
                  </div>
                  <WristCommunicator
                    suitTrim={identity.appearance.suitTrim}
                    commState={commState}
                    channelLabel="CMD-ALERT"
                    compact={true}
                    className="w-40 sm:w-52"
                  />
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="briefing-image-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="relative mx-auto flex h-full w-full max-w-6xl items-stretch px-2.5 py-2 sm:px-6 sm:py-4"
            >
              <div
                className={`grid h-full min-h-0 w-full gap-1.5 sm:gap-4 ${
                  isLandscapeCompact
                    ? 'grid-cols-12 grid-rows-[minmax(0,1fr)]'
                    : 'grid-cols-1 grid-rows-[minmax(0,1fr)_auto] md:grid-cols-12 md:grid-rows-[minmax(0,1fr)]'
                }`}
              >
                {/* Visual Hologram Column + (in short landscape) Left-Wrist Communicator */}
                <div
                  className={`flex min-h-0 flex-col gap-1.5 sm:gap-2 ${
                    isLandscapeCompact ? 'col-span-5' : 'md:col-span-7'
                  }`}
                >
                  {isLandscapeCompact && (
                    <div className="scifi-panel flex shrink-0 items-center gap-2 rounded-xl p-1.5 backdrop-blur-md">
                      <div
                        className="shrink-0 rounded-full p-0.5"
                        style={{
                          border: `1.5px solid ${suitTrim.primary}`,
                          boxShadow: `0 0 18px ${suitTrim.glow}`,
                        }}
                      >
                        <AstronautPortrait
                          appearance={identity.appearance}
                          size={42}
                          withHelmet={true}
                          withWristComm={true}
                          commActive={stage === 'INTEL'}
                        />
                      </div>
                      <WristCommunicator
                        suitTrim={identity.appearance.suitTrim}
                        commState={commState}
                        channelLabel="CMD-INTEL"
                        compact={true}
                        className="min-w-0 flex-1"
                      />
                    </div>
                  )}

                  <div
                    className={`relative flex min-h-[84px] flex-1 flex-col overflow-hidden rounded-xl border sm:rounded-2xl ${theme.border} bg-[#050915]/95 shadow-2xl`}
                    style={{ boxShadow: `0 0 36px ${theme.glow}` }}
                  >
                    <div className="flex shrink-0 items-center justify-between border-b border-slate-800/90 bg-slate-950/80 px-3 py-1 text-[10px] font-semibold tracking-wider uppercase sm:px-4 sm:py-2 sm:text-xs">
                      <span className={`truncate ${theme.kicker}`}>{intel.intelHeadline}</span>
                      <span className="font-mono-tabular shrink-0 text-slate-400">
                        ISRO ARCHIVE
                      </span>
                    </div>

                    <div className="min-h-0 flex-1">
                      <BossBriefingArt bossType={bossType} mode="intel" />
                    </div>
                  </div>
                </div>

                {/* Right / Lower Column: Left-Wrist Communicator + Full Boss Intelligence Card */}
                <div
                  className={`flex min-h-0 flex-col justify-between gap-1.5 sm:gap-3 ${
                    isLandscapeCompact ? 'col-span-7' : 'md:col-span-5 md:h-full'
                  }`}
                >
                  {/* Wrist Communicator + Astronaut (shown here on desktop & portrait mobile) */}
                  {!isLandscapeCompact && (
                    <div className="scifi-panel flex shrink-0 items-center gap-2.5 rounded-xl p-2 backdrop-blur-md sm:gap-3 sm:rounded-2xl sm:p-2.5">
                      <div
                        className="shrink-0 rounded-full p-0.5"
                        style={{
                          border: `1.5px solid ${suitTrim.primary}`,
                          boxShadow: `0 0 22px ${suitTrim.glow}`,
                        }}
                      >
                        <AstronautPortrait
                          appearance={identity.appearance}
                          size={isCompactMobile ? 46 : 74}
                          withHelmet={true}
                          withWristComm={true}
                          commActive={stage === 'INTEL'}
                        />
                      </div>
                      <WristCommunicator
                        suitTrim={identity.appearance.suitTrim}
                        commState={commState}
                        channelLabel="CMD-INTEL"
                        compact={true}
                        className="min-w-0 flex-1"
                      />
                    </div>
                  )}

                  {/* Single-Source-of-Truth Tactical Facts Card */}
                  <div
                    className={`scifi-panel flex min-h-0 flex-col justify-between rounded-xl border sm:rounded-2xl md:flex-1 ${theme.border} ${
                      isLandscapeCompact ? 'h-full p-2.5' : 'p-2.5 sm:p-4'
                    } backdrop-blur-md`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className={`font-mono-tabular truncate text-[10px] font-semibold sm:text-[11px] ${theme.kicker}`}
                          >
                            {intel.slotLabel} · {intel.perimeterLabel}
                          </p>
                          <h2
                            className={`font-display truncate font-bold text-slate-50 ${
                              isLandscapeCompact ? 'text-base' : 'text-base sm:text-2xl'
                            }`}
                          >
                            {intel.displayName}
                          </h2>
                        </div>
                        <Radio className={`h-4 w-4 shrink-0 animate-pulse sm:h-5 sm:w-5 ${theme.kicker}`} />
                      </div>

                      <div
                        className={`font-mono-tabular grid grid-cols-2 gap-2 border-y border-slate-800/90 text-xs ${
                          isLandscapeCompact ? 'my-1.5 py-1.5' : 'my-2 py-1.5 sm:my-2.5 sm:py-2.5'
                        }`}
                      >
                        <div>
                          <div className="text-[9px] text-slate-400 uppercase sm:text-[10px]">
                            Boss Health
                          </div>
                          <div className="text-xs font-bold text-slate-100 sm:text-sm">
                            {intel.healthHp} HP
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400 uppercase sm:text-[10px]">
                            Distance
                          </div>
                          <div className="text-xs font-bold text-slate-100 sm:text-sm">
                            {intel.encounterMeters.toLocaleString()} m
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="min-h-0">
                      <div className="text-[9px] font-semibold tracking-wider text-slate-400 uppercase sm:text-[10px]">
                        Verified Combat Intelligence
                      </div>
                      <ul
                        className={`mt-1 space-y-0.5 text-slate-200 sm:mt-1.5 sm:space-y-1.5 ${
                          isLandscapeCompact
                            ? 'text-[10px] leading-tight'
                            : 'text-[11px] leading-snug sm:text-[13px]'
                        }`}
                      >
                        {intel.observations.map((obs) => (
                          <li key={obs}>• {obs}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Synchronized Commander Subtitles & Progress Controls */}
      <div
        className={`relative z-20 shrink-0 border-t border-slate-900 bg-black/95 px-3 sm:px-8 ${
          isLandscapeCompact ? 'py-1.5' : 'py-2 sm:py-3'
        }`}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          {/* Subtitle Strip */}
          <div
            data-testid="commander-subtitle"
            className={`min-w-0 flex-1 rounded-xl border ${theme.border} bg-[#060B18] px-3 ${
              isLandscapeCompact ? 'py-1' : 'py-1.5 sm:px-3.5 sm:py-2'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[9px] font-bold tracking-wider uppercase sm:text-[10px]">
              <span className={`flex items-center gap-1.5 ${theme.kicker}`}>
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                Commander · Left-Wrist Comms
              </span>
              <span className="font-mono-tabular text-slate-500">
                {stage === 'REVEAL'
                  ? '1 / 2'
                  : `2 / 2 · ${lineIndex + 1}/${briefingLines.length}`}
              </span>
            </div>
            <p
              className={`mt-0.5 font-medium text-slate-100 ${
                isLandscapeCompact
                  ? 'line-clamp-2 text-[11px] leading-snug'
                  : 'text-[11px] leading-snug sm:mt-1 sm:text-sm sm:leading-relaxed'
              }`}
            >
              {activeLine?.text ?? 'Transmission closed. Engaging containment arena.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleAdvance}
            className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors ${
              isLandscapeCompact ? 'min-h-[34px] py-1' : 'min-h-[36px] py-1.5 sm:min-h-[42px] sm:py-2'
            } ${theme.btn}`}
          >
            <span>
              {stage === 'REVEAL'
                ? 'Next: Intel Briefing'
                : lineIndex < briefingLines.length - 1
                  ? 'Next Transmission'
                  : 'Engage Arena'}
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Subtitle segment timer bar */}
        {activeLine && (
          <div className="mx-auto mt-1.5 h-1 w-full max-w-6xl overflow-hidden rounded-full bg-slate-900">
            <motion.div
              key={activeLine.id}
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: activeLine.durationMs / 1000, ease: 'linear' }}
              className={`h-full ${theme.bar}`}
            />
          </div>
        )}
      </div>
    </div>
  );
};
