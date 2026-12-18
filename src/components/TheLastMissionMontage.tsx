import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import shot1aAloneImg from '../assets/images/last_mission_scene1_isro_1797187139428.jpg';
import shot1bVisorDriftImg from '../assets/images/last_mission_shot1b_clean_1797187166899.jpg';
import shot2aMessageImg from '../assets/images/last_mission_scene2_message_1797180987284.jpg';
import shot2bReliefEarthImg from '../assets/images/last_mission_shot2b_relief_earth_1797184820018.jpg';
import shot3aTruthImg from '../assets/images/last_mission_scene3_isro_1797187139067.jpg';
import shot4aQuietLaughImg from '../assets/images/last_mission_shot4a_isro_1797187139862.jpg';
import shot4bPlanImg from '../assets/images/last_mission_scene4_isro_1797187140569.jpg';
import shot5aGripTurnImg from '../assets/images/last_mission_shot5a_grip_v2_1797187167485.jpg';
import shot5bGripMacroImg from '../assets/images/last_mission_scene5_sweetheart_grip_1797180989926.jpg';
import shot5cThumbTouchImg from '../assets/images/last_mission_shot5c_thumb_touch_1797184821565.jpg';
import shot6aRearMediumImg from '../assets/images/last_mission_shot6a_rear_medium_1797184822945.jpg';
import shot6bFinalWideImg from '../assets/images/last_mission_scene6_final_wide_1797180989967.jpg';
import { SUIT_TRIM_PALETTE } from '../config/gameConfig';
import {
  ResolvedEndingAudio,
  resolveEndingAudioSource,
} from '../services/endingAudio';
import { soundEngine } from '../services/soundEffects';
import { GameSettings, PlayerIdentity } from '../types/game';

interface TheLastMissionMontageProps {
  identity: PlayerIdentity;
  settings: GameSettings;
  onComplete: () => void;
}

interface FilmShotSpec {
  id: string;
  sceneNumber: number;
  actLabel: string;
  imageUrl: string;
  alt: string;
  startSec: number;
  endSec: number;
  from: { scale: number; xPct: number; yPct: number };
  to: { scale: number; xPct: number; yPct: number };
  isWristSignalShot?: boolean;
  isVisorShimmerShot?: boolean;
  isPhotoReflectionShot?: boolean;
  isFinalCometShot?: boolean;
}

interface SubtitleCue {
  id: string;
  speaker: 'COMMANDER' | 'ASTRONAUT';
  text: string;
  startSec: number;
  endSec: number;
}

/** Exact 1 minute 50 seconds master montage duration matching the first 110s of the soundtrack */
export const LAST_MISSION_DURATION_SEC = 110.0;
const AUDIO_FADE_START_SEC = 105.8;
const VISUAL_FADE_START_SEC = 106.5;

