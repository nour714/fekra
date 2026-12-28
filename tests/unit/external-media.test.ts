import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AUDIO_LIBRARY, getAudioTrackById } from "@/lib/audio-library";
import { DEMO_GIFTS } from "@/lib/demo-gifts";
import { parseExternalSong } from "@/lib/external-media";
import { TEMPLATES } from "@/lib/templates";
import { verifyMagicBytes } from "@/lib/validation";

describe("parseExternalSong", () => {
  it("parses desktop, mobile, short, and Shorts YouTube URLs into youtube-nocookie embeds", () => {
    const urls = [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ&feature=share",
      "https://youtu.be/dQw4w9WgXcQ?si=abcdef",
      "https://youtube.com/shorts/dQw4w9WgXcQ",
      "https://music.youtube.com/watch?v=dQw4w9WgXcQ",
      "youtu.be/dQw4w9WgXcQ",
    ];
    for (const u of urls) {
      const parsed = parseExternalSong(u);
      expect(parsed?.provider).toBe("youtube");
      expect(parsed?.embedUrl).toContain("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    }
  });

  it("parses Spotify track URLs including intl-ar locale prefix", () => {
    const parsed = parseExternalSong("https://open.spotify.com/intl-ar/track/4cOdK2wGLETKBW3PvgPWqT?si=123");
    expect(parsed?.provider).toBe("spotify");
    expect(parsed?.embedUrl).toBe(
      "https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator"
    );
  });

  it("rejects untrusted hosts and javascript URLs", () => {
    expect(parseExternalSong("javascript:alert(1)")).toBeNull();
    expect(parseExternalSong("https://evil.example.com/watch?v=dQw4w9WgXcQ")).toBeNull();
  });
});

describe("built-in downloaded MP3 library per template", () => {
  it("maps every template to a dedicated local MP3 file that exists and has valid MP3 headers", () => {
    const seenTrackIds = new Set<string>();
    for (const tpl of TEMPLATES) {
      const track = getAudioTrackById(tpl.recommendedAudioId);
      expect(track, `Missing built-in track for ${tpl.id}`).toBeDefined();
      seenTrackIds.add(track!.id);

      const diskPath = path.resolve(process.cwd(), "public", track!.src.replace(/^\/+/, ""));
      expect(fs.existsSync(diskPath), `Missing MP3 file on disk: ${diskPath}`).toBe(true);

      const bytes = new Uint8Array(fs.readFileSync(diskPath));
      expect(bytes.byteLength).toBeGreaterThan(100_000);
      expect(verifyMagicBytes(bytes, "audio/mpeg")).toBe(true);

      const demo = DEMO_GIFTS[tpl.id];
      expect(demo?.songRef).toBe(track!.id);
      expect(demo?.songUrl).toBe(track!.src);
      expect(demo?.payload.externalSongUrl).toBeUndefined();
    }

    // All 8 templates have 8 distinct local studio tracks
    expect(seenTrackIds.size).toBe(TEMPLATES.length);
    expect(AUDIO_LIBRARY.length).toBe(8);
  });

  it("preserves legacy track ID aliases for existing saved gifts", () => {
    for (const legacyId of [
      "warm-piano",
      "oud-breeze",
      "lavender-musicbox",
      "birthday-joy",
      "friends-guitar",
      "soft-horizon",
    ]) {
      expect(getAudioTrackById(legacyId)).toBeDefined();
    }
  });
});
