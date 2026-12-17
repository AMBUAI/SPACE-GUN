import React from 'react';
import { SUIT_TRIM_PALETTE } from '../config/gameConfig';
import { SuitTrimId } from '../types/game';

export type WristCommState = 'standby' | 'incoming' | 'transmitting' | 'closed';

interface WristCommunicatorProps {
  suitTrim: SuitTrimId;
  commState?: WristCommState;
  channelLabel?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Original SPACE GUN left-wrist tactical communication unit inspired by classic
 * deep-space astronaut wrist communicators: armored cuff housing, curved OLED screen,
 * signal indicator LEDs, and micro speaker grille integrated into the EVA suit sleeve.
 */
export const WristCommunicator: React.FC<WristCommunicatorProps> = ({
  suitTrim,
  commState = 'standby',
  channelLabel = 'CMD-CH 01',
  compact = false,
  className = '',
}) => {
  const trim = SUIT_TRIM_PALETTE[suitTrim];
  const isIncoming = commState === 'incoming';
  const isTransmitting = commState === 'transmitting';
  const isClosed = commState === 'closed';

  const screenGlow = isIncoming
    ? '#F59E0B'
    : isTransmitting
      ? '#38BDF8'
      : isClosed
        ? '#475569'
        : '#34D399';

  const statusText = isIncoming
    ? 'INCOMING TRANSMISSION'
    : isTransmitting
      ? 'COMMANDER LIVE'
      : isClosed
        ? 'LINK CLOSED'
        : 'COMMS STANDBY';

  return (
    <div
      data-testid="wrist-communicator"
      data-comm-state={commState}
      className={`relative select-none ${className}`}
    >
      {/* EVA Left Forearm Cuff Housing */}
      <div
        className={`relative overflow-hidden rounded-xl border bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 shadow-xl ${
          compact ? 'px-2.5 py-1.5' : 'p-3'
        }`}
        style={{
          borderColor: isIncoming || isTransmitting ? screenGlow : trim.primary,
          boxShadow:
            isIncoming || isTransmitting
              ? `0 0 24px ${isIncoming ? 'rgba(245, 158, 11, 0.32)' : 'rgba(56, 189, 248, 0.34)'}`
              : `0 0 14px ${trim.glow}`,
        }}
      >
        {/* Suit trim bezel rails */}
        <div
          className="pointer-events-none absolute inset-y-1.5 left-0 w-1 rounded-r"
          style={{ backgroundColor: trim.primary }}
        />
        <div
          className="pointer-events-none absolute inset-y-1.5 right-0 w-1 rounded-l"
          style={{ backgroundColor: trim.primary }}
        />

        {/* Top Cuff Header: Left Wrist Tag + Dual Comm Indicator LEDs */}
        <div className="flex items-center justify-between gap-2 pl-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                isIncoming
                  ? 'animate-ping bg-amber-400'
                  : isTransmitting
                    ? 'animate-pulse bg-sky-400'
                    : isClosed
                      ? 'bg-slate-600'
                      : 'bg-emerald-400'
              }`}
            />
            <span className="font-mono-tabular truncate text-[9px] font-bold tracking-[0.12em] text-slate-300 uppercase">
              L-WRIST // {channelLabel}
            </span>
          </div>

          {/* Micro Speaker Grille */}
          <div className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
            {[0, 1, 2, 3].map((slot) => (
              <span
                key={slot}
                className="h-2 w-0.5 rounded-full bg-slate-600/90"
              />
            ))}
          </div>
        </div>

        {/* Embedded Curved Micro-Display */}
        <div
          className={`rounded-lg border bg-[#030914] px-2 ${
            compact ? 'mt-1 py-1' : 'mt-1.5 py-1.5'
          }`}
          style={{
            borderColor: `${screenGlow}66`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="font-mono-tabular truncate text-[9px] font-bold tracking-wider uppercase sm:text-[10px]"
              style={{ color: screenGlow }}
            >
              {statusText}
            </span>
            <span className="font-mono-tabular shrink-0 text-[8px] text-slate-500 sm:text-[9px]">
              ISRO-LINK
            </span>
          </div>

          {/* Animated Audio / Signal Waveform */}
          <div
            className={`mt-1 flex items-end gap-1 ${compact ? 'h-2.5' : 'h-3.5'}`}
            aria-hidden="true"
          >
            {[0.38, 0.72, 0.5, 0.95, 0.65, 0.85, 0.42, 0.9, 0.58, 0.78, 0.46, 0.68].map(
              (heightRatio, idx) => {
                const active = isIncoming || isTransmitting;
                return (
                  <span
                    key={idx}
                    className={`flex-1 rounded-sm transition-all duration-300 ${
                      active ? 'animate-pulse' : ''
                    }`}
                    style={{
                      height: active ? `${Math.round(heightRatio * 100)}%` : '22%',
                      backgroundColor: screenGlow,
                      opacity: active ? 0.88 : 0.35,
                      animationDelay: `${idx * 75}ms`,
                    }}
                  />
                );
              }
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
