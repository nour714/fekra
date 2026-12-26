export interface AudioTrack {
  id: string;
  titleAr: string;
  moodAr: string;
  durationSec: number;
  src: string;
  recommendedCategories: string[];
}

export const AUDIO_LIBRARY: AudioTrack[] = [
  {
    id: "warm-piano",
    titleAr: "بيانو دافئ",
    moodAr: "رومانسي هادئ",
    durationSec: 24,
    src: "/audio/warm-piano.mp3",
    recommendedCategories: ["couples", "apology"],
  },
  {
    id: "oud-breeze",
    titleAr: "نسيم شرقي",
    moodAr: "دافئ وحميم",
    durationSec: 24,
    src: "/audio/oud-breeze.mp3",
    recommendedCategories: ["couples", "parents"],
  },
  {
    id: "lavender-musicbox",
    titleAr: "صندوق موسيقى",
    moodAr: "حالم وناعم",
    durationSec: 24,
    src: "/audio/lavender-musicbox.mp3",
    recommendedCategories: ["baby", "couples", "newyear"],
  },
  {
    id: "birthday-joy",
    titleAr: "بهجة الاحتفال",
    moodAr: "مبهج وخفيف",
    durationSec: 20,
    src: "/audio/birthday-joy.mp3",
    recommendedCategories: ["birthday", "graduation", "newyear"],
  },
  {
    id: "friends-guitar",
    titleAr: "ذكريات دافئة",
    moodAr: "صداقة ونوستالجيا",
    durationSec: 24,
    src: "/audio/friends-guitar.mp3",
    recommendedCategories: ["friends", "graduation"],
  },
  {
    id: "soft-horizon",
    titleAr: "أفق هادئ",
    moodAr: "امتنان وسكينة",
    durationSec: 24,
    src: "/audio/soft-horizon.mp3",
    recommendedCategories: ["parents", "apology"],
  },
];

export function getAudioTrackById(id: string | null | undefined): AudioTrack | undefined {
  if (!id) return undefined;
  return AUDIO_LIBRARY.find((track) => track.id === id);
}
