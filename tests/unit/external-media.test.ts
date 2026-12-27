import { describe, expect, it } from "vitest";
import {
  CURATED_TEMPLATE_SONGS,
  findCuratedSongByUrl,
  getDefaultCuratedSongForTemplate,
} from "@/lib/audio-library";
import { DEMO_GIFTS } from "@/lib/demo-gifts";
import { parseExternalSong } from "@/lib/external-media";
import { safeExternalUrl } from "@/lib/security";
import { TEMPLATES } from "@/lib/templates";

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

describe("curated expressive songs per template", () => {
  it("provides at least two valid embeddable YouTube songs for every template", () => {
    for (const tpl of TEMPLATES) {
      const songs = CURATED_TEMPLATE_SONGS[tpl.id];
      expect(songs, `Missing curated songs for ${tpl.id}`).toBeDefined();
      expect(songs.length).toBeGreaterThanOrEqual(2);

      for (const song of songs) {
        expect(safeExternalUrl(song.url)).toBe(song.url);
        const parsed = parseExternalSong(song.url);
        expect(parsed?.provider).toBe("youtube");
        expect(parsed?.embedUrl).toContain("https://www.youtube-nocookie.com/embed/");
        expect(findCuratedSongByUrl(song.url)?.titleAr).toBe(song.titleAr);
      }

      const defaultSong = getDefaultCuratedSongForTemplate(tpl.id);
      expect(defaultSong?.url).toBe(songs[0].url);
      expect(DEMO_GIFTS[tpl.id]?.payload.externalSongUrl).toBe(songs[0].url);
    }
  });
});
