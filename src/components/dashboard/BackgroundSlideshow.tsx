import React, { useEffect, useMemo, useState } from 'react';
import {
  BACKGROUND_SLIDESHOW_PHOTOS,
  BackgroundSlidePhoto,
} from '../../config/backgroundSlideshowData';

interface BackgroundSlideshowProps {
  dimmed?: boolean;
  activeIndex?: number;
  onImageFail?: (failedIndex: number) => void;
}

interface SlideLayer {
  index: number;
  nonce: number;
  kenBurnsVariant: 0 | 1 | 2;
}

const STAR_SPECKS = Array.from({ length: 28 }, (_, i) => {
  const sA = Math.sin(i * 127.1 + 19.3) * 43758.5453;
  const sB = Math.cos(i * 269.5 + 41.7) * 19642.317;
  return {
    left: `${(sA - Math.floor(sA)) * 100}%`,
    top: `${(sB - Math.floor(sB)) * 100}%`,
    size: i % 5 === 0 ? 2.5 : i % 3 === 0 ? 2 : 1.5,
    delay: `${(i * 0.42).toFixed(2)}s`,
    duration: `${(3.2 + (i % 4) * 1.1).toFixed(1)}s`,
  };
});

/**
 * Silky-smooth deep-space photo slideshow featuring pre-decoded dual-layer
 * 2.2s cross-fades and subtle alternating Ken Burns camera drift.
 */
export const BackgroundSlideshow: React.FC<BackgroundSlideshowProps> = ({
  dimmed = false,
  activeIndex,
  onImageFail,
}) => {
  const photos = BACKGROUND_SLIDESHOW_PHOTOS;
  const [autoIndex, setAutoIndex] = useState<number>(0);

  useEffect(() => {
    if (activeIndex !== undefined || photos.length <= 1) return;
    const timer = window.setInterval(() => {
      setAutoIndex((prev) => (prev + 1) % photos.length);
    }, 8200);
    return () => window.clearInterval(timer);
  }, [activeIndex, photos.length]);

  const effectiveIndex = activeIndex !== undefined ? activeIndex : autoIndex;
  const safeIndex =
    photos.length > 0 ? ((effectiveIndex % photos.length) + photos.length) % photos.length : 0;

  const [currentLayer, setCurrentLayer] = useState<SlideLayer>({
    index: safeIndex,
    nonce: 1,
    kenBurnsVariant: 0,
  });
  const [outgoingLayer, setOutgoingLayer] = useState<SlideLayer | null>(null);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  // Pre-decode incoming image before swapping so transitions never pop or flash blank
  useEffect(() => {
    if (safeIndex === currentLayer.index) return;
    const target = photos[safeIndex];
    if (!target || failedSrcs[target.src]) return;

    let cancelled = false;
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = target.src;

    const commitSwap = () => {
      if (cancelled) return;
      setOutgoingLayer(currentLayer);
      setCurrentLayer((prev) => ({
        index: safeIndex,
        nonce: prev.nonce + 1,
        kenBurnsVariant: (((prev.kenBurnsVariant + 1) % 3) as 0 | 1 | 2),
      }));
    };

    if (typeof img.decode === 'function') {
      img.decode().then(commitSwap).catch(() => {
        if (!cancelled) {
          if (img.complete && img.naturalWidth > 0) {
            commitSwap();
          } else {
            setFailedSrcs((prev) => ({ ...prev, [target.src]: true }));
            if (activeIndex === undefined) {
              setAutoIndex((prev) => (prev + 1) % photos.length);
            }
            onImageFail?.(safeIndex);
          }
        }
      });
    } else {
      img.onload = commitSwap;
      img.onerror = () => {
        if (!cancelled) {
          setFailedSrcs((prev) => ({ ...prev, [target.src]: true }));
          if (activeIndex === undefined) {
            setAutoIndex((prev) => (prev + 1) % photos.length);
          }
          onImageFail?.(safeIndex);
        }
      };
    }

    return () => {
      cancelled = true;
    };
  }, [safeIndex, currentLayer, photos, failedSrcs, onImageFail, activeIndex]);

  // Clear outgoing layer strictly after the 2.4s cross-fade completes
  useEffect(() => {
    if (!outgoingLayer) return;
    const timer = window.setTimeout(() => {
      setOutgoingLayer(null);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [outgoingLayer]);

  const currentPhoto: BackgroundSlidePhoto | undefined = photos[currentLayer.index];
  const outgoingPhoto: BackgroundSlidePhoto | undefined = outgoingLayer
    ? photos[outgoingLayer.index]
    : undefined;

  const isFirstMount = currentLayer.nonce === 1 && outgoingLayer === null;
  const currentHasFallback = !currentPhoto || Boolean(failedSrcs[currentPhoto.src]);

  const overlayClass = useMemo(
    () =>
      dimmed
        ? 'bg-[#03060f]/82 backdrop-blur-[3px]'
        : 'bg-[#02050d]/24',
    [dimmed]
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#03060f] select-none">
      {/* Persistent cosmic base gradient so zero black gap ever shows */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_68%_42%,#0e2242_0%,#060d1f_48%,#02040a_100%)]" />

      {/* Outgoing photo gently dissolving while finishing its drift */}
      {outgoingLayer && outgoingPhoto && !failedSrcs[outgoingPhoto.src] && (
        <div
          key={`out-${outgoingLayer.nonce}-${outgoingPhoto.id}`}
          className="sg-animate-fade-out absolute inset-0 will-change-[opacity]"
        >
          <img
            src={outgoingPhoto.src}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`sg-kenburns-${outgoingLayer.kenBurnsVariant} h-full w-full object-cover will-change-transform`}
          />
        </div>
      )}

      {/* Incoming photo smoothly cross-fading in with Ken Burns drift */}
      {!currentHasFallback && currentPhoto && (
        <div
          key={`in-${currentLayer.nonce}-${currentPhoto.id}`}
          className={`absolute inset-0 will-change-[opacity] ${
            isFirstMount ? 'opacity-100' : 'sg-animate-fade-in'
          }`}
        >
          <img
            src={currentPhoto.src}
            alt={currentPhoto.alt}
            referrerPolicy="no-referrer"
            onError={() => {
              setFailedSrcs((prev) => ({ ...prev, [currentPhoto.src]: true }));
              onImageFail?.(currentLayer.index);
            }}
            className={`sg-kenburns-${currentLayer.kenBurnsVariant} h-full w-full object-cover will-change-transform`}
          />
        </div>
      )}

      {/* Delicate ambient starfield depth layer */}
      <div className="absolute inset-0 overflow-hidden opacity-60" aria-hidden="true">
        {STAR_SPECKS.map((star, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-sky-100"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animation: `sg-star-twinkle ${star.duration} ease-in-out ${star.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* Balanced cinematic vignette so centered title & options pop over any space backdrop */}
      <div className={`absolute inset-0 transition-all duration-700 ${overlayClass}`} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_46%,rgba(3,7,18,0.52)_0%,rgba(2,5,14,0.22)_54%,rgba(1,3,10,0.78)_100%)]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#02040a]/72 via-transparent to-[#02040a]/52" />
    </div>
  );
};
