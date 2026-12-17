const DB_NAME = 'space_gun_media_v1';
const STORE_NAME = 'soundtracks';
const ENDING_TRACK_KEY = 'the_last_mission_track';

export interface ResolvedEndingAudio {
  url: string;
  isObjectUrl: boolean;
  isVideoContainer: boolean;
  sourceName: string;
}

const BUNDLED_CANDIDATES: { url: string; isVideoContainer: boolean; label: string }[] = [
  {
    url: '/assets/aistudio/the_last_mission_soundtrack.mp3',
    isVideoContainer: false,
    label: 'Dark Is the Night (1:50 MP3)',
  },
  {
    url: '/assets/aistudio/the_last_mission_soundtrack.m4a',
    isVideoContainer: false,
    label: 'Dark Is the Night (1:50 M4A)',
  },
];

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCustomEndingAudio(file: File): Promise<boolean> {
  const db = await openMediaDb();
  if (!db) return false;
  try {
    const buffer = await file.arrayBuffer();
    const storedBlob = new Blob([buffer], { type: file.type || 'application/octet-stream' });
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put({ blob: storedBlob, name: file.name, type: storedBlob.type }, ENDING_TRACK_KEY);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  } catch {
    return false;
  }
}

export async function clearCustomEndingAudio(): Promise<void> {
  const db = await openMediaDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(ENDING_TRACK_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadCustomEndingAudioMeta(): Promise<{
  blob: Blob;
  name: string;
  type: string;
} | null> {
  const db = await openMediaDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(ENDING_TRACK_KEY);
      req.onsuccess = () => {
        const val = req.result as { blob?: Blob; name?: string; type?: string } | undefined;
        if (val && val.blob instanceof Blob) {
          resolve({
            blob: val.blob,
            name: val.name || 'Custom Ending Soundtrack',
            type: val.type || val.blob.type || '',
          });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function probeMediaDuration(url: string, isVideo: boolean): Promise<number> {
  return new Promise((resolve) => {
    const el = document.createElement(isVideo ? 'video' : 'audio');
    el.preload = 'metadata';
    const done = (dur: number) => {
      el.removeAttribute('src');
      el.load();
      resolve(Number.isFinite(dur) ? dur : 0);
    };
    const timer = window.setTimeout(() => done(0), 1500);
    el.onloadedmetadata = () => {
      window.clearTimeout(timer);
      done(el.duration);
    };
    el.onerror = () => {
      window.clearTimeout(timer);
      done(0);
    };
    el.src = url;
  });
}

/**
 * Resolves the authentic 1:50 "Dark Is the Night" soundtrack extracted from the
 * supplied Vercel MP4 (or a valid full-length >=105s override). Never substitutes fake audio.
 */
export async function resolveEndingAudioSource(): Promise<ResolvedEndingAudio | null> {
  const custom = await loadCustomEndingAudioMeta();
  if (custom) {
    const isVideo =
      custom.type.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v)$/i.test(custom.name);
    const objUrl = URL.createObjectURL(custom.blob);
    const dur = await probeMediaDuration(objUrl, isVideo);
    if (dur >= 105) {
      return {
        url: objUrl,
        isObjectUrl: true,
        isVideoContainer: isVideo,
        sourceName: custom.name,
      };
    }
    // Discard stale short (<105s) legacy overrides so the 1:50 montage is never cut short
    URL.revokeObjectURL(objUrl);
    void clearCustomEndingAudio();
  }

  for (const candidate of BUNDLED_CANDIDATES) {
    try {
      let res = await fetch(candidate.url, { method: 'HEAD' });
      if (!res.ok) {
        res = await fetch(candidate.url, { headers: { Range: 'bytes=0-1' } });
      }
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const isHtmlFallback = contentType.includes('text/html') || contentType.startsWith('text/');
      if (res.ok && !isHtmlFallback) {
        return {
          url: candidate.url,
          isObjectUrl: false,
          isVideoContainer: candidate.isVideoContainer,
          sourceName: candidate.label,
        };
      }
    } catch {
      // Candidate unreachable; proceed to next authentic candidate
    }
  }

  return null;
}
