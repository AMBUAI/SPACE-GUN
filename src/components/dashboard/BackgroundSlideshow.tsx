import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BACKGROUND_SLIDESHOW_PHOTOS,
  BackgroundSlidePhoto,
} from '../../config/backgroundSlideshowData';

interface BackgroundSlideshowProps {
  dimmed?: boolean;
}

const SLIDE_INTERVAL_MS = 7500;

function shuffleIndices(count: number, avoidFirst?: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (avoidFirst !== undefined && arr.length > 1 && arr[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(Math.random() * (arr.length - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }
  return arr;
}

export const BackgroundSlideshow: React.FC<BackgroundSlideshowProps> = ({ dimmed = false }) => {
  const photos = BACKGROUND_SLIDESHOW_PHOTOS;
  const queueRef = useRef<number[]>(shuffleIndices(photos.length));
  const cursorRef = useRef<number>(0);

  const [currentIndex, setCurrentIndex] = useState<number>(() => queueRef.current[0] ?? 0);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const preloadedRef = useRef<HTMLImageElement | null>(null);

  const peekNextIndex = useCallback((): number => {
    const nextCursor = cursorRef.current + 1;
    if (nextCursor < queueRef.current.length) {
      return queueRef.current[nextCursor];
    }
    return -1;
  }, []);

  const advanceSlide = useCallback(() => {
    if (photos.length <= 1) return;
    let nextCursor = cursorRef.current + 1;
    if (nextCursor >= queueRef.current.length) {
      const lastShown = queueRef.current[queueRef.current.length - 1];
      queueRef.current = shuffleIndices(photos.length, lastShown);
      nextCursor = 0;
    }
    const nextIdx = queueRef.current[nextCursor];
    cursorRef.current = nextCursor;
    setCurrentIndex((prev) => {
      setPreviousIndex(prev);
      return nextIdx;
    });
  }, [photos.length]);

  useEffect(() => {
    const upcomingIdx = peekNextIndex();
    if (upcomingIdx >= 0 && photos[upcomingIdx]) {
      const img = new Image();
      img.src = photos[upcomingIdx].src;
      preloadedRef.current = img;
    }
    return () => {
      preloadedRef.current = null;
    };
  }, [currentIndex, peekNextIndex, photos]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      advanceSlide();
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [advanceSlide]);

  useEffect(() => {
    if (previousIndex === null) return;
    const clearTimer = window.setTimeout(() => {
      setPreviousIndex(null);
    }, 1350);
    return () => window.clearTimeout(clearTimer);
  }, [previousIndex]);

  const currentPhoto: BackgroundSlidePhoto | undefined = photos[currentIndex];
  const previousPhoto: BackgroundSlidePhoto | undefined =
    previousIndex !== null ? photos[previousIndex] : undefined;

  const handleImageError = (src: string) => {
    setFailedSrcs((prev) => ({ ...prev, [src]: true }));
    advanceSlide();
  };

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#040711] select-none">
      {previousPhoto && !failedSrcs[previousPhoto.src] && (
        <img
          key={`prev-${previousPhoto.id}`}
          src={previousPhoto.src}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full scale-105 object-cover opacity-100 transition-opacity duration-1000"
        />
      )}

      {currentPhoto && !failedSrcs[currentPhoto.src] ? (
        <img
          key={`curr-${currentPhoto.id}`}
          src={currentPhoto.src}
          alt={currentPhoto.alt}
          referrerPolicy="no-referrer"
          onError={() => handleImageError(currentPhoto.src)}
          className="absolute inset-0 h-full w-full object-cover opacity-100 transition-all duration-[1400ms] ease-out"
          style={{
            transform: dimmed ? 'scale(1.04)' : 'scale(1.01)',
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,#0f1c38_0%,#060a16_60%,#03050b_100%)]" />
      )}

      {/* Readability scrims */}
      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          dimmed ? 'bg-[#040711]/78' : 'bg-[#040711]/45'
        }`}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#03050C]/90 via-[#03050C]/55 to-[#03050C]/30" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#03050C]/85 via-transparent to-[#03050C]/65" />
    </div>
  );
};
