export interface ReplayFrame {
  dataUrl: string;
  ts: number;
}

const MAX_REPLAY_FRAMES = 46; // ~5s at ~9 fps
const CAPTURE_INTERVAL_MS = 108;
const MAX_FRAME_WIDTH = 440;
const JPEG_QUALITY = 0.64;

/**
 * Lightweight rolling 5-second WebGL canvas replay buffer.
 * Uses JPEG dataURLs on a tiny reused offscreen canvas so it works cleanly
 * across mobile Safari/Android Chrome/desktop iframes without MediaRecorder leaks.
 */
export class PvpReplayRecorder {
  private frames: ReplayFrame[] = [];
  private lastCaptureMs = 0;
  private scratch: HTMLCanvasElement | null = null;
  private frozen = false;

  public reset(): void {
    this.frames = [];
    this.lastCaptureMs = 0;
    this.frozen = false;
  }

  public freeze(): void {
    this.frozen = true;
  }

  public getFrames(): ReplayFrame[] {
    return this.frames.slice();
  }

  public getCount(): number {
    return this.frames.length;
  }

  public capture(sourceCanvas: HTMLCanvasElement | null, nowMs = performance.now()): void {
    if (this.frozen || !sourceCanvas) return;
    if (nowMs - this.lastCaptureMs < CAPTURE_INTERVAL_MS) return;
    const sw = sourceCanvas.width;
    const sh = sourceCanvas.height;
    if (sw < 16 || sh < 16) return;

    this.lastCaptureMs = nowMs;
    const scale = Math.min(1, MAX_FRAME_WIDTH / sw);
    const dw = Math.max(120, Math.round(sw * scale));
    const dh = Math.max(120, Math.round(sh * scale));

    if (!this.scratch) {
      this.scratch = document.createElement('canvas');
    }
    if (this.scratch.width !== dw || this.scratch.height !== dh) {
      this.scratch.width = dw;
      this.scratch.height = dh;
    }

    const ctx = this.scratch.getContext('2d');
    if (!ctx) return;
    try {
      ctx.drawImage(sourceCanvas, 0, 0, dw, dh);
      const dataUrl = this.scratch.toDataURL('image/jpeg', JPEG_QUALITY);
      if (!dataUrl || dataUrl.length < 200) return;
      this.frames.push({ dataUrl, ts: nowMs });
      if (this.frames.length > MAX_REPLAY_FRAMES) {
        this.frames.shift();
      }
    } catch {
      // ignore tainted/lost WebGL context
    }
  }

  public dispose(): void {
    this.frames = [];
    this.scratch = null;
    this.frozen = false;
  }
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function triggerDownloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export async function exportReplayAsWebm(
  frames: ReplayFrame[],
  fps = 10
): Promise<Blob | null> {
  if (frames.length < 4 || typeof MediaRecorder === 'undefined') return null;
  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const supportedMime = mimeCandidates.find((m) =>
    typeof MediaRecorder.isTypeSupported === 'function'
      ? MediaRecorder.isTypeSupported(m)
      : false
  );
  if (!supportedMime) return null;

  const first = await loadImg(frames[0].dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = first.naturalWidth || 420;
  canvas.height = first.naturalHeight || 520;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof canvas.captureStream !== 'function') return null;

  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, { mimeType: supportedMime });
  const chunks: BlobPart[] = [];

  return new Promise((resolve) => {
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = () => resolve(null);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: supportedMime });
      resolve(blob.size > 200 ? blob : null);
    };
    recorder.start();

    let idx = 0;
    const stepMs = Math.max(55, Math.round(1000 / fps));
    const drawNext = async () => {
      if (idx >= frames.length) {
        window.setTimeout(() => {
          try {
            recorder.stop();
          } catch {
            resolve(null);
          }
        }, 120);
        return;
      }
      try {
        const img = await loadImg(frames[idx].dataUrl);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      } catch {
        // skip frame
      }
      idx += 1;
      window.setTimeout(drawNext, stepMs);
    };
    drawNext();
  });
}

export async function shareOrDownloadReplay(
  frames: ReplayFrame[],
  title: string,
  preferVideo = true
): Promise<'shared' | 'downloaded-video' | 'downloaded-image' | 'failed'> {
  if (frames.length === 0) return 'failed';
  try {
    const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32) || 'animefit_ko';
    const videoBlob = preferVideo ? await exportReplayAsWebm(frames, 10) : null;
    if (videoBlob) {
      const file = new File([videoBlob], `${safeName}.webm`, { type: videoBlob.type || 'video/webm' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ title, files: [file] });
        return 'shared';
      }
      triggerDownloadBlob(videoBlob, `${safeName}.webm`);
      return 'downloaded-video';
    }

    const climaxFrame = frames[Math.max(0, frames.length - 4)];
    const imgBlob = await dataUrlToBlob(climaxFrame.dataUrl);
    const imgFile = new File([imgBlob], `${safeName}.jpg`, { type: 'image/jpeg' });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [imgFile] })) {
      await navigator.share({ title, files: [imgFile] });
      return 'shared';
    }
    triggerDownloadBlob(imgBlob, `${safeName}.jpg`);
    return 'downloaded-image';
  } catch {
    return 'failed';
  }
}
