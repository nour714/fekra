import { describe, expect, it } from "vitest";
import {
  encodeMonoFloat32ToMp3,
  encodeMonoPcm16ToWav,
  isVideoFile,
  selectAdaptiveSampleRate,
} from "@/lib/audio-extract";
import { APP_CONFIG } from "@/lib/config";
import { verifyMagicBytes } from "@/lib/validation";

describe("video-to-audio extraction & MP3 compression helpers", () => {
  it("detects video files accurately while preserving audio-only files", () => {
    expect(isVideoFile({ name: "clip.mp4", type: "video/mp4" })).toBe(true);
    expect(isVideoFile({ name: "reel.mov", type: "video/quicktime" })).toBe(true);
    expect(isVideoFile({ name: "sample.MP4", type: "" })).toBe(true);
    expect(isVideoFile({ name: "recording.webm", type: "video/webm" })).toBe(true);

    expect(isVideoFile({ name: "voice.webm", type: "audio/webm" })).toBe(false);
    expect(isVideoFile({ name: "song.mp3", type: "audio/mpeg" })).toBe(false);
    expect(isVideoFile({ name: "voice.m4a", type: "audio/mp4" })).toBe(false);
  });

  it("compresses extracted mono audio to valid MP3 with ~80%+ size savings over WAV", async () => {
    const sampleRate = 32000;
    const durationSec = 5;
    const samples = new Float32Array(sampleRate * durationSec);
    for (let i = 0; i < samples.length; i += 1) {
      samples[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / sampleRate);
    }

    const wav = encodeMonoPcm16ToWav(samples, sampleRate);
    const mp3 = await encodeMonoFloat32ToMp3(samples, sampleRate);

    expect(mp3.byteLength).toBeGreaterThan(1000);
    // 5 seconds at default 40kbps ≈ 25KB vs 320KB WAV (>88% smaller!)
    expect(mp3.byteLength).toBeLessThan(wav.byteLength * 0.15);
    expect(verifyMagicBytes(mp3, "audio/mpeg")).toBe(true);
  });

  it("picks an adaptive sample rate that keeps fallback WAV under server limit", () => {
    const maxTargetBytes = Math.floor(APP_CONFIG.quotas.maxVoiceBytes * 0.94);

    const shortRate = selectAdaptiveSampleRate(30, maxTargetBytes);
    expect(shortRate).toBe(22050);
    expect(44 + 30 * shortRate * 2).toBeLessThanOrEqual(maxTargetBytes);

    const maxDurationRate = selectAdaptiveSampleRate(
      APP_CONFIG.quotas.maxVoiceDurationSec,
      maxTargetBytes
    );
    expect(44 + APP_CONFIG.quotas.maxVoiceDurationSec * maxDurationRate * 2).toBeLessThanOrEqual(
      maxTargetBytes
    );
  });

  it("encodes mono PCM16 WAV with valid RIFF/WAVE header passing server magic-byte check", () => {
    const sampleRate = 16000;
    const samples = new Float32Array(sampleRate); // 1 second
    for (let i = 0; i < samples.length; i += 1) {
      samples[i] = Math.sin((2 * Math.PI * 440 * i) / sampleRate);
    }

    const wav = encodeMonoPcm16ToWav(samples, sampleRate);
    expect(wav.byteLength).toBe(44 + sampleRate * 2);
    expect(verifyMagicBytes(wav, "audio/wav")).toBe(true);
    expect(verifyMagicBytes(wav, "audio/x-wav")).toBe(true);
    expect(verifyMagicBytes(wav, "audio/mpeg")).toBe(false);
  });

  it("validates OGG magic bytes and rejects forged audio headers", () => {
    const ogg = new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0, 2, 0, 0, 0, 0, 0, 0]);
    const forged = new TextEncoder().encode("NOT_A_WAV_FILE_HEADER");

    expect(verifyMagicBytes(ogg, "audio/ogg")).toBe(true);
    expect(verifyMagicBytes(forged, "audio/wav")).toBe(false);
    expect(verifyMagicBytes(forged, "audio/ogg")).toBe(false);
  });
});
