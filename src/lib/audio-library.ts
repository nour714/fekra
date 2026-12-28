export interface AudioTrack {
  id: string;
  titleAr: string;
  moodAr: string;
  durationSec: number;
  src: string;
  recommendedCategories: string[];
  credit: string;
}

/**
 * Built-in, locally hosted MP3 tracks (96kbps stereo, smooth fade-in/out) — one dedicated
 * expressive studio recording per gift occasion, playing natively on envelope open with zero ads.
 *
 * Music: Kevin MacLeod (https://incompetech.com) — Licensed under Creative Commons: By Attribution 4.0
 * https://creativecommons.org/licenses/by/4.0/
 */
export const AUDIO_LIBRARY: AudioTrack[] = [
  {
    id: "newyear-celebration",
    titleAr: "بهجة العام الجديد",
    moodAr: "احتفالي ومبهج لبداية سنة جديدة",
    durationSec: 75,
    src: "/audio/newyear-celebration.mp3",
    recommendedCategories: ["newyear"],
    credit: "Celebration — Kevin MacLeod (incompetech.com), CC BY 4.0",
  },
  {
    id: "crimson-romance",
    titleAr: "بيانو رومانسي دافئ",
    moodAr: "عاطفي وهادئ للحب والكابلز",
    durationSec: 75,
    src: "/audio/crimson-romance.mp3",
    recommendedCategories: ["couples"],
    credit: "There is Romance — Kevin MacLeod (incompetech.com), CC BY 4.0",
  },
  {
    id: "lavender-lovesong",
    titleAr: "أغنية تحت النجوم",
    moodAr: "حالم وناعم للخطوبة والذكرى السنوية",
    durationSec: 75,
    src: "/audio/lavender-lovesong.mp3",
    recommendedCategories: ["couples"],
    credit: "Love Song — Kevin MacLeod (incompetech.com), CC BY 4.0",
  },
  {
    id: "birthday-carefree",
    titleAr: "فرحة عيد الميلاد",
    moodAr: "مشرق ومبهج للاحتفال والضحك",
    durationSec: 75,
    src: "/audio/birthday-carefree.mp3",
    recommendedCategories: ["birthday", "graduation"],
    credit: "Carefree — Kevin MacLeod (incompetech.com), CC BY 4.0",
  },
  {
    id: "friends-porch",
    titleAr: "ذكريات الصحاب",
    moodAr: "جيتار دافئ للصداقة والتخرّج",
    durationSec: 75,
    src: "/audio/friends-porch.mp3",
    recommendedCategories: ["friends", "graduation"],
    credit: "Porch Swing Days (slower) — Kevin MacLeod (incompetech.com), CC BY 4.0",
  },
  {
    id: "parents-heartwarming",
    titleAr: "دفء وامتنان",
    moodAr: "حنون ومؤثر للأم والأب",
    durationSec: 72,
    src: "/audio/parents-heartwarming.mp3",
    recommendedCategories: ["parents"],
    credit: "Heartwarming — Kevin MacLeod (incompetech.com), CC BY 4.0",
  },
  {
    id: "apology-touching",
    titleAr: "كلمة من القلب",
    moodAr: "هادئ وصادق للاعتذار والمصالحة",
    durationSec: 75,
    src: "/audio/apology-touching.mp3",
    recommendedCategories: ["apology"],
    credit: "Touching Moments Four - Melody — Kevin MacLeod (incompetech.com), CC BY 4.0",
  },
  {
    id: "baby-musicbox",
    titleAr: "صندوق موسيقى للصغير",
    moodAr: "تهويدة ناعمة لاستقبال المولود الجديد",
    durationSec: 64,
    src: "/audio/baby-musicbox.mp3",
    recommendedCategories: ["baby"],
    credit: "Music Box Theme — Kevin MacLeod (incompetech.com), CC BY 4.0",
  },
];

// Backwards-compatibility aliases for gifts created with earlier track IDs
const LEGACY_AUDIO_ALIASES: Record<string, string> = {
  "warm-piano": "crimson-romance",
  "oud-breeze": "parents-heartwarming",
  "lavender-musicbox": "baby-musicbox",
  "birthday-joy": "birthday-carefree",
  "friends-guitar": "friends-porch",
  "soft-horizon": "apology-touching",
};

export function getAudioTrackById(id: string | null | undefined): AudioTrack | undefined {
  if (!id) return undefined;
  const resolvedId = LEGACY_AUDIO_ALIASES[id] ?? id;
  return AUDIO_LIBRARY.find((track) => track.id === resolvedId);
}
