import React from 'react';
import { ArrowLeft, Music, Rocket } from 'lucide-react';
import { soundEngine } from '../../services/soundEffects';

export const CreditsContent: React.FC = () => {
  return (
    <div className="space-y-6" data-testid="credits-content">
      <div className="rounded-xl border border-sky-500/25 bg-slate-900/70 p-4 sm:p-6">
        <div className="flex items-center gap-2.5 text-sky-400">
          <Music className="h-4 w-4 shrink-0" />
          <h2 className="font-display text-sm font-semibold tracking-wider uppercase sm:text-base">
            Ending Soundtrack · &ldquo;The Last Mission&rdquo;
          </h2>
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <dt className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
              Original Song
            </dt>
            <dd className="mt-1 font-semibold text-slate-50">
              &ldquo;Тёмная ночь&rdquo; (Tyomnaya noch / Dark Is the Night, 1943)
            </dd>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <dt className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
              Original Singer
            </dt>
            <dd className="mt-1 font-semibold text-amber-300">Mark Bernes (Марк Бернес)</dd>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <dt className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
              Composer &amp; Lyricist
            </dt>
            <dd className="mt-1 font-medium text-slate-200">
              Music: Nikita Bogoslovsky · Lyrics: Vladimir Agatov
            </dd>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <dt className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
              Original Film
            </dt>
            <dd className="mt-1 font-medium text-slate-200">Two Soldiers (Два бойца, 1943)</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6">
        <div className="flex items-center gap-2.5 text-amber-400">
          <Rocket className="h-4 w-4 shrink-0" />
          <h2 className="font-display text-sm font-semibold tracking-wider uppercase sm:text-base">
            Mission Program
          </h2>
        </div>

        <div className="mt-3 space-y-1.5 text-sm text-slate-300">
          <p className="font-semibold text-slate-100">
            SPACE GUN · ISRO Deep-Space Program
          </p>
          <p className="text-xs leading-relaxed text-slate-400">
            Indian Space Research Organisation deep-space reconnaissance initiative · Complete
            3-boss expedition and &ldquo;The Last Mission&rdquo; cinematic finale.
          </p>
        </div>
      </div>
    </div>
  );
};

interface CreditsPageProps {
  onBack: () => void;
}

export const CreditsPage: React.FC<CreditsPageProps> = ({ onBack }) => {
  return (
    <div className="relative z-10 mx-auto flex h-full w-full max-w-4xl flex-col px-4 py-4 sm:px-8 sm:py-8">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-sky-500/20 pb-4">
        <div>
          <p className="text-[11px] font-medium tracking-wider text-sky-400 uppercase sm:text-xs">
            ISRO Deep-Space Archive
          </p>
          <h1 className="font-display mt-0.5 text-xl font-bold text-slate-50 sm:text-3xl">
            Credits
          </h1>
        </div>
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

      <div className="scifi-panel mt-4 flex-1 overflow-y-auto rounded-xl p-4 backdrop-blur-md sm:mt-6 sm:p-8">
        <CreditsContent />
      </div>
    </div>
  );
};