const FILM_SHOTS: FilmShotSpec[] = [
  // 0:00–0:09 — Scene 1: Alone in the Infinite (no dialogue)
  {
    id: 'shot-1a-alone-wide',
    sceneNumber: 1,
    actLabel: 'Alone in the Infinite',
    imageUrl: shot1aAloneImg,
    alt: 'Wide shot of the astronaut drifting helplessly in deep outer space with tiny Earth far behind',
    startSec: 0.0,
    endSec: 4.6,
    from: { scale: 1.0, xPct: 0.6, yPct: 0.3 },
    to: { scale: 1.08, xPct: -0.6, yPct: -0.3 },
    isVisorShimmerShot: true,
  },
  {
    id: 'shot-1b-visor-drift',
    sceneNumber: 1,
    actLabel: 'Alone in the Infinite',
    imageUrl: shot1bVisorDriftImg,
    alt: 'Medium drift closer to the astronaut as stars glint across the scratched visor',
    startSec: 4.6,
    endSec: 9.0,
    from: { scale: 1.02, xPct: -0.7, yPct: 0.4 },
    to: { scale: 1.09, xPct: 0.5, yPct: -0.4 },
    isVisorShimmerShot: true,
  },

  // 0:09–0:27 — Scenes 2 & 3: The Commander's Message & The Terrible Truth
  {
    id: 'shot-2a-commander-message',
    sceneNumber: 2,
    actLabel: "The Commander's Message",
    imageUrl: shot2aMessageImg,
    alt: 'Astronaut looking toward distant Earth as left-wrist communication device displays incoming waveform',
    startSec: 9.0,
    endSec: 14.3,
    from: { scale: 1.03, xPct: 0.9, yPct: 0.2 },
    to: { scale: 1.1, xPct: -0.8, yPct: -0.2 },
    isWristSignalShot: true,
    isVisorShimmerShot: true,
  },
  {
    id: 'shot-2b-relief-earth',
    sceneNumber: 2,
    actLabel: "The Commander's Message",
    imageUrl: shot2bReliefEarthImg,
    alt: 'Over-shoulder angle of the astronaut gazing quietly toward tiny distant Earth in relief',
    startSec: 14.3,
    endSec: 18.8,
    from: { scale: 1.02, xPct: -0.6, yPct: 0.3 },
    to: { scale: 1.08, xPct: 0.6, yPct: -0.2 },
    isWristSignalShot: true,
    isVisorShimmerShot: true,
  },
  {
    id: 'shot-3a-terrible-truth',
    sceneNumber: 3,
    actLabel: 'The Terrible Truth',
    imageUrl: shot3aTruthImg,
    alt: 'Close-up of astronaut visor reflecting stars as hand tightens near glowing left-wrist communicator',
    startSec: 18.8,
    endSec: 27.0,
    from: { scale: 1.01, xPct: -0.3, yPct: 0.4 },
    to: { scale: 1.11, xPct: 0.4, yPct: -0.5 },
    isWristSignalShot: true,
    isVisorShimmerShot: true,
  },

  // 0:27–0:45 — Scene 4: A Small Laugh and The Plan (begins right on 0:27 musical phrase shift)
  {
    id: 'shot-4a-quiet-laugh',
    sceneNumber: 4,
    actLabel: 'A Small Laugh and The Plan',
    imageUrl: shot4aQuietLaughImg,
    alt: 'Close-up of astronaut quietly smiling inside helmet visor with bittersweet calm',
    startSec: 27.0,
    endSec: 36.0,
    from: { scale: 1.01, xPct: 0.3, yPct: -0.3 },
    to: { scale: 1.07, xPct: -0.3, yPct: 0.5 },
    isWristSignalShot: true,
    isVisorShimmerShot: true,
  },
  {
    id: 'shot-4b-pistol-turn',
    sceneNumber: 4,
    actLabel: 'A Small Laugh and The Plan',
    imageUrl: shot4bPlanImg,
    alt: 'Astronaut lowering helmeted head and slowly turning the futuristic pistol in the right hand',
    startSec: 36.0,
    endSec: 45.0,
    from: { scale: 1.02, xPct: 0.5, yPct: -0.4 },
    to: { scale: 1.11, xPct: -0.4, yPct: 0.7 },
    isWristSignalShot: true,
  },

  // 0:45–1:25 — Scene 5: The Photograph (Sweetheart Grips — 40s, no dialogue, no flashbacks)
  {
    id: 'shot-5a-grip-turn',
    sceneNumber: 5,
    actLabel: 'The Photograph',
    imageUrl: shot5aGripTurnImg,
    alt: 'Gloved right hand tilting pistol handle toward faint blue helmet light revealing family photograph in grip',
    startSec: 45.0,
    endSec: 58.0,
    from: { scale: 1.01, xPct: -0.6, yPct: 0.3 },
    to: { scale: 1.08, xPct: 0.5, yPct: -0.3 },
    isPhotoReflectionShot: true,
  },
  {
    id: 'shot-5b-grip-macro',
    sceneNumber: 5,
    actLabel: 'The Photograph',
    imageUrl: shot5bGripMacroImg,
    alt: 'Close-up of worn family photograph of smiling partner and young child embedded inside transparent pistol grip',
    startSec: 58.0,
    endSec: 71.5,
    from: { scale: 1.02, xPct: 0.4, yPct: -0.3 },
    to: { scale: 1.1, xPct: -0.4, yPct: 0.2 },
    isPhotoReflectionShot: true,
  },
  {
    id: 'shot-5c-thumb-touch',
    sceneNumber: 5,
    actLabel: 'The Photograph',
    imageUrl: shot5cThumbTouchImg,
    alt: 'Astronaut gloved thumb gently touching the scratched protective panel over the family photograph',
    startSec: 71.5,
    endSec: 85.0,
    from: { scale: 1.01, xPct: -0.3, yPct: 0.2 },
    to: { scale: 1.08, xPct: 0.3, yPct: -0.2 },
    isPhotoReflectionShot: true,
  },

  // 1:25–1:50 — Scene 6: The Final Shot (25s extreme wide rear view + diagonal comet + smooth fade at 1:50)
  {
    id: 'shot-6a-rear-medium',
    sceneNumber: 6,
    actLabel: 'The Final Shot',
    imageUrl: shot6aRearMediumImg,
    alt: 'Rear three-quarter view of lone astronaut drifting gently in infinite deep space',
    startSec: 85.0,
    endSec: 95.0,
    from: { scale: 1.12, xPct: 0.6, yPct: -0.5 },
    to: { scale: 1.05, xPct: -0.5, yPct: 0.5 },
  },
  {
    id: 'shot-6b-final-wide',
    sceneNumber: 6,
    actLabel: 'The Final Shot',
    imageUrl: shot6bFinalWideImg,
    alt: 'Extreme wide rear view pulling upward and backward as tiny astronaut floats alone and a distant comet passes',
    startSec: 95.0,
    endSec: LAST_MISSION_DURATION_SEC,
    // Gradual backward & upward pullback: shrinks astronaut slowly against immense space
    from: { scale: 1.18, xPct: -1.0, yPct: -1.4 },
    to: { scale: 1.03, xPct: 0.2, yPct: 1.2 },
    isFinalCometShot: true,
  },
];

