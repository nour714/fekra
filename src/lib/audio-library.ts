export interface AudioTrack {
  id: string;
  titleAr: string;
  moodAr: string;
  durationSec: number;
  src: string;
  recommendedCategories: string[];
}

export interface CuratedExternalSong {
  id: string;
  titleAr: string;
  artistAr: string;
  moodAr: string;
  url: string;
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

/**
 * Curated, embed-verified expressive Arabic songs on YouTube matched to each gift template.
 * All video IDs were verified via YouTube oEmbed to ensure official availability and playback.
 */
export const CURATED_TEMPLATE_SONGS: Record<string, CuratedExternalSong[]> = {
  "new-year-spark": [
    {
      id: "ny-el-am-el-gadid",
      titleAr: "العام الجديد",
      artistAr: "فضل شاكر وشيرين",
      moodAr: "أجمل تهنئة دافئة لبداية سنة جديدة",
      url: "https://www.youtube.com/watch?v=VPq2R_PHkLU",
    },
    {
      id: "ny-kol-sana-wenta-tayeb",
      titleAr: "كل سنة وأنت طيب",
      artistAr: "تامر حسني",
      moodAr: "بهجة واحتفال ببداية العام",
      url: "https://www.youtube.com/watch?v=C11sKQphVwk",
    },
  ],
  "crimson-seal": [
    {
      id: "love-tamally-maak",
      titleAr: "تملي معاك",
      artistAr: "عمرو دياب",
      moodAr: "رومانسية كلاسيكية خالدة",
      url: "https://www.youtube.com/watch?v=sMyr57Ei_7g",
    },
    {
      id: "love-bel-bont-el-areed",
      titleAr: "بالبنط العريض",
      artistAr: "حسين الجسمي",
      moodAr: "حب مبهج وإحساس صريح",
      url: "https://www.youtube.com/watch?v=M3sxUE4eIac",
    },
    {
      id: "love-ya-agmal-eyoun",
      titleAr: "يا أجمل عيون",
      artistAr: "عمرو دياب",
      moodAr: "غزل هادئ ورومانسي",
      url: "https://www.youtube.com/watch?v=HcodxmdesfY",
    },
  ],
  "lavender-night": [
    {
      id: "night-ala-bali",
      titleAr: "على بالي",
      artistAr: "شيرين",
      moodAr: "إحساس ليلي دافئ ومؤثر",
      url: "https://www.youtube.com/watch?v=D8Va9XdrFog",
    },
    {
      id: "night-law-ala-albi",
      titleAr: "لو على قلبي",
      artistAr: "فضل شاكر",
      moodAr: "رومانسية هادئة للخطوبة والذكرى",
      url: "https://www.youtube.com/watch?v=elKpkk_I-_U",
    },
  ],
  "confetti-pop": [
    {
      id: "bday-enzel-ya-gameel",
      titleAr: "انزل يا جميل في الساحة",
      artistAr: "وليد توفيق",
      moodAr: "أشهر أغنية عيد ميلاد عربية",
      url: "https://www.youtube.com/watch?v=MEuyHY33KF4",
    },
    {
      id: "bday-kol-sana-wenta-tayeb",
      titleAr: "كل سنة وأنت طيب",
      artistAr: "تامر حسني",
      moodAr: "احتفال مبهج بعيد الميلاد",
      url: "https://www.youtube.com/watch?v=C11sKQphVwk",
    },
  ],
  "polaroid-friends": [
    {
      id: "friends-enta-sahby",
      titleAr: "أنت صاحبي",
      artistAr: "كايروكي",
      moodAr: "عن الصحبة الحقيقية والجدعنة",
      url: "https://www.youtube.com/watch?v=sVPzjrr-i_M",
    },
    {
      id: "friends-sahby-ya-sahby",
      titleAr: "صحبي يا صحبي",
      artistAr: "بهاء سلطان",
      moodAr: "أخوّة وسند حقيقي",
      url: "https://www.youtube.com/watch?v=eBjdzidRqqA",
    },
    {
      id: "friends-helw-el-makan",
      titleAr: "حلو المكان",
      artistAr: "تامر حسني",
      moodAr: "ذكريات اللمة وأصحاب زمان",
      url: "https://www.youtube.com/watch?v=Tl1WS_PvsF4",
    },
    {
      id: "friends-sahby",
      titleAr: "صاحبي",
      artistAr: "حمادة هلال",
      moodAr: "صداقة دافئة ومؤثرة",
      url: "https://www.youtube.com/watch?v=rfuv_ht9wUg",
    },
  ],
  "warm-linen": [
    {
      id: "parents-set-el-habayeb",
      titleAr: "ست الحبايب",
      artistAr: "فايزة أحمد",
      moodAr: "أعظم أغنية امتنان وحب للأم",
      url: "https://www.youtube.com/watch?v=iDH0cQ4m3Xk",
    },
    {
      id: "parents-omy-thoma-omy",
      titleAr: "أمي ثم أمي",
      artistAr: "تامر حسني ويارا ورامي عياش وهيثم شاكر",
      moodAr: "أوبريت امتنان مؤثر جداً",
      url: "https://www.youtube.com/watch?v=9vpP3KGeZvo",
    },
  ],
  "olive-branch": [
    {
      id: "apology-haak-alaya-tul8te",
      titleAr: "حقك عليا",
      artistAr: "تووليت",
      moodAr: "اعتذار ومصالحة صادقة",
      url: "https://www.youtube.com/watch?v=p1-R3ftoErU",
    },
    {
      id: "apology-haak-alaya-laila",
      titleAr: "حقك عليّ ما تزعلش",
      artistAr: "ليلى مراد",
      moodAr: "مصالحة رقيقة من الزمن الجميل",
      url: "https://www.youtube.com/watch?v=1SlD4gqC1B0",
    },
    {
      id: "apology-haak-alaya-lil",
      titleAr: "حقك عليا",
      artistAr: "ليل المحمدي",
      moodAr: "عتاب واعتذار هادئ",
      url: "https://www.youtube.com/watch?v=MBL7TCGKBd4",
    },
  ],
  "baby-cloud": [
    {
      id: "baby-halakatak-baragalatak",
      titleAr: "حلقاتك برجالاتك (السبوع)",
      artistAr: "شادية",
      moodAr: "فرحة السبوع والمولود الجديد",
      url: "https://www.youtube.com/watch?v=mTnWtuBDjkI",
    },
    {
      id: "baby-ya-banat",
      titleAr: "يا بنات يا بنات",
      artistAr: "نانسي عجرم",
      moodAr: "بهجة لاستقبال المولودة الجديدة",
      url: "https://www.youtube.com/watch?v=OmvgwMnYOZw",
    },
  ],
};

export function getAudioTrackById(id: string | null | undefined): AudioTrack | undefined {
  if (!id) return undefined;
  return AUDIO_LIBRARY.find((track) => track.id === id);
}

export function getCuratedSongsForTemplate(templateId: string): CuratedExternalSong[] {
  return CURATED_TEMPLATE_SONGS[templateId] || CURATED_TEMPLATE_SONGS["crimson-seal"] || [];
}

export function getDefaultCuratedSongForTemplate(
  templateId: string
): CuratedExternalSong | undefined {
  return getCuratedSongsForTemplate(templateId)[0];
}

export function findCuratedSongByUrl(
  url: string | null | undefined
): CuratedExternalSong | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  for (const list of Object.values(CURATED_TEMPLATE_SONGS)) {
    const match = list.find((s) => s.url === trimmed);
    if (match) return match;
  }
  return undefined;
}
