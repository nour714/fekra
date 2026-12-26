import { describe, expect, it } from "vitest";
import { parseExternalSong } from "@/lib/external-media";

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
