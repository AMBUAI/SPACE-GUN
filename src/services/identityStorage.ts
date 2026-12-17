import { DEFAULT_APPEARANCE } from '../config/gameConfig';
import { GameSettings, PlayerIdentity } from '../types/game';

const IDENTITY_STORAGE_KEY = 'space_gun_player_identity_v1';
const SETTINGS_STORAGE_KEY = 'space_gun_settings_v1';

export const DEFAULT_KEY_BINDINGS = {
  fire: 'Space',
  pause: 'KeyP',
  switchBoss: 'KeyS',
};

export const DEFAULT_TOUCH_CONTROLS = {
  mode: 'auto' as const,
  size: 'standard' as const,
  layout: 'left-aim' as const,
};

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  soundVolume: 0.75,
  masterVolume: 0.75,
  musicVolume: 0.45,
  sfxVolume: 0.85,
  fullscreen: false,
  resolutionScale: 1,
  aspectMode: 'fill',
  graphicsQuality: 'high',
  effectsQuality: 'high',
  particleEffects: true,
  showSpaceGrid: true,
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
  touchControls: { ...DEFAULT_TOUCH_CONTROLS },
  screenShake: true,
  showControlHints: true,
};

export function loadPlayerIdentity(): PlayerIdentity | null {
  try {
    const raw = localStorage.getItem(IDENTITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerIdentity;
    if (!parsed || typeof parsed.name !== 'string' || !parsed.appearance) {
      return null;
    }
    return {
      id: parsed.id || `pilot_${Date.now()}`,
      name: parsed.name.trim(),
      appearance: {
        ...DEFAULT_APPEARANCE,
        ...parsed.appearance,
      },
      createdAt: parsed.createdAt || Date.now(),
      updatedAt: parsed.updatedAt || Date.now(),
    };
  } catch {
    return null;
  }
}

export function savePlayerIdentity(identity: PlayerIdentity): void {
  try {
    localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

export function createPlayerIdentity(
  name: string,
  appearance: PlayerIdentity['appearance'],
  existing?: PlayerIdentity | null
): PlayerIdentity {
  const now = Date.now();
  return {
    id: existing?.id ?? `pilot_${now}`,
    name: name.trim(),
    appearance: { ...appearance },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export function loadGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SETTINGS,
        keyBindings: { ...DEFAULT_KEY_BINDINGS },
        touchControls: { ...DEFAULT_TOUCH_CONTROLS },
      };
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const master =
      typeof parsed.masterVolume === 'number'
        ? parsed.masterVolume
        : typeof parsed.soundVolume === 'number'
          ? parsed.soundVolume
          : DEFAULT_SETTINGS.masterVolume;

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      masterVolume: master,
      soundVolume: master,
      keyBindings: {
        ...DEFAULT_KEY_BINDINGS,
        ...(parsed.keyBindings ?? {}),
      },
      touchControls: {
        ...DEFAULT_TOUCH_CONTROLS,
        ...(parsed.touchControls ?? {}),
      },
    };
  } catch {
    return {
      ...DEFAULT_SETTINGS,
      keyBindings: { ...DEFAULT_KEY_BINDINGS },
      touchControls: { ...DEFAULT_TOUCH_CONTROLS },
    };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues
  }
}

const TRAINING_DONE_STORAGE_KEY = 'space_gun_isro_training_done_v1';

export function loadTrainingCompleted(): boolean {
  try {
    return localStorage.getItem(TRAINING_DONE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveTrainingCompleted(done: boolean): void {
  try {
    localStorage.setItem(TRAINING_DONE_STORAGE_KEY, done ? 'true' : 'false');
  } catch {
    // Ignore storage quota issues
  }
}
