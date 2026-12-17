import React, { useState } from 'react';
import { Shuffle } from 'lucide-react';
import {
  DEFAULT_APPEARANCE,
  EYE_COLOR_PALETTE,
  HAIR_COLOR_PALETTE,
  SKIN_TONE_PALETTE,
  SUIT_TRIM_PALETTE,
} from '../config/gameConfig';
import { createPlayerIdentity } from '../services/identityStorage';
import {
  AppearanceConfig,
  EyeColorId,
  FacialHairId,
  HairColorId,
  HairStyleId,
  PlayerIdentity,
  SkinToneId,
  SuitTrimId,
} from '../types/game';
import { AstronautPortrait } from './AstronautPortrait';
import { SpaceGunLogo } from './SpaceGunLogo';
import { BackgroundSlideshow } from './dashboard/BackgroundSlideshow';

interface CharacterCreatorProps {
  existingIdentity: PlayerIdentity | null;
  onComplete: (identity: PlayerIdentity, playIntro: boolean) => void;
  onBack?: () => void;
}

const HAIR_STYLE_LABELS: { id: HairStyleId; label: string }[] = [
  { id: 'shortCrop', label: 'Short Crop' },
  { id: 'sidePart', label: 'Side Part' },
  { id: 'wavy', label: 'Wavy' },
  { id: 'curly', label: 'Curly' },
  { id: 'longStraight', label: 'Long' },
  { id: 'highBun', label: 'High Bun' },
  { id: 'buzz', label: 'Buzz Cut' },
  { id: 'bald', label: 'Bald' },
];

