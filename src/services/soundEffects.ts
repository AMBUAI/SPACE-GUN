import { GameSettings } from '../types/game';

/**
 * Space does not propagate sound — all UI taps, weapon fire, hits, pickups,
 * ambience, and non-ending cues are intentionally silent.
 * Only the ending sequence ("The Last Mission") plays its dedicated soundtrack.
 */
class SoundEngine {
  public configure(_settings: GameSettings): void {}

  public setAmbienceMuted(_muted: boolean): void {}

  public ensureAmbience(): void {}

  public playMenuHover(): void {}

  public playMenuSelect(): void {}

  public playMenuBack(): void {}

  public playShoot(): void {}

  public playEmptyClick(): void {}

  public playPickup(_kind: 'AMMO' | 'HEALTH' | 'OXYGEN'): void {}

  public playEnemyHit(): void {}

  public playBubblePop(): void {}

  public playPlayerHurt(): void {}

  public playDeathSignalLost(): void {}

  public playBossTrigger(): void {}

  public playVictory(): void {}

  public playCinematicCue(_tone: 'calm' | 'ominous' | 'triumph' = 'calm'): void {}

  public playDispatchChime(): void {}

  public playTrainingStageClear(): void {}

  public playRadioSquelchOpen(_urgent = false): void {}

  public playRadioSquelchClose(): void {}

  public playRadioStaticBurst(_durationSec = 0.14, _level = 0.09): void {}

  public startRadioStaticBed(): void {}

  public stopRadioStaticBed(): void {}
}

export const soundEngine = new SoundEngine();
