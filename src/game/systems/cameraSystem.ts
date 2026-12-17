import { GAME_CONFIG } from '../../config/gameConfig';
import { ArenaBounds, CameraState, PlayerState } from '../../types/game';

export interface CameraViewportInsets {
  topPx: number;
  bottomPx: number;
  sidePx: number;
  isPhoneLayout: boolean;
}

/**
 * Updates camera mode:
 * - EXPLORATION: centers on the player as surrounding space moves (adapting zoom proportionally on compact phones).
 * - BOSS_ARENA: fixed-screen camera locked to the arena bounds, scaled to fit cleanly inside safe HUD/control margins.
 */
export function updateCamera(
  camera: CameraState,
  player: PlayerState,
  arena: ArenaBounds | null,
  viewportWidthPx: number,
  viewportHeightPx: number,
  dt: number,
  insets?: CameraViewportInsets
): void {
  if (camera.shakeTimer > 0) {
    camera.shakeTimer = Math.max(0, camera.shakeTimer - dt);
  }

  const topPx = insets?.topPx ?? 0;
  const bottomPx = insets?.bottomPx ?? 0;
  const sidePx = insets?.sidePx ?? 0;

  if (arena) {
    camera.mode = 'BOSS_ARENA';
    const availW = Math.max(220, viewportWidthPx - sidePx * 2);
    const availH = Math.max(180, viewportHeightPx - topPx - bottomPx);
    const scaleX = availW / arena.width;
    const scaleY = availH / arena.height;
    camera.pixelsPerMeter = Math.min(scaleX, scaleY);
    camera.x = arena.centerX;
    camera.y = arena.centerY + ((bottomPx - topPx) * 0.5) / camera.pixelsPerMeter;
  } else {
    camera.mode = 'EXPLORATION';
    const minDim = Math.min(viewportWidthPx, viewportHeightPx);
    if (insets?.isPhoneLayout) {
      const adapted = GAME_CONFIG.EXPLORATION_PIXELS_PER_METER * (minDim / 540);
      camera.pixelsPerMeter = Math.max(1.25, Math.min(GAME_CONFIG.EXPLORATION_PIXELS_PER_METER, adapted));
    } else {
      camera.pixelsPerMeter = GAME_CONFIG.EXPLORATION_PIXELS_PER_METER;
    }
    camera.x = player.x;
    camera.y = player.y + ((bottomPx - topPx) * 0.35) / camera.pixelsPerMeter;
  }
}

export function screenToWorld(
  screenX: number,
  screenY: number,
  viewportWidth: number,
  viewportHeight: number,
  camera: CameraState
): { x: number; y: number } {
  const dxPx = screenX - viewportWidth / 2;
  const dyPx = screenY - viewportHeight / 2;
  return {
    x: camera.x + dxPx / camera.pixelsPerMeter,
    y: camera.y + dyPx / camera.pixelsPerMeter,
  };
}