const SUBTITLE_CUES: SubtitleCue[] = [
  // 0:00–0:09: strictly silent (no subtitles)
  {
    id: 's2-cmd-saved',
    speaker: 'COMMANDER',
    text: "You did it. You saved humanity. The alien fleet is gone. You've done a great job, soldier.",
    startSec: 9.0,
    endSec: 14.3,
  },
  {
    id: 's2-astro-sunrise',
    speaker: 'ASTRONAUT',
    text: "I'm just glad I could help. If humanity gets to see another sunrise, it was worth it.",
    startSec: 14.3,
    endSec: 18.8,
  },
  {
    id: 's3-cmd-telemetry',
    speaker: 'COMMANDER',
    text: "There's something else. I've been checking your suit telemetry.",
    startSec: 18.8,
    endSec: 21.4,
  },
  // 21.4–22.2: brief dramatic pause before the oxygen truth
  {
    id: 's3-cmd-oxygen',
    speaker: 'COMMANDER',
    text: "Your oxygen reserves are too low. You don't have enough oxygen to make it back to the ship.",
    startSec: 22.2,
    endSec: 25.2,
  },
  {
    id: 's3-cmd-sorry',
    speaker: 'COMMANDER',
    text: "I'm sorry. I don't know what else to tell you.",
    startSec: 25.2,
    endSec: 27.0,
  },
  // 0:27: Astronaut's plan line aligned with musical shift
  {
    id: 's4-astro-plan',
    speaker: 'ASTRONAUT',
    text: "It's okay, Commander. I've got a plan.",
    startSec: 27.0,
    endSec: 34.5,
  },
  // 0:34.5–1:50: zero dialogue, carried strictly by music and imagery
];

