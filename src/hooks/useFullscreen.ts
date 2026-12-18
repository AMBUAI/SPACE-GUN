import { useCallback, useEffect, useRef, useState } from 'react';

interface FullscreenDocument extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function detectFullscreenSupport(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  const root = document.documentElement as FullscreenElement;
  const enabledFlag = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled;
  const hasRequestMethod =
    typeof root.requestFullscreen === 'function' ||
    typeof root.webkitRequestFullscreen === 'function';
  // Hide gracefully when explicitly disabled by browser/device (e.g., iPhone Safari / restricted policy)
  return Boolean(hasRequestMethod && enabledFlag !== false);
}

export interface FullscreenController {
  isSupported: boolean;
  isFullscreen: boolean;
  toggleFullscreen: () => Promise<boolean>;
  errorMessage: string | null;
}

/**
 * Safe cross-browser Fullscreen API hook supporting standard and WebKit prefixes,
 * Escape-key synchronization, and graceful degradation on unsupported browsers/devices.
 */
export function useFullscreen(onChange?: (active: boolean) => void): FullscreenController {
  const [isSupported, setIsSupported] = useState<boolean>(() => detectFullscreenSupport());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(getFullscreenElement()));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    setIsSupported(detectFullscreenSupport());
    setIsFullscreen(Boolean(getFullscreenElement()));

    const handleFullscreenChange = () => {
      const active = Boolean(getFullscreenElement());
      setIsFullscreen(active);
      setErrorMessage(null);
      onChangeRef.current?.(active);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener(
        'webkitfullscreenchange',
        handleFullscreenChange as EventListener
      );
    };
  }, []);

  const toggleFullscreen = useCallback(async (): Promise<boolean> => {
    setErrorMessage(null);
    if (!detectFullscreenSupport()) {
      setIsSupported(false);
      setErrorMessage('Fullscreen is not supported on this browser or device.');
      return false;
    }

    const doc = document as FullscreenDocument;
    const root = document.documentElement as FullscreenElement;

    try {
      if (!getFullscreenElement()) {
        if (typeof root.requestFullscreen === 'function') {
          await root.requestFullscreen();
        } else if (typeof root.webkitRequestFullscreen === 'function') {
          await root.webkitRequestFullscreen();
        } else {
          setIsSupported(false);
          return false;
        }
        return true;
      }

      if (typeof doc.exitFullscreen === 'function') {
        await doc.exitFullscreen();
      } else if (typeof doc.webkitExitFullscreen === 'function') {
        await doc.webkitExitFullscreen();
      }
      return true;
    } catch {
      setErrorMessage('Fullscreen was blocked by the browser or embed container.');
      return false;
    }
  }, []);

  return { isSupported, isFullscreen, toggleFullscreen, errorMessage };
}