const FACIAL_HAIR_LABELS: { id: FacialHairId; label: string }[] = [
  { id: 'none', label: 'Clean' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'trimmedBeard', label: 'Beard' },
  { id: 'mustache', label: 'Mustache' },
];

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  existingIdentity,
  onComplete,
  onBack,
}) => {
  const [name, setName] = useState(existingIdentity?.name ?? '');
  const [appearance, setAppearance] = useState<AppearanceConfig>(
    existingIdentity?.appearance ?? DEFAULT_APPEARANCE
  );
  const [helmetPreview, setHelmetPreview] = useState(true);
  const [nameError, setNameError] = useState('');

  const updateAppearance = <K extends keyof AppearanceConfig>(
    key: K,
    value: AppearanceConfig[K]
  ) => {
    setAppearance((prev) => ({ ...prev, [key]: value }));
  };

  const handleRandomize = () => {
    setAppearance({
      skinTone: pickRandom(Object.keys(SKIN_TONE_PALETTE) as SkinToneId[]),
      hairStyle: pickRandom(HAIR_STYLE_LABELS.map((h) => h.id)),
      hairColor: pickRandom(Object.keys(HAIR_COLOR_PALETTE) as HairColorId[]),
      eyeColor: pickRandom(Object.keys(EYE_COLOR_PALETTE) as EyeColorId[]),
      facialHair: pickRandom(FACIAL_HAIR_LABELS.map((f) => f.id)),
      suitTrim: pickRandom(Object.keys(SUIT_TRIM_PALETTE) as SuitTrimId[]),
      freckles: Math.random() < 0.25,
    });
  };

  const submitWithOption = (playIntro: boolean) => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Enter your pilot callsign or name to begin.');
      return;
    }
    const saved = createPlayerIdentity(trimmed, appearance, existingIdentity);
    onComplete(saved, playIntro);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitWithOption(true);
  };

  return (
    <div className="safe-area-shell relative flex h-full w-full items-start justify-center overflow-y-auto bg-[#060913] p-3 sm:items-center sm:p-6 lg:p-8">
      <BackgroundSlideshow dimmed={true} />

      <div className="scifi-panel relative z-10 my-auto w-full max-w-5xl rounded-2xl p-4 backdrop-blur-md sm:p-7">
        <div className="mb-5 flex flex-col justify-between gap-3 border-b border-sky-500/20 pb-4 sm:mb-6 sm:flex-row sm:items-end sm:gap-4 sm:pb-5">
          <div>
            <SpaceGunLogo size="md" className="sm:scale-110 origin-left" />
            <p className="mt-1 text-xs text-slate-400 sm:mt-1.5 sm:text-sm">
              Pilot Registration &amp; Appearance Configuration
            </p>
          </div>
          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <div className="font-mono-tabular hidden items-center gap-3 text-xs text-sky-300/80 md:flex">
              <span>Recoil Propulsion</span>
              <span aria-hidden="true">·</span>
              <span>3,500 m</span>
              <span aria-hidden="true">·</span>
              <span>5,500 m</span>
              <span aria-hidden="true">·</span>
              <span>8,000 m</span>
            </div>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="min-h-[42px] cursor-pointer rounded-lg border border-slate-700 bg-slate-900/85 px-4 py-2 text-xs font-medium whitespace-nowrap text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white"
              >
                Back to Menu
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left column: Identity Preview & Mission Launch */}
          <div className="flex flex-col items-center justify-between gap-6 rounded-xl border border-slate-800/90 bg-[#0F172A]/85 p-6 lg:col-span-5">
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Identity Preview</span>
              <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setHelmetPreview(true)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    helmetPreview
                      ? 'bg-slate-700 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Spacesuit
                </button>
                <button
                  type="button"
                  onClick={() => setHelmetPreview(false)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    !helmetPreview
                      ? 'bg-slate-700 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Portrait
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3">
              <AstronautPortrait
                appearance={appearance}
                size={165}
                withHelmet={helmetPreview}
                className="drop-shadow-xl"
              />
              <div className="text-center">
                <div className="font-display text-lg font-semibold text-slate-100 sm:text-xl">
                  {name.trim() || 'Unnamed Pilot'}
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Identity persists across all runs and encounters.
                </p>
              </div>
            </div>

            <div className="w-full space-y-2 border-t border-slate-800 pt-4 text-xs text-slate-300">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Controls</span>
                <span className="text-right font-medium text-slate-200">
                  Aim &amp; Shoot (Mouse / Touch)
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Movement</span>
                <span className="text-right font-medium text-amber-400">
                  Shoot opposite to travel
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Starting Loadout</span>
                <span className="font-mono-tabular text-right text-slate-200">
                  100 HP · 100 O₂ · 100 Ammo
                </span>
              </div>
            </div>

            <div className="flex w-full flex-col gap-2">
              <button
                type="submit"
                className="min-h-[46px] w-full cursor-pointer rounded-lg bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                {existingIdentity ? 'Start Mission' : 'Confirm Identity & Start Mission'}
              </button>
              <button
                type="button"
                onClick={() => submitWithOption(false)}
                className="min-h-[42px] w-full cursor-pointer rounded-lg border border-slate-700/80 bg-slate-900/70 px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-slate-100"
              >
                Skip Intro &amp; Deploy Directly
              </button>
            </div>
          </div>

          {/* Right column: Realistic Human Customization */}
          <div className="flex flex-col gap-5 lg:col-span-7">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex-1">
                <label
                  htmlFor="pilot-name"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Pilot Name
                </label>
                <input
                  id="pilot-name"
                  type="text"
                  maxLength={24}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="Enter your name"
                  className="min-h-[44px] w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                />
                {nameError && <p className="mt-1 text-xs text-red-400">{nameError}</p>}
              </div>

              <button
                type="button"
                onClick={handleRandomize}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Randomize
              </button>
            </div>

            {/* Skin Tone */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Skin Tone</span>
                <span className="text-slate-400">
                  {SKIN_TONE_PALETTE[appearance.skinTone].label}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {(Object.keys(SKIN_TONE_PALETTE) as SkinToneId[]).map((toneId) => {
                  const tone = SKIN_TONE_PALETTE[toneId];
                  const active = appearance.skinTone === toneId;
                  return (
                    <button
                      key={toneId}
                      type="button"
                      onClick={() => updateAppearance('skinTone', toneId)}
                      title={tone.label}
                      aria-label={`Skin tone: ${tone.label}`}
                      className={`h-10 w-10 cursor-pointer rounded-full border-2 transition-transform ${
                        active
                          ? 'scale-110 border-amber-400 ring-2 ring-amber-400/40'
                          : 'border-slate-700 hover:scale-105'
                      }`}
                      style={{ backgroundColor: tone.base }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Hair Style */}
            <div>
              <span className="mb-2 block text-xs font-medium text-slate-300">Hair Style</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {HAIR_STYLE_LABELS.map((style) => {
                  const active = appearance.hairStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => updateAppearance('hairStyle', style.id)}
                      className={`min-h-[40px] cursor-pointer truncate rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                      }`}
                    >
                      {style.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hair & Eye Colors */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">Hair Color</span>
                  <span className="text-slate-400">
                    {HAIR_COLOR_PALETTE[appearance.hairColor].label}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(HAIR_COLOR_PALETTE) as HairColorId[]).map((colorId) => {
                    const c = HAIR_COLOR_PALETTE[colorId];
                    const active = appearance.hairColor === colorId;
                    return (
                      <button
                        key={colorId}
                        type="button"
                        onClick={() => updateAppearance('hairColor', colorId)}
                        title={c.label}
                        aria-label={`Hair color: ${c.label}`}
                        className={`h-8 w-8 cursor-pointer rounded-full border-2 transition-transform ${
                          active
                            ? 'scale-110 border-amber-400 ring-2 ring-amber-400/35'
                            : 'border-slate-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.primary }}
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">Eye Color</span>
                  <span className="text-slate-400">
                    {EYE_COLOR_PALETTE[appearance.eyeColor].label}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(EYE_COLOR_PALETTE) as EyeColorId[]).map((eyeId) => {
                    const e = EYE_COLOR_PALETTE[eyeId];
                    const active = appearance.eyeColor === eyeId;
                    return (
                      <button
                        key={eyeId}
                        type="button"
                        onClick={() => updateAppearance('eyeColor', eyeId)}
                        title={e.label}
                        aria-label={`Eye color: ${e.label}`}
                        className={`h-8 w-8 cursor-pointer rounded-full border-2 transition-transform ${
                          active
                            ? 'scale-110 border-amber-400 ring-2 ring-amber-400/35'
                            : 'border-slate-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: e.iris }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Facial Hair & Freckles */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-8">
                <span className="mb-2 block text-xs font-medium text-slate-300">Facial Hair</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {FACIAL_HAIR_LABELS.map((fh) => {
                    const active = appearance.facialHair === fh.id;
                    return (
                      <button
                        key={fh.id}
                        type="button"
                        onClick={() => updateAppearance('facialHair', fh.id)}
                        className={`min-h-[40px] cursor-pointer truncate rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                          active
                            ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                            : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {fh.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-4">
                <button
                  type="button"
                  onClick={() => updateAppearance('freckles', !appearance.freckles)}
                  className={`min-h-[40px] w-full cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    appearance.freckles
                      ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                      : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  Freckles: {appearance.freckles ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            {/* Spacesuit Trim Accent */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Spacesuit Trim</span>
                <span className="text-slate-400">
                  {SUIT_TRIM_PALETTE[appearance.suitTrim].label}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {(Object.keys(SUIT_TRIM_PALETTE) as SuitTrimId[]).map((trimId) => {
                  const trim = SUIT_TRIM_PALETTE[trimId];
                  const active = appearance.suitTrim === trimId;
                  return (
                    <button
                      key={trimId}
                      type="button"
                      onClick={() => updateAppearance('suitTrim', trimId)}
                      className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-slate-300 bg-slate-800 text-slate-100'
                          : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: trim.primary }}
                      />
                      <span className="truncate">{trim.label.split(' ')[1]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