interface CometDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export const TheLastMissionMontage: React.FC<TheLastMissionMontageProps> = ({
  identity,
  settings,
  onComplete,
}) => {
  const [imagesReady, setImagesReady] = useState(false);
  const [audioSource, setAudioSource] = useState<ResolvedEndingAudio | null>(null);
  const [audioBuffered, setAudioBuffered] = useState(false);
  const [audioStatus, setAudioStatus] = useState<'loading' | 'ready' | 'playing' | 'blocked' | 'error'>('loading');
  const [audioError, setAudioError] = useState<string | null>(null);
  const [needsTapToPlay, setNeedsTapToPlay] = useState(false);
  const [timelineSec, setTimelineSec] = useState(0);
  const [fadeToBlackOpacity, setFadeToBlackOpacity] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);
  const dustRef = useRef<CometDust[]>([]);
  const starsRef = useRef<
    { x: number; y: number; r: number; speed: number; alpha: number; phase: number }[]
  >([]);

  const suitTrim = SUIT_TRIM_PALETTE[identity.appearance.suitTrim];
  const sequenceStarted = imagesReady && (audioBuffered || !audioSource);

  // Subtle deterministic starfield parallax particles
  useMemo(() => {
    const list = [];
    for (let i = 0; i < 70; i++) {
      const seedA = Math.sin(i * 127.1 + 31.7) * 43758.5453;
      const seedB = Math.cos(i * 269.5 + 17.3) * 19642.317;
      list.push({
        x: seedA - Math.floor(seedA),
        y: seedB - Math.floor(seedB),
        r: 0.55 + (i % 3) * 0.4,
        speed: 0.0014 + (i % 5) * 0.0008,
        alpha: 0.16 + (i % 4) * 0.12,
        phase: i * 0.85,
      });
    }
    starsRef.current = list;
  }, []);

  // Mute in-game ambience so the 1:50 soundtrack plays cleanly without interference
  useEffect(() => {
    soundEngine.stopRadioStaticBed();
    soundEngine.setAmbienceMuted(true);
    return () => {
      soundEngine.setAmbienceMuted(false);
    };
  }, []);

  // Step 1: Resolve audio source & preload all 12 film stills
  useEffect(() => {
    let cancelled = false;
    let objectUrlToRevoke: string | null = null;

    const preloadImages = FILM_SHOTS.map(
      (shot) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = shot.imageUrl;
        })
    );

    const timeoutGuard = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 2600);
    });

    void (async () => {
      const [resolvedAudio] = await Promise.all([
        resolveEndingAudioSource(),
        Promise.race([Promise.all(preloadImages), timeoutGuard]),
      ]);
      if (cancelled) {
        if (resolvedAudio?.isObjectUrl) URL.revokeObjectURL(resolvedAudio.url);
        return;
      }
      if (!resolvedAudio) {
        setAudioStatus('error');
        setAudioError(
          'Soundtrack file unavailable. Please check the bundled audio asset or attach a track in Settings → Audio.'
        );
        setAudioBuffered(true);
      } else {
        if (resolvedAudio.isObjectUrl) {
          objectUrlToRevoke = resolvedAudio.url;
        }
        setAudioSource(resolvedAudio);
      }
      setImagesReady(true);
    })();

    return () => {
      cancelled = true;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, []);

  // Step 2: Pre-buffer audio until canplaythrough before launching t = 0:00 so music starts right on cue
  useEffect(() => {
    if (!audioSource) return;

    const mediaEl: HTMLMediaElement | null = audioSource.isVideoContainer
      ? videoElRef.current
      : audioElRef.current;

    if (!mediaEl) {
      setAudioBuffered(true);
      return;
    }

    if (mediaEl.readyState >= 3) {
      setAudioStatus('ready');
      setAudioBuffered(true);
      return;
    }

    let settled = false;
    const markBuffered = () => {
      if (settled) return;
      settled = true;
      setAudioStatus('ready');
      setAudioBuffered(true);
    };

    const markError = () => {
      if (settled) return;
      settled = true;
      setAudioStatus('error');
      setAudioError('Unable to buffer ending soundtrack. Playing visual montage without audio.');
      setAudioBuffered(true);
    };

    mediaEl.addEventListener('canplaythrough', markBuffered, { once: true });
    mediaEl.addEventListener('canplay', markBuffered, { once: true });
    mediaEl.addEventListener('error', markError, { once: true });
    mediaEl.load();

    const bufferTimeout = window.setTimeout(markBuffered, 3500);
    return () => {
      window.clearTimeout(bufferTimeout);
      mediaEl.removeEventListener('canplaythrough', markBuffered);
      mediaEl.removeEventListener('canplay', markBuffered);
      mediaEl.removeEventListener('error', markError);
    };
  }, [audioSource]);

  // Step 3: Master synchronized 110.0s (1:50) playback clock tied directly to audio playback
  useEffect(() => {
    if (!sequenceStarted) return;

    finishedRef.current = false;
    dustRef.current = [];

    const mediaEl: HTMLMediaElement | null = audioSource
      ? audioSource.isVideoContainer
        ? videoElRef.current
        : audioElRef.current
      : null;

    const baseMusicVolume = settings.soundEnabled
      ? Math.max(0, Math.min(1, settings.masterVolume * settings.musicVolume))
      : 0;

    const onAudioError = () => {
      setAudioStatus('error');
      setAudioError('Unable to decode ending soundtrack. Playing visual montage without audio.');
    };

    let pendingCanPlayHandler: (() => void) | null = null;

    if (mediaEl && audioSource) {
      mediaEl.loop = false;
      mediaEl.volume = baseMusicVolume;
      mediaEl.currentTime = 0;
      mediaEl.addEventListener('error', onAudioError);

      const startAudio = () => {
        const playPromise = mediaEl.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              setAudioStatus('playing');
              setNeedsTapToPlay(false);
            })
            .catch(() => {
              setAudioStatus('blocked');
              setNeedsTapToPlay(true);
            });
        }
      };

      if (mediaEl.readyState >= 2) {
        startAudio();
      } else {
        pendingCanPlayHandler = startAudio;
        mediaEl.addEventListener('canplay', startAudio, { once: true });
      }
    }

    let lastWallMs = performance.now();
    let maxElapsed = 0;
    let rafId = 0;

    const finishMontage = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (mediaEl) {
        mediaEl.pause();
      }
      onComplete();
    };

    const drawAtmosphericCanvas = (elapsedSec: number, dt: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle drifting deep-space stars
      for (const s of starsRef.current) {
        const sx = ((s.x + elapsedSec * s.speed * 0.22) % 1) * w;
        const sy = ((s.y - elapsedSec * s.speed * 0.1 + 1) % 1) * h;
        const twinkle = 0.72 + Math.sin(elapsedSec * 1.9 + s.phase) * 0.28;
        ctx.fillStyle = `rgba(215, 235, 255, ${(s.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1:36.5 -> 1:48.8 — Luminous Comet in distant background (upper-middle -> centre-right, never colliding)
      const cometStartSec = 96.5;
      const cometEndSec = 108.8;
      if (elapsedSec >= cometStartSec && elapsedSec <= LAST_MISSION_DURATION_SEC) {
        const cometP = clamp01((elapsedSec - cometStartSec) / (cometEndSec - cometStartSec));
        const easeP = 1 - Math.pow(1 - cometP, 1.35);
        const cx = lerp(w * 0.51, w * 0.96, easeP);
        const cy = lerp(h * 0.05, h * 0.44, Math.pow(easeP, 1.06));

        if (cometP < 0.97) {
          dustRef.current.push({
            x: cx + (Math.random() - 0.5) * 3,
            y: cy + (Math.random() - 0.5) * 3,
            vx: -14 - Math.random() * 16,
            vy: -11 - Math.random() * 12,
            r: 0.8 + Math.random() * 1.2,
            life: 0.85 + Math.random() * 0.5,
            maxLife: 1.35,
          });
        }

        const aliveDust: CometDust[] = [];
        for (const p of dustRef.current) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life > 0) {
            aliveDust.push(p);
            const alpha = clamp01(p.life / p.maxLife) * 0.48;
            ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        dustRef.current = aliveDust;

        const tailLen = Math.min(w, h) * 0.25;
        const tailAngle = Math.atan2(-(h * 0.39), -(w * 0.45));
        const tx = cx + Math.cos(tailAngle) * tailLen;
        const ty = cy + Math.sin(tailAngle) * tailLen;

        const tailGrad = ctx.createLinearGradient(cx, cy, tx, ty);
        tailGrad.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
        tailGrad.addColorStop(0.28, 'rgba(125, 211, 252, 0.36)');
        tailGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');

        ctx.save();
        ctx.strokeStyle = tailGrad;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(4, Math.min(w, h) * 0.013);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        const comaR = Math.max(9, Math.min(w, h) * 0.03);
        const comaGrad = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, comaR);
        comaGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        comaGrad.addColorStop(0.28, 'rgba(186, 230, 253, 0.78)');
        comaGrad.addColorStop(0.66, 'rgba(56, 189, 248, 0.22)');
        comaGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = comaGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, comaR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastWallMs) / 1000));
      lastWallMs = now;

      const isAudioPlaying = Boolean(
        mediaEl && !mediaEl.paused && !mediaEl.ended && mediaEl.readyState >= 2
      );
      let elapsed: number;
      if (mediaEl?.ended && maxElapsed >= LAST_MISSION_DURATION_SEC - 2.0) {
        elapsed = LAST_MISSION_DURATION_SEC;
      } else if (isAudioPlaying && mediaEl) {
        elapsed = mediaEl.currentTime;
      } else {
        elapsed = maxElapsed + dt;
      }
      elapsed = Math.max(maxElapsed, elapsed);
      maxElapsed = elapsed;

      // Smooth audio fade-out across final seconds (105.8s -> 110.0s) and strict stop at 1:50
      if (mediaEl && isAudioPlaying) {
        if (elapsed >= AUDIO_FADE_START_SEC) {
          const audioFadeFrac = clamp01(
            (LAST_MISSION_DURATION_SEC - elapsed) /
              (LAST_MISSION_DURATION_SEC - AUDIO_FADE_START_SEC)
          );
          try {
            mediaEl.volume = baseMusicVolume * audioFadeFrac;
          } catch {
            // Read-only volume on iOS Safari; extracted track also contains baked fade-out
          }
        } else {
          try {
            mediaEl.volume = baseMusicVolume;
          } catch {
            // Ignore read-only volume
          }
        }
      }

      setTimelineSec(elapsed);

      // Visual fade smoothly to black finishing at exactly 1:50 (110.0s)
      if (elapsed >= VISUAL_FADE_START_SEC) {
        const fadeP = clamp01(
          (elapsed - VISUAL_FADE_START_SEC) /
            (LAST_MISSION_DURATION_SEC - VISUAL_FADE_START_SEC)
        );
        setFadeToBlackOpacity(fadeP);
      } else {
        setFadeToBlackOpacity(0);
      }

      if (elapsed >= LAST_MISSION_DURATION_SEC) {
        setFadeToBlackOpacity(1);
        finishMontage();
        return;
      }

      drawAtmosphericCanvas(elapsed, dt);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (mediaEl) {
        if (pendingCanPlayHandler) {
          mediaEl.removeEventListener('canplay', pendingCanPlayHandler);
        }
        mediaEl.removeEventListener('error', onAudioError);
        mediaEl.pause();
      }
    };
  }, [
    sequenceStarted,
    audioSource,
    settings.soundEnabled,
    settings.masterVolume,
    settings.musicVolume,
    onComplete,
  ]);

  // Disable normal gameplay controls (Space, Enter, arrows, Escape) from accidentally interrupting playback
  useEffect(() => {
    const blockAccidentalKeys = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' ||
        e.code === 'Enter' ||
        e.code === 'Escape' ||
        e.code.startsWith('Arrow')
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', blockAccidentalKeys, true);
    return () => window.removeEventListener('keydown', blockAccidentalKeys, true);
  }, []);

  const handleResumeAudioClick = () => {
    const mediaEl: HTMLMediaElement | null = audioSource
      ? audioSource.isVideoContainer
        ? videoElRef.current
        : audioElRef.current
      : null;
    if (!mediaEl) return;
    mediaEl.currentTime = Math.min(timelineSec, LAST_MISSION_DURATION_SEC - 0.5);
    void mediaEl
      .play()
      .then(() => {
        setAudioStatus('playing');
        setNeedsTapToPlay(false);
      })
      .catch(() => {
        setAudioStatus('error');
        setAudioError('Audio playback could not start in this browser.');
      });
  };

  const activeShotIndex = useMemo(() => {
    for (let i = FILM_SHOTS.length - 1; i >= 0; i--) {
      if (timelineSec >= FILM_SHOTS[i].startSec) return i;
    }
    return 0;
  }, [timelineSec]);

  const activeShot = FILM_SHOTS[activeShotIndex];
  const activeSubtitle = useMemo(() => {
    if (fadeToBlackOpacity > 0.25) return null;
    return (
      SUBTITLE_CUES.find(
        (cue) => timelineSec >= cue.startSec && timelineSec < cue.endSec
      ) ?? null
    );
  }, [timelineSec, fadeToBlackOpacity]);

  return (
    <div
      data-testid="last-mission-montage"
      data-scene-number={activeShot.sceneNumber}
      data-shot-id={activeShot.id}
      data-timeline-sec={timelineSec.toFixed(2)}
      data-audio-state={audioStatus}
      data-audio-src={audioSource?.url ?? ''}
      className="safe-area-shell fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black select-none"
    >
      {/* Hidden native audio/video element strictly for soundtrack audio playback (never displays MP4 frames) */}
      {audioSource && !audioSource.isVideoContainer && (
        <audio
          ref={audioElRef}
          src={audioSource.url}
          preload="auto"
          className="hidden"
          aria-hidden="true"
        />
      )}
      {audioSource && audioSource.isVideoContainer && (
        <video
          ref={videoElRef}
          src={audioSource.url}
          preload="auto"
          playsInline
          className="pointer-events-none fixed h-px w-px opacity-0"
          aria-hidden="true"
        />
      )}

      {/* 16:9 Widescreen Cinema Frame adapting cleanly across desktop & mobile without stretching */}
      <div className="relative aspect-video max-h-full w-full max-w-full overflow-hidden bg-black shadow-2xl">
        {!sequenceStarted ? (
          <div className="flex h-full w-full items-center justify-center bg-black text-xs tracking-widest text-slate-500 uppercase">
            Buffering Sequence...
          </div>
        ) : (
          <>
            {FILM_SHOTS.map((shot, idx) => {
              const isCurrent = idx === activeShotIndex;
              const span = Math.max(0.1, shot.endSec - shot.startSec);
              const localP = clamp01((timelineSec - shot.startSec) / span);
              const curScale = lerp(shot.from.scale, shot.to.scale, localP);
              const curX = lerp(shot.from.xPct, shot.to.xPct, localP);
              const curY = lerp(shot.from.yPct, shot.to.yPct, localP);

              return (
                <div
                  key={shot.id}
                  className="pointer-events-none absolute inset-0 transition-opacity duration-[1200ms] ease-in-out"
                  style={{ opacity: isCurrent ? 1 : 0 }}
                >
                  <img
                    src={shot.imageUrl}
                    alt={shot.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover will-change-transform"
                    style={{
                      transform: `translate3d(${curX}%, ${curY}%, 0) scale(${curScale})`,
                    }}
                  />

                  {/* Subtle customized suit-trim edge atmosphere preserving photorealistic cinema & crisp photo colors */}
                  {!shot.isPhotoReflectionShot && (
                    <div
                      className="absolute inset-0 opacity-22 mix-blend-screen"
                      style={{
                        background: `radial-gradient(circle at 66% 44%, ${suitTrim.glow}, transparent 62%)`,
                      }}
                    />
                  )}

                  {/* Left-wrist communication pulse during Commander conversation */}
                  {shot.isWristSignalShot && (
                    <div
                      className="absolute inset-0 transition-opacity duration-300"
                      style={{
                        opacity: 0.22 + 0.18 * Math.sin(timelineSec * 4.2),
                        background:
                          'radial-gradient(circle at 49% 68%, rgba(56, 189, 248, 0.22), transparent 36%)',
                      }}
                    />
                  )}

                  {/* Subtle shifting visor starlight reflection */}
                  {shot.isVisorShimmerShot && (
                    <div
                      className="absolute inset-0 opacity-24"
                      style={{
                        background: `radial-gradient(circle at ${lerp(42, 58, localP)}% 36%, rgba(186, 230, 253, 0.15), transparent 44%)`,
                      }}
                    />
                  )}

                  {/* Gentle shifting helmet reflection across transparent sweetheart grip panel */}
                  {shot.isPhotoReflectionShot && (
                    <div
                      className="absolute inset-0 opacity-30"
                      style={{
                        background: `linear-gradient(${lerp(115, 138, localP)}deg, transparent 34%, rgba(186, 230, 253, 0.16) 50%, transparent 66%)`,
                      }}
                    />
                  )}
                </div>
              );
            })}

            {/* Measured cinema contrast scrim */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/40" />

            {/* Real-time subtle starfield parallax & Scene 6 diagonal non-colliding comet */}
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            />

            {/* Lower Safe-Area Synchronized Cinema Subtitles */}
            <div className="pointer-events-none absolute inset-x-0 bottom-[6%] z-20 flex justify-center px-5 sm:px-14">
              {activeSubtitle && (
                <div
                  data-testid="last-mission-subtitle"
                  className="max-w-3xl rounded-md bg-black/75 px-4 py-2 text-center backdrop-blur-[2px] sm:px-5 sm:py-2.5"
                >
                  <div className="text-[10px] font-semibold tracking-[0.18em] text-sky-300 uppercase sm:text-[11px]">
                    {activeSubtitle.speaker === 'COMMANDER'
                      ? 'COMMANDER'
                      : `ASTRONAUT · ${identity.name.toUpperCase()}`}
                  </div>
                  <p className="mt-0.5 text-xs leading-snug font-medium text-white drop-shadow sm:text-base md:text-lg">
                    {activeSubtitle.text}
                  </p>
                </div>
              )}
            </div>

            {/* Visible, non-intrusive audio fallback notice if browser blocked autoplay or file failed */}
            {needsTapToPlay && (
              <button
                type="button"
                onClick={handleResumeAudioClick}
                className="absolute top-3 left-3 z-30 inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md border border-sky-400/50 bg-black/80 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-slate-900"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Tap to Enable Soundtrack</span>
              </button>
            )}

            {audioError && !needsTapToPlay && (
              <div
                role="status"
                className="pointer-events-none absolute top-3 left-3 z-30 rounded-md border border-amber-500/40 bg-black/80 px-3 py-1.5 text-[11px] text-amber-200"
              >
                {audioError}
              </div>
            )}

            {/* Smooth fade to black reaching 1.0 at exactly 1:50 (110.0s) */}
            <div
              data-testid="last-mission-fade-black"
              className="pointer-events-none absolute inset-0 z-40 bg-black"
              style={{ opacity: fadeToBlackOpacity }}
            />
          </>
        )}
      </div>
    </div>
  );
};
