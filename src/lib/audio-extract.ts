import { APP_CONFIG } from "./config";
import { detectSupportedAudioMime } from "./image-compress";

const VIDEO_EXTENSIONS = new Set(["mp4", "mov", "m4v", "webm", "mkv", "avi", "3gp", "ogv"]);
const COMPACT_DIRECT_AUDIO_MIMES = new Set<string>([
  "audio/mp4",
  "audio/x-m4a",
  "audio/mpeg",
  "audio/webm",
  "audio/aac",
  "audio/ogg",
]);
const DIRECT_PASS_MAX_BYTES = 380_000; // Re-encode larger audio files or WAVs to compact MP3
const MAX_RAW_VIDEO_BYTES = 150 * 1024 * 1024; // 150MB browser memory safeguard
const MP3_SAMPLE_RATE = 32000; // Standard MPEG-1 Layer III (fast on mobile, clear voice & music)
const MP3_BITRATE_KBPS = 40; // Mono 40kbps (~300KB/min, ~88% smaller than WAV, ~37% smaller than 64kbps)

export interface ExtractedAudioResult {
  blob: Blob;
  extension: string;
  mimeType: string;
  durationSec: number;
  wasExtractedFromVideo: boolean;
}

export function isVideoFile(file: Pick<File, "type" | "name">): boolean {
  const mime = (file.type || "").toLowerCase();
  if (mime.startsWith("video/")) return true;
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  // Note: .webm can be audio/webm; treat as video only when MIME is empty or video/*
  if (ext === "webm") return mime === "" || mime.startsWith("video/");
  return VIDEO_EXTENSIONS.has(ext);
}

/**
 * Selects the highest quality mono 16-bit PCM sample rate that keeps fallback
 * WAV safely under `maxBytes` (44-byte WAV header + duration * sampleRate * 2 bytes).
 */
export function selectAdaptiveSampleRate(durationSec: number, maxBytes: number): number {
  const safeDuration = Math.max(1, durationSec);
  const candidates = [22050, 16000, 12000, 11025, 8000];
  for (const rate of candidates) {
    const estimatedBytes = 44 + Math.ceil(safeDuration * rate) * 2;
    if (estimatedBytes <= maxBytes) {
      return rate;
    }
  }
  return 8000;
}

function float32ToInt16(samples: Float32Array): Int16Array {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i] || 0));
    pcm[i] = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
  }
  return pcm;
}

/**
 * Pure-JS mono MP3 encoder using @breezystack/lamejs.
 * Yields periodically on browser main thread so mobile UI stays smooth while compressing.
 */
export async function encodeMonoFloat32ToMp3(
  samples: Float32Array,
  sampleRate: number = MP3_SAMPLE_RATE,
  kbps: number = MP3_BITRATE_KBPS,
  onProgress?: (percent: number) => void
): Promise<Uint8Array> {
  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const encoder = new Mp3Encoder(1, sampleRate, kbps);
  const pcm = float32ToInt16(samples);

  const frameBlock = 1152;
  const yieldStride = frameBlock * 48; // ~1.7s of audio per UI yield
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  for (let i = 0; i < pcm.length; i += frameBlock) {
    const slice = pcm.subarray(i, Math.min(i + frameBlock, pcm.length));
    const encoded = encoder.encodeBuffer(slice);
    if (encoded.length > 0) {
      const copy = new Uint8Array(encoded.length);
      copy.set(encoded);
      chunks.push(copy);
      totalBytes += copy.length;
    }

    if (i > 0 && i % yieldStride === 0) {
      if (onProgress) {
        onProgress(Math.min(98, Math.round((i / pcm.length) * 100)));
      }
      if (typeof window !== "undefined") {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
      }
    }
  }

  const tail = encoder.flush();
  if (tail.length > 0) {
    const copy = new Uint8Array(tail.length);
    copy.set(tail);
    chunks.push(copy);
    totalBytes += copy.length;
  }

  const output = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }

  onProgress?.(100);
  return output;
}

/**
 * Pure PCM 16-bit mono WAV encoder (automatic fallback if MP3 encoding is unavailable).
 */
export function encodeMonoPcm16ToWav(samples: Float32Array, sampleRate: number): Uint8Array {
  const numSamples = samples.length;
  const dataByteLength = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM fmt chunk size
  view.setUint16(20, 1, true); // AudioFormat = PCM
  view.setUint16(22, 1, true); // NumChannels = 1 (mono)
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // ByteRate = SampleRate * NumChannels * BitsPerSample/8
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeAscii(36, "data");
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i] || 0));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext || win.webkitAudioContext || null;
}

function getOfflineAudioContextCtor(): typeof OfflineAudioContext | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    OfflineAudioContext?: typeof OfflineAudioContext;
    webkitOfflineAudioContext?: typeof OfflineAudioContext;
  };
  return win.OfflineAudioContext || win.webkitOfflineAudioContext || null;
}

async function probeMediaDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement("audio");
    el.preload = "metadata";
    const cleanup = () => {
      URL.revokeObjectURL(url);
      el.removeAttribute("src");
    };
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(0);
    }, 4000);
    el.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const d = Number.isFinite(el.duration) ? el.duration : 0;
      cleanup();
      resolve(d);
    };
    el.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(0);
    };
    el.src = url;
  });
}

