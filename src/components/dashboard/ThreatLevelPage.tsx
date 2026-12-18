import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { BOSS_INTELLIGENCE_LIST, BossBriefingKey } from '../../config/bossDatabase';
import { soundEngine } from '../../services/soundEffects';

interface ThreatLevelPageProps {
  onBack: () => void;
  initialBossId?: BossBriefingKey;
}

function renderBossThumbnail(bossId: BossBriefingKey): React.ReactNode {
  if (bossId === 'OCTA_842') {
    return (
      <div className="scifi-chamfer-sm mb-3 flex h-24 items-center justify-center overflow-hidden border border-purple-500/30 bg-[#08091A]/90 p-1.5 sm:h-28">
        <img
          src="/assets/sprites/octa_boss.png"
          alt="OCTA-842 Mechanical Octopus"
          className="h-full w-auto max-w-full object-contain drop-shadow-[0_0_14px_rgba(249,115,22,0.4)] transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  if (bossId === 'BB_55') {
    return (
      <div className="scifi-chamfer-sm mb-3 flex h-24 items-center justify-center overflow-hidden border border-purple-500/35 bg-[#070B16]/90 p-1.5 sm:h-28">
        <img
          src="/assets/sprites/bb55_main.png"
          alt="BB-55 The Cloning Boss"
          className="h-full w-auto max-w-full object-contain drop-shadow-[0_0_14px_rgba(168,85,247,0.45)] transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div className="scifi-chamfer-sm mb-3 flex h-24 items-center justify-center overflow-hidden border border-green-500/30 bg-[#020307] p-1.5 sm:h-28">
      <img
        src="/assets/sprites/final_serpent_full.png"
        alt="Unidentified Cosmic Serpent"
        className="h-full w-auto max-w-full object-contain drop-shadow-[0_0_16px_rgba(74,222,128,0.48)] transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}

export const ThreatLevelPage: React.FC<ThreatLevelPageProps> = ({
  onBack,
  initialBossId = 'OCTA_842',
}) => {
  const [selectedBossId, setSelectedBossId] = React.useState<BossBriefingKey>(initialBossId);
  React.useEffect(() => {
    setSelectedBossId(initialBossId);
  }, [initialBossId]);
  const selectedBoss =
    BOSS_INTELLIGENCE_LIST.find((b) => b.id === selectedBossId) ?? BOSS_INTELLIGENCE_LIST[0];

  return (
    <div className="relative z-10 mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden px-3 py-2.5 sm:px-8 sm:py-5">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-sky-500/20 pb-2 sm:pb-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-medium tracking-wider text-sky-400 uppercase sm:text-xs">
            Sector Intelligence Database
          </p>
          <h1 className="font-display mt-0.5 text-lg font-bold text-slate-50 sm:text-2xl">
            Threat Level
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playMenuBack();
            onBack();
          }}
          onMouseEnter={() => soundEngine.playMenuHover()}
          className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/85 px-3.5 py-1 text-xs font-semibold whitespace-nowrap text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white sm:min-h-[40px] sm:px-4 sm:py-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      </div>

      {/* Desktop View (lg+): All Three Boss Database Entries Side-by-Side Without Scrolling */}
      <div className="mt-4 hidden min-h-0 flex-1 grid-cols-3 gap-4 lg:grid">
        {BOSS_INTELLIGENCE_LIST.map((boss) => {
          const isFinal = boss.id === 'FINAL_BOSS';
          const isFocused = boss.id === selectedBossId;
          const slotTextClass =
            boss.accent === 'purple'
              ? 'text-purple-300'
              : boss.accent === 'green'
                ? 'text-green-400'
                : 'text-slate-300';

          return (
            <article
              key={boss.id}
              onClick={() => setSelectedBossId(boss.id)}
              className={`group scifi-panel flex cursor-pointer flex-col justify-between rounded-xl p-5 backdrop-blur-md transition-all duration-200 ${
                isFinal
                  ? isFocused
                    ? '!border-green-400/75 shadow-[0_0_28px_rgba(34,197,94,0.16)]'
                    : '!border-green-500/35 hover:!border-green-400/60'
                  : isFocused
                    ? boss.accent === 'purple'
                      ? '!border-amber-400/65 shadow-[0_0_28px_rgba(245,158,11,0.14)]'
                      : '!border-purple-400/70 shadow-[0_0_28px_rgba(168,85,247,0.15)]'
                    : 'hover:!border-sky-400/50'
              }`}
            >
              <div>
                {renderBossThumbnail(boss.id)}

                <div className={`font-mono-tabular flex items-center gap-2 text-xs ${slotTextClass}`}>
                  <span>{boss.slotLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{boss.perimeterLabel}</span>
                </div>
                <h2 className="font-display mt-1 text-xl font-bold text-slate-50">
                  {boss.displayName}
                </h2>

                <div className="font-mono-tabular mt-2.5 grid grid-cols-2 gap-3 border-y border-slate-800/90 py-2 text-xs">
                  <div>
                    <div className="text-slate-400">Health</div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-100">
                      {boss.healthHp} HP
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Encounter</div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-100">
                      {boss.encounterMeters.toLocaleString()} m
                    </div>
                  </div>
                </div>

                <ul className="mt-2.5 space-y-1.5 text-sm text-slate-300">
                  {boss.observations.map((obs) => (
                    <li key={obs}>• {obs}</li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>

      {/* Compact Mobile / Tablet View (< lg): Single-Screen Selector + Card With Zero Scrolling */}
      <div className="mt-2 flex min-h-0 flex-1 flex-col gap-2 lg:hidden">
        <div role="tablist" aria-label="Boss Contacts" className="grid shrink-0 grid-cols-3 gap-1.5">
          {BOSS_INTELLIGENCE_LIST.map((boss) => {
            const active = boss.id === selectedBoss.id;
            const activeBorder =
              boss.accent === 'purple'
                ? 'border-purple-400/70 bg-purple-950/55 text-purple-200'
                : boss.accent === 'green'
                  ? 'border-green-400/70 bg-green-950/55 text-green-300'
                  : 'border-sky-400/70 bg-slate-800/80 text-sky-200';

            return (
              <button
                key={boss.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  soundEngine.playMenuSelect();
                  setSelectedBossId(boss.id);
                }}
                className={`min-h-[34px] cursor-pointer truncate rounded-lg border px-2 py-1 text-[11px] font-bold tracking-wider uppercase transition-colors ${
                  active
                    ? activeBorder
                    : 'border-slate-800 bg-slate-900/75 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {boss.displayName}
              </button>
            );
          })}
        </div>

        <article
          className={`scifi-panel flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-xl p-3 backdrop-blur-md sm:flex-row sm:items-stretch sm:gap-4 sm:p-3 ${
            selectedBoss.id === 'FINAL_BOSS' ? '!border-green-500/40' : ''
          }`}
        >
          <div className="shrink-0 sm:flex sm:w-5/12 sm:flex-col sm:justify-center [&>div]:mb-2 sm:[&>div]:mb-0 sm:[&>div]:h-full">
            {renderBossThumbnail(selectedBoss.id)}
          </div>

          <div className="flex min-h-0 flex-1 flex-col justify-between">
            <div>
              <div
                className={`font-mono-tabular flex items-center gap-2 text-[10px] sm:text-[11px] ${
                  selectedBoss.accent === 'purple'
                    ? 'text-purple-300'
                    : selectedBoss.accent === 'green'
                      ? 'text-green-400'
                      : 'text-slate-300'
                }`}
              >
                <span>{selectedBoss.slotLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedBoss.perimeterLabel}</span>
              </div>
              <h2 className="font-display mt-0.5 text-base font-bold text-slate-50 sm:text-lg">
                {selectedBoss.displayName}
              </h2>

              <div className="font-mono-tabular my-1.5 grid grid-cols-2 gap-3 border-y border-slate-800/90 py-1 text-xs">
                <div>
                  <div className="text-[9px] text-slate-400 uppercase sm:text-[10px]">Health</div>
                  <div className="text-xs font-semibold text-slate-100 sm:text-sm">
                    {selectedBoss.healthHp} HP
                  </div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400 uppercase sm:text-[10px]">Encounter</div>
                  <div className="text-xs font-semibold text-slate-100 sm:text-sm">
                    {selectedBoss.encounterMeters.toLocaleString()} m
                  </div>
                </div>
              </div>
            </div>

            <ul className="space-y-0.5 text-[11px] leading-tight text-slate-200 sm:text-xs">
              {selectedBoss.observations.map((obs) => (
                <li key={obs}>• {obs}</li>
              ))}
            </ul>
          </div>
        </article>
      </div>
    </div>
  );
};
