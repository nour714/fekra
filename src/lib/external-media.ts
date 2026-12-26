export interface ParsedExternalSong {
  provider: "youtube" | "spotify" | "other";
  embedUrl: string | null;
  originalUrl: string;
  labelAr: string;
}

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const SPOTIFY_ID_RE = /^[a-zA-Z0-9]{22}$/;

const ALLOWED_MUSIC_HOSTS = new Set([
  "open.spotify.com",
  "spotify.link",
  "youtu.be",
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "play.anghami.com",
  "anghami.com",
  "www.anghami.com",
  "soundcloud.com",
  "m.soundcloud.com",
  "music.apple.com",
]);

export function normalizeExternalSongUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!ALLOWED_MUSIC_HOSTS.has(url.hostname.toLowerCase())) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function extractYouTubeVideoId(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  let candidate: string | null = null;

  if (host === "youtu.be") {
    candidate = url.pathname.split("/").filter(Boolean)[0] || null;
  } else if (
    host === "youtube.com" ||
    host === "www.youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com"
  ) {
    if (url.pathname === "/watch") {
      candidate = url.searchParams.get("v");
    } else {
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") {
        candidate = parts[1] || null;
      }
    }
  }

  return candidate && YOUTUBE_ID_RE.test(candidate) ? candidate : null;
}

export function parseExternalSong(
  raw: string | null | undefined,
  options: { autoPlay?: boolean } = {}
): ParsedExternalSong | null {
  const safe = normalizeExternalSongUrl(raw);
  if (!safe) return null;

  const url = new URL(safe);
  const host = url.hostname.toLowerCase();

  // YouTube (desktop, mobile m.youtube.com, youtu.be, shorts, music.youtube.com)
  const ytId = extractYouTubeVideoId(url);
  if (ytId) {
    const params = new URLSearchParams({
      rel: "0",
      modestbranding: "1",
      playsinline: "1",
    });
    if (options.autoPlay) {
      params.set("autoplay", "1");
    }
    return {
      provider: "youtube",
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?${params.toString()}`,
      originalUrl: safe,
      labelAr: "أغنيتنا على يوتيوب",
    };
  }

  // Spotify track / album / playlist
  if (host === "open.spotify.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    // Support optional intl prefix like /intl-ar/track/ID
    const kindIdx = parts.findIndex((p) => p === "track" || p === "album" || p === "playlist");
    if (kindIdx !== -1 && parts[kindIdx + 1] && SPOTIFY_ID_RE.test(parts[kindIdx + 1])) {
      const kind = parts[kindIdx];
      const id = parts[kindIdx + 1];
      return {
        provider: "spotify",
        embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator`,
        originalUrl: safe,
        labelAr: "أغنيتنا على سبوتيفاي",
      };
    }
  }

  return {
    provider: "other",
    embedUrl: null,
    originalUrl: safe,
    labelAr: "استمع لأغنيتنا",
  };
}