async function renderMonoSamples(
  decoded: AudioBuffer,
  clippedDuration: number,
  sampleRate: number
): Promise<Float32Array> {
  const OfflineCtx = getOfflineAudioContextCtor();
  if (!OfflineCtx) {
    throw new Error("المتصفح لا يدعم معالجة الصوت.");
  }

  const frameCount = Math.max(1, Math.ceil(clippedDuration * sampleRate));
  const offline = new OfflineCtx(1, frameCount, sampleRate);
  const source = offline.createBufferSource();
  source.buffer = decoded;

  const gain = offline.createGain();
  gain.gain.setValueAtTime(1, 0);
  // Apply gentle fade-out when trimming a longer video/song
  if (decoded.duration > clippedDuration + 0.2 && clippedDuration > 1) {
    gain.gain.setValueAtTime(1, clippedDuration - 0.35);
    gain.gain.linearRampToValueAtTime(0, clippedDuration);
  }

  source.connect(gain);
  gain.connect(offline.destination);
  source.start(0, 0, clippedDuration);

  const rendered = await offline.startRendering();
  return rendered.getChannelData(0);
}

async function decodeAndCompressAudio(
  file: File,
  maxDurationSec: number,
  maxBytes: number,
  onProgress?: (message: string) => void
): Promise<ExtractedAudioResult> {
  const AudioCtx = getAudioContextCtor();
  const OfflineCtx = getOfflineAudioContextCtor();
  if (!AudioCtx || !OfflineCtx) {
    throw new Error("المتصفح لا يدعم معالجة الصوت.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const ctx = new AudioCtx();
  let decoded: AudioBuffer;
  try {
    // Copy buffer because some Safari builds detach the input ArrayBuffer
    decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    await ctx.close().catch(() => undefined);
  }

  if (!decoded || decoded.numberOfChannels === 0 || decoded.duration <= 0.05) {
    throw new Error("هذا الملف لا يحتوي على مسار صوتي قابل للاستخراج.");
  }

  const clippedDuration = Math.min(decoded.duration, maxDurationSec);
  const monoData = await renderMonoSamples(decoded, clippedDuration, MP3_SAMPLE_RATE);

  // Verify the rendered track isn't completely silent
  let peak = 0;
  const stride = Math.max(1, Math.floor(monoData.length / 4000));
  for (let i = 0; i < monoData.length; i += stride) {
    const abs = Math.abs(monoData[i]);
    if (abs > peak) peak = abs;
  }
  if (peak < 0.0001) {
    throw new Error("هذا الفيديو صامت ولا يحتوي على صوت يمكن استخراجه.");
  }

  // Primary: encode to compact universal MP3 (~80% smaller than WAV, plays on 100% of phones)
  try {
    onProgress?.("جاري ضغط الصوت إلى MP3…");
    const mp3Bytes = await encodeMonoFloat32ToMp3(
      monoData,
      MP3_SAMPLE_RATE,
      MP3_BITRATE_KBPS,
      (pct) => {
        onProgress?.(`جاري ضغط الصوت… ${pct}%`);
      }
    );
    if (mp3Bytes.byteLength > 0 && mp3Bytes.byteLength <= maxBytes) {
      const mp3Copy = new Uint8Array(mp3Bytes.byteLength);
      mp3Copy.set(mp3Bytes);
      const blob = new Blob([mp3Copy], { type: "audio/mpeg" });
      return {
        blob,
        extension: "mp3",
        mimeType: "audio/mpeg",
        durationSec: Math.max(1, Math.round(clippedDuration)),
        wasExtractedFromVideo: isVideoFile(file),
      };
    }
  } catch {
    // Gracefully fall back to adaptive WAV below
  }

  const wavSampleRate = selectAdaptiveSampleRate(clippedDuration, maxBytes);
  const wavSamples =
    wavSampleRate === MP3_SAMPLE_RATE
      ? monoData
      : await renderMonoSamples(decoded, clippedDuration, wavSampleRate);
  const wavBytes = encodeMonoPcm16ToWav(wavSamples, wavSampleRate);
  const wavCopy = new Uint8Array(wavBytes.byteLength);
  wavCopy.set(wavBytes);
  const blob = new Blob([wavCopy], { type: "audio/wav" });

  return {
    blob,
    extension: "wav",
    mimeType: "audio/wav",
    durationSec: Math.max(1, Math.round(clippedDuration)),
    wasExtractedFromVideo: isVideoFile(file),
  };
}

/**
 * Fallback extraction using offscreen <video> + MediaRecorder for containers
 * where decodeAudioData is not supported directly by the browser.
 */
async function fallbackCaptureVideoAudio(
  file: File,
  maxDurationSec: number
): Promise<ExtractedAudioResult> {
  const chosen = detectSupportedAudioMime();
  if (!chosen) {
    throw new Error("تعذّر استخراج الصوت من هذا الفيديو في متصفحك. جرّب فيديو MP4 أو ملف صوتي MP3/M4A.");
  }

  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = url;
  video.playsInline = true;
  video.crossOrigin = "anonymous";
  video.muted = false;

  const AudioCtx = getAudioContextCtor();
  if (!AudioCtx) {
    URL.revokeObjectURL(url);
    throw new Error("المتصفح لا يدعم استخراج الصوت.");
  }

  const ctx = new AudioCtx();
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("تعذّر قراءة ملف الفيديو."));
    });

    const source = ctx.createMediaElementSource(video);
    const dest = ctx.createMediaStreamDestination();
    source.connect(dest);

    const recorderOptions: MediaRecorderOptions = { audioBitsPerSecond: 32_000 };
    if (chosen.mimeType) recorderOptions.mimeType = chosen.mimeType;
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(dest.stream, recorderOptions);
    } catch {
      recorder = chosen.mimeType
        ? new MediaRecorder(dest.stream, { mimeType: chosen.mimeType })
        : new MediaRecorder(dest.stream);
    }

    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    const targetSec = Math.min(
      Number.isFinite(video.duration) && video.duration > 0 ? video.duration : maxDurationSec,
      maxDurationSec
    );

    const finished = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        const mime = (recorder.mimeType || chosen.mimeType || "audio/webm").split(";")[0];
        resolve(new Blob(chunks, { type: mime }));
      };
      recorder.onerror = () => reject(new Error("فشل استخراج الصوت من الفيديو."));
    });

    recorder.start();
    const stopTimer = window.setTimeout(() => {
      video.pause();
      if (recorder.state !== "inactive") recorder.stop();
    }, targetSec * 1000 + 400);

    video.onended = () => {
      window.clearTimeout(stopTimer);
      if (recorder.state !== "inactive") recorder.stop();
    };

    await video.play();
    const blob = await finished;
    window.clearTimeout(stopTimer);

    if (blob.size === 0) {
      throw new Error("هذا الفيديو لا يحتوي على صوت يمكن استخراجه.");
    }

    return {
      blob,
      extension: chosen.extension,
      mimeType: blob.type || "audio/webm",
      durationSec: Math.max(1, Math.round(targetSec)),
      wasExtractedFromVideo: true,
    };
  } finally {
    video.pause();
    video.removeAttribute("src");
    URL.revokeObjectURL(url);
    await ctx.close().catch(() => undefined);
  }
}

