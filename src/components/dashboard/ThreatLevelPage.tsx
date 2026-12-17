import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { BOSS_INTELLIGENCE_LIST, BossBriefingKey } from '../../config/bossDatabase';
import { soundEngine } from '../../services/soundEffects';

interface ThreatLevelPageProps {
  onBack: () => void;
}

function renderBossThumbnail(bossId: BossBriefingKey): React.ReactNode {
  if (bossId === 'OCTA_842') {
    return (
      <div className="mb-3 flex h-24 items-center justify-center overflow-hidden rounded-lg border border-purple-500/25 bg-[#08091A]/90 p-1.5 sm:h-28">
        <img
          src="/assets/sprites/octa_boss.png"
          alt="OCTA-842 Mechanical Octopus"
          className="h-full w-auto max-w-full object-contain drop-shadow-[0_0_12px_rgba(249,115,22,0.35)]"
        />
      </div>
    );
  }

  if (bossId === 'BB_55') {
    return (
      <div className="mb-3 flex h-24 items-center justify-center overflow-hidden rounded-lg border border-purple-500/30 bg-[#070B16]/90 p-1.5 sm:h-28">
        <img
          src="/assets/sprites/bb55_main.png"
          alt="BB-55 The Cloning Boss"
          className="h-full w-auto max-w-full object-contain drop-shadow-[0_0_12px_rgba(168,85,247,0.42)]"
        />
      </div>
    );
  }

  return (
    <div className="mb-3 flex h-24 items-center justify-center rounded-lg border border-green-500/25 bg-[#020307] sm:h-28">
      <svg viewBox="0 0 140 110" className="h-20 w-28 sm:h-24 sm:w-32" aria-hidden="true">
        <defs>
          <filter id="db-green-eye" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d="M16 14 C38 30, 26 76, 56 80 C84 84, 70 46, 70 50"
          fill="none"
          stroke="#05060A"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M16 14 C38 30, 26 76, 56 80 C84 84, 70 46, 70 50"
          fill="none"
          stroke="rgba(34,197,94,0.14)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <ellipse cx="70" cy="52" rx="18" ry="15" fill="#020305" stroke="rgba(34,197,94,0.22)" strokeWidth="1" />
        <ellipse cx="62" cy="51" rx="4.2" ry="2.2" fill="#4ADE80" filter="url(#db-green-eye)" />
        <ellipse cx="78" cy="51" rx="4.2" ry="2.2" fill="#4ADE80" filter="url(#db-green-eye)" />
        <circle cx="62" cy="51" r="1.4" fill="#ECFDF5" />
        <circle cx="78" cy="51" r="1.4" fill="#ECFDF5" />
      </svg>
    </div>
  );
}

export const ThreatLevelPage: React.FC<ThreatLevelPageProps> = ({ onBack }) => {
  const [selectedBossId, setSelectedBossId] = React.useState<BossBriefingKey>('OCTA_842');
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
          const slotTextClass =
            boss.accent === 'purple'
              ? 'text-purple-300'
              : boss.accent === 'green'
                ? 'text-green-400'
                : 'text-slate-300';

          return (
            <article
              key={boss.id}
              className={`scifi-panel flex flex-col justify-between rounded-xl p-5 backdrop-blur-md ${
                isFinal ? '!border-green-500/40' : ''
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
