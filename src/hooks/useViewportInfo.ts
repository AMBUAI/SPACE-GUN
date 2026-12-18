import { useEffect, useState } from 'react';

export type ScreenOrientationKind = 'portrait' | 'landscape';
export type HardwareTier = 'low' | 'medium' | 'high';

export interface ViewportInfo {
  width: number;
  height: number;
  dpr: number;
  aspectRatio: number;
  orientation: ScreenOrientationKind;
  isTouchCapable: boolean;
  isPhoneLayout: boolean;
  isNarrowPortrait: boolean;
  isShortLandscape: boolean;
  hardwareTier: HardwareTier;
}

function detectTouchCapability(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const noHover =
    typeof window.matchMedia === 'function' && window.matchMedia('(hover: none)').matches;
  return coarse || noHover || navigator.maxTouchPoints > 0;
}

function detectHardwareTier(): HardwareTier {
  if (typeof navigator === 'undefined') return 'high';
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  if (cores <= 2 || memory <= 2) return 'low';
  if (cores <= 4 || memory <= 4) return 'medium';
  return 'high';
}

export function computeViewportInfo(): ViewportInfo {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      dpr: 1,
      aspectRatio: 16 / 9,
      orientation: 'landscape',
      isTouchCapable: false,
      isPhoneLayout: false,
      isNarrowPortrait: false,
      isShortLandscape: false,
      hardwareTier: 'high',
    };
  }

  const vv = window.visualViewport;
  const width = Math.max(280, Math.round(vv?.width ?? window.innerWidth));
  const height = Math.max(240, Math.round(vv?.height ?? window.innerHeight));
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const aspectRatio = width / Math.max(1, height);
  const orientation: ScreenOrientationKind = width >= height ? 'landscape' : 'portrait';
  const isTouchCapable = detectTouchCapability();
  const minDim = Math.min(width, height);
  const isPhoneLayout = isTouchCapable || width < 768 || minDim <= 540;
  const isNarrowPortrait = orientation === 'portrait' && width < 640;
  const isShortLandscape = orientation === 'landscape' && height < 520;

  return {
    width,
    height,
    dpr,
    aspectRatio,
    orientation,
    isTouchCapable,
    isPhoneLayout,
    isNarrowPortrait,
    isShortLandscape,
    hardwareTier: detectHardwareTier(),
  };
}

/**
 * Automatically tracks live viewport size, pixel density, orientation, touch capability,
 * and hardware profile across window resizes and device rotations.
 */
export function useViewportInfo(): ViewportInfo {
  const [info, setInfo] = useState<ViewportInfo>(() => computeViewportInfo());

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setInfo(computeViewportInfo());
      });
    };

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update);
    document.addEventListener('fullscreenchange', update);
    document.addEventListener('webkitfullscreenchange', update as EventListener);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
      document.removeEventListener('fullscreenchange', update);
      document.removeEventListener('webkitfullscreenchange', update as EventListener);
    };
  }, []);

  return info;
}