/**
 * Prepares an uploaded audio or video file for /api/media/upload:
 * - Passes through already-compact audio files (<= 1.5MB and <= 90s) directly.
 * - Extracts audio locally from video files (MP4, MOV, WebM, etc.) — the video
 *   never leaves the device — and compresses the audio to a tiny universal MP3 (~480KB/min).
 */
export async function extractAudioFromMediaFile(
  file: File,
  options: {
    maxDurationSec?: number;
    maxBytes?: number;
    onProgress?: (message: string) => void;
  } = {}
): Promise<ExtractedAudioResult> {
  const maxDurationSec = options.maxDurationSec ?? APP_CONFIG.quotas.maxVoiceDurationSec;
  const maxBytes = options.maxBytes ?? Math.floor(APP_CONFIG.quotas.maxVoiceBytes * 0.94);

  if (file.size <= 0) {
    throw new Error("الملف فارغ، اختر ملفاً آخر.");
  }
  if (file.size > MAX_RAW_VIDEO_BYTES) {
    throw new Error("حجم الملف كبير جداً (الحد الأقصى 150 ميجابايت).");
  }

  const normalizedMime = (file.type || "").toLowerCase().split(";")[0]?.trim() || "";
  const videoInput = isVideoFile(file);

  // Fast path: already a compact compressed audio file within duration limits
  if (
    !videoInput &&
    COMPACT_DIRECT_AUDIO_MIMES.has(normalizedMime) &&
    file.size <= Math.min(DIRECT_PASS_MAX_BYTES, APP_CONFIG.quotas.maxVoiceBytes)
  ) {
    const probedDuration = await probeMediaDuration(file);
    if (probedDuration === 0 || probedDuration <= maxDurationSec) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "m4a";
      return {
        blob: file,
        extension: ext,
        mimeType: normalizedMime,
        durationSec: probedDuration > 0 ? Math.round(probedDuration) : 0,
        wasExtractedFromVideo: false,
      };
    }
  }

  options.onProgress?.(
    videoInput ? "جاري استخراج الصوت من الفيديو…" : "جاري ضغط الملف الصوتي…"
  );

  try {
    return await decodeAndCompressAudio(file, maxDurationSec, maxBytes, options.onProgress);
  } catch (err) {
    // Only fall back to live element capture when browser couldn't decode the video container directly
    if (videoInput) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("صامت") || msg.includes("لا يحتوي على")) {
        throw err;
      }
      options.onProgress?.("جاري استخراج الصوت بطريقة بديلة…");
      return await fallbackCaptureVideoAudio(file, maxDurationSec);
    }
    throw new Error(
      err instanceof Error && err.message
        ? err.message
        : "تعذّرت قراءة هذا الملف. جرّب ملف MP3 أو M4A أو فيديو MP4."
    );
  }
}
