import { getAudioTrackById } from "./audio-library";
import type { RecipientGiftView } from "./db/types";
import { safeExternalUrl } from "./security";

function svgDataCard(bg1: string, bg2: string, accent: string, title: string, subtitle: string, glyph: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="480" fill="url(#g)"/>
  <circle cx="540" cy="80" r="120" fill="${accent}" opacity="0.16"/>
  <circle cx="100" cy="400" r="150" fill="${accent}" opacity="0.12"/>
  <rect x="28" y="28" width="584" height="424" rx="22" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
  <text x="320" y="195" text-anchor="middle" font-size="78" fill="${accent}">${glyph}</text>
  <text x="320" y="278" text-anchor="middle" font-family="Georgia, serif" font-size="34" font-weight="bold" fill="#FFFFFF" opacity="0.96">${title}</text>
  <text x="320" y="328" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" fill="#FFFFFF" opacity="0.78">${subtitle}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function lightSvgDataCard(bg1: string, bg2: string, accent: string, ink: string, title: string, subtitle: string, glyph: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="480" fill="url(#g)"/>
  <circle cx="530" cy="95" r="110" fill="${accent}" opacity="0.18"/>
  <circle cx="110" cy="395" r="130" fill="${accent}" opacity="0.12"/>
  <rect x="28" y="28" width="584" height="424" rx="22" fill="none" stroke="${accent}" stroke-opacity="0.32" stroke-width="2"/>
  <text x="320" y="195" text-anchor="middle" font-size="78" fill="${accent}">${glyph}</text>
  <text x="320" y="278" text-anchor="middle" font-family="Georgia, serif" font-size="34" font-weight="bold" fill="${ink}">${title}</text>
  <text x="320" y="328" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" fill="${ink}" opacity="0.75">${subtitle}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEMO_GIFTS: Record<string, RecipientGiftView> = {
  "crimson-seal": {
    id: "demo-crimson-seal",
    publicToken: "demo-crimson-seal",
    templateId: "crimson-seal",
    senderGender: "male",
    recipientGender: "female",
    senderName: "عمر",
    recipientName: "مريم",
    songRef: "warm-piano",
    songUrl: getAudioTrackById("warm-piano")?.src ?? null,
    songTitle: getAudioTrackById("warm-piano")?.titleAr ?? null,
    voiceNoteUrl: null,
    scratchImageUrl: null,
    isDemo: true,
    photos: [
      {
        id: "p1",
        url: svgDataCard("#4C1223", "#230810", "#D9B16C", "أول قهوة سوا", "شتاء الزمالك — 2024", "☕"),
        caption: "أول مرة قعدنا نتكلم ومش حاسين بالوقت",
        revealChar: "ب",
      },
      {
        id: "p2",
        url: svgDataCard("#5A1629", "#1E070D", "#E3C184", "غروب النيل", "أحلى تمشية", "🌙"),
        caption: "الضحكة اللي خطفت قلبي من يومها",
        revealChar: "ح",
      },
      {
        id: "p3",
        url: svgDataCard("#3F0E1D", "#19060B", "#D9B16C", "يوم خطوبتنا", "أجمل بداية", "💍"),
        caption: "كل العيلة كانت فرحانة بس فرحتي كانت ضعفين",
        revealChar: "ب",
      },
      {
        id: "p4",
        url: svgDataCard("#631A2D", "#260911", "#F2D59B", "دايماً معاً", "وكل السنين الجاية", "❤"),
        caption: "وعد نكمّل كل الذكريات الجاية سوا",
        revealChar: "ك",
      },
    ],
    payload: {
      letterTitle: "إلى أجمل صدفة في عمري",
      letterBody:
        "يا مريم، من أول يوم دخلتي فيه حياتي وأنا حاسس إن الدنيا بقى ليها طعم ولون تاني. كل تفصيلة صغيرة بتعمليها، كل ضحكة وكل كلمة تطمنيني بيها في يوم صعب، بتفكرني دايماً إني محظوظ بوجودك. عملتلك المساحة الصغيرة دي عشان تبقى دايماً معاكي وقت ما تحبي تفتكري قد إيه إنتِ غالية عندي.",
      counterEnabled: true,
      counterLabel: "منذ أول يوم بدأنا فيه حكايتنا",
      counterDate: "2024-02-14T19:00:00.000Z",
      revealWord: "بحبك",
      scratchEnabled: true,
      scratchTitle: "اكشطي المفاجأة",
      scratchText: "عشا رومانسي محجوز باسمك يوم الجمعة الجاية الساعة 8 🕯️✨",
      finalEnabled: true,
      finalTitle: "رسالة أخيرة",
      finalMessage: "مهما عدّت السنين وتغيّرت الأيام، هتفضلي بيتي وأماني وأصدق حب عرفته في حياتي.",
      reasons: [
        "ضحكتك اللي بتنوّر أي مكان",
        "إنك بتفهميني من نظرة عين",
        "قلبك الطيب مع كل الناس",
        "صبرك ودعمك وقت ما أتعب",
        "إنك بتحولي الأيام العادية لذكريات",
        "تفاصيلك الصغيرة اللي مش بتفوتك",
        "خوفك عليّا وحبك الصادق",
        "إن كل خطوة في المستقبل أحلى بيكي",
      ],
      externalSongUrl: safeExternalUrl("https://open.spotify.com"),
      showViralFooter: true,
      photos: [],
    },
  },
  "lavender-night": {
    id: "demo-lavender-night",
    publicToken: "demo-lavender-night",
    templateId: "lavender-night",
    senderGender: "female",
    recipientGender: "male",
    senderName: "سلمى",
    recipientName: "يوسف",
    songRef: "lavender-musicbox",
    songUrl: getAudioTrackById("lavender-musicbox")?.src ?? null,
    songTitle: getAudioTrackById("lavender-musicbox")?.titleAr ?? null,
    voiceNoteUrl: null,
    scratchImageUrl: null,
    isDemo: true,
    photos: [
      { id: "p1", url: svgDataCard("#2F2863", "#121329", "#C5A8F5", "ليل إسكندرية", "بحر وهدوء", "🌊"), caption: "الكلام ما بيخلصش وأنت جنبي", revealChar: "س" },
      { id: "p2", url: svgDataCard("#3B3375", "#171834", "#D8C6FF", "تحت النجوم", "وعد جديد", "✨"), caption: "كل حلم حكيناه سوا بقى أقرب", revealChar: "و" },
      { id: "p3", url: svgDataCard("#24204F", "#0F1024", "#C5A8F5", "بيتي وأماني", "إلى الأبد", "🌙"), caption: "شكراً إنك سندي الأول دايماً", revealChar: "ا" },
    ],
    payload: {
      letterTitle: "تحت نفس السماء",
      letterBody:
        "يوسف، عملتلك الصفحة دي عشان كل ما توحشني أحاديثنا الطويلة بالليل تفتحها وتفتكر قد إيه وجودك بيريّح قلبي. شكراً على هدوئك وثقتك فيّا وفي أحلامنا.",
      counterEnabled: true,
      counterLabel: "وقتنا سوا تحت نفس السماء",
      counterDate: "2023-09-10T21:00:00.000Z",
      revealWord: "سوا",
      scratchEnabled: true,
      scratchTitle: "اكشط المفاجأة",
      scratchText: "مجهّزة لك سهرة سينما بيتية بكل أفلامك المفضلة والبوب كورن ✨",
      finalEnabled: true,
      finalTitle: "رسالة أخيرة",
      finalMessage: "كل نجمة في السماء بتفكرني إني أختارك تاني وتالت من أول وجديد.",
      reasons: ["هدوءك اللي بيريّحني", "سندك الحقيقي ليا", "ضحكنا على أبسط الحاجات", "إنك أصدق شخص عرفته"],
      showViralFooter: true,
      photos: [],
    },
  },
  "confetti-pop": {
    id: "demo-confetti-pop",
    publicToken: "demo-confetti-pop",
    templateId: "confetti-pop",
    senderGender: "female",
    recipientGender: "female",
    senderName: "نور",
    recipientName: "هنا",
    songRef: "birthday-joy",
    songUrl: getAudioTrackById("birthday-joy")?.src ?? null,
    songTitle: getAudioTrackById("birthday-joy")?.titleAr ?? null,
    voiceNoteUrl: null,
    scratchImageUrl: null,
    isDemo: true,
    photos: [
      { id: "p1", url: lightSvgDataCard("#FFE4C7", "#FFD2DA", "#C93D52", "#2A1812", "أحلى عيد ميلاد", "سنة جديدة مليانة فرح", "🎂"), caption: "تستاهلي أحلى سنة في حياتك", revealChar: "ف" },
      { id: "p2", url: lightSvgDataCard("#FFF1C9", "#FFE0D1", "#D1493B", "#2A1812", "ضحكتنا سوا", "أجمل طاقة إيجابية", "🎉"), caption: "كل تجمع بيكون أحلى بيكي", revealChar: "ر" },
      { id: "p3", url: lightSvgDataCard("#FFE5EC", "#FFF3D9", "#C93D52", "#2A1812", "تحقيق الأحلام", "الجاي أحلى", "🎈"), caption: "ربنا يحقق كل أمنية في قلبك", revealChar: "ح" },
      { id: "p4", url: lightSvgDataCard("#FFEAD6", "#FFD7E2", "#D1493B", "#2A1812", "دايماً منوّرة", "كل سنة وإنتِ بخير", "✨"), caption: "هتفضلي أقرب أخت وصاحبة", revealChar: "ة" },
    ],
    payload: {
      letterTitle: "كل سنة وإنتِ بهجة الدنيا!",
      letterBody:
        "يا هنا، كل سنة وإنتِ طيبة وبألف صحة وسعادة! السنة اللي فاتت كانت مليانة ضحك ومواقف حلوة بسببك، وأتمنى السنة الجديدة تجيبلك أضعاف الفرحة والنجاح والراحة اللي بتديها لكل الناس حواليكي.",
      counterEnabled: true,
      counterLabel: "من يوم ما نوّرتي الدنيا",
      counterDate: "2001-05-12T00:00:00.000Z",
      revealWord: "فرحة",
      scratchEnabled: true,
      scratchTitle: "هدية عيد ميلادك",
      scratchText: "عزومة برانش + كيكتك المفضلة عليّا في الويك إند الجاي 🎁🍰",
      finalEnabled: true,
      finalTitle: "أمنيتي لكِ",
      finalMessage: "تبقى سنتك الجديدة كلها خطوات نجاح، ضحك من القلب، وناس بتقدّر طيبتك دايماً!",
      reasons: ["طاقتك اللي بتعدّي الكل بالفرحة", "قلبك الأبيض وذوقك العالي", "وقفتك جنبي في كل لحظة", "إنك دايماً بتعرفي تضحكيني"],
      showViralFooter: true,
      photos: [],
    },
  },
  "polaroid-friends": {
    id: "demo-polaroid-friends",
    publicToken: "demo-polaroid-friends",
    templateId: "polaroid-friends",
    senderGender: "male",
    recipientGender: "male",
    senderName: "كريم",
    recipientName: "أحمد",
    songRef: "friends-guitar",
    songUrl: getAudioTrackById("friends-guitar")?.src ?? null,
    songTitle: getAudioTrackById("friends-guitar")?.titleAr ?? null,
    voiceNoteUrl: null,
    scratchImageUrl: null,
    isDemo: true,
    photos: [
      { id: "p1", url: lightSvgDataCard("#E8ECE0", "#D9DFCE", "#3D5B45", "#1F261E", "أيام الجامعة", "قهوة بين المحاضرات", "📚"), caption: "لسه فاكر الساندوتش المشترك قبل الامتحان", revealChar: "أ" },
      { id: "p2", url: lightSvgDataCard("#EFECE1", "#DFD9C5", "#486B51", "#1F261E", "سفرية دهب", "أجمل 4 أيام", "🏕️"), caption: "الضحك اللي مابيطّلعش غير مع الصحاب الجدعان", revealChar: "خ" },
      { id: "p3", url: lightSvgDataCard("#E3E9DF", "#D7DFD1", "#3D5B45", "#1F261E", "أخويا بجد", "دايماً في الضهر", "🤝"), caption: "مبروك التخرّج يا بطل — الخطوة الجاية أكبر", revealChar: "و" },
      { id: "p4", url: lightSvgDataCard("#F0EDE2", "#E2DCC8", "#486B51", "#1F261E", "مكملين سوا", "مهما شغلتنا الدنيا", "☕"), caption: "الصحبة اللي بتكبر مع السنين", revealChar: "ة" },
    ],
    payload: {
      letterTitle: "لصاحبي وأخويا الجدع",
      letterBody:
        "يا أحمد، الدنيا بتجري والناس بتتغير، بس في صحاب بيقفوا ثابتين زي الجبل — وإنت منهم. مبروك على كل خطوة وصلت لها بتعبك، ومتأكد إن لسه أجمل إنجازاتك قدامك.",
      counterEnabled: true,
      counterLabel: "عُمر صداقتنا الحقيقية",
      counterDate: "2019-10-01T08:00:00.000Z",
      revealWord: "أخوة",
      scratchEnabled: true,
      scratchTitle: "كارت الجدعنة",
      scratchText: "عزومتك على أحلى قعدة قهوة وحلاوة التخرج محجوزة باسمي ☕🎓",
      finalEnabled: true,
      finalTitle: "كلمة أخيرة",
      finalMessage: "ربنا يوفقك في كل خطوة ويفضل ضهرنا في ضهر بعض طول العمر يا صاحبي.",
      reasons: ["جدعنتك اللي مش بتحتاج تطلبها", "ضحكنا في أسخف المواقف", "إنك بتقول الحق حتى لو صعب", "الثقة اللي بينا من سنين"],
      showViralFooter: true,
      photos: [],
    },
  },
  "warm-linen": {
    id: "demo-warm-linen",
    publicToken: "demo-warm-linen",
    templateId: "warm-linen",
    senderGender: "female",
    recipientGender: "female",
    senderName: "أولادك",
    recipientName: "ماما",
    songRef: "oud-breeze",
    songUrl: getAudioTrackById("oud-breeze")?.src ?? null,
    songTitle: getAudioTrackById("oud-breeze")?.titleAr ?? null,
    voiceNoteUrl: null,
    scratchImageUrl: null,
    isDemo: true,
    photos: [
      { id: "p1", url: lightSvgDataCard("#F5ECDF", "#E8DAC5", "#7D5229", "#2C221B", "دعواتك لنا", "بركة البيت كله", "🌿"), caption: "كل خير في حياتنا بدعوة منك", revealChar: "ش" },
      { id: "p2", url: lightSvgDataCard("#F2E7D8", "#E5D3BC", "#8C5D31", "#2C221B", "تعبك وصبرك", "دين لا يُردّ", "🤍"), caption: "عمرك ما اشتكيتي ودايماً بتضحكي لنا", revealChar: "ك" },
      { id: "p3", url: lightSvgDataCard("#F7EFE3", "#EBDEC9", "#7D5229", "#2C221B", "حضن الأمان", "أحنّ قلب في الدنيا", "☀"), caption: "البيت بينوّر بصوتك وبس", revealChar: "ر" },
      { id: "p4", url: lightSvgDataCard("#EFE4D4", "#E2D1B8", "#8C5D31", "#2C221B", "ربنا يحفظك", "لنا طول العمر", "💐"), caption: "كل سنة وإنتِ ست الكل", revealChar: "ا" },
    ],
    payload: {
      letterTitle: "إلى أغلى إنسانة في حياتنا",
      letterBody:
        "يا ست الكل، مفيش كلام في الدنيا يكفي حقك ولا تعبك معانا سنين طويلة. كل نجاح وصلنا له وكل يوم هادئ بنعيشه أصله دعاكي ووقفتك ورانا. عملنالك الصفحة البسيطة دي عشان كل ما تحبي تقري قد إيه بنحبك وبنقدّرك، تلاقي كلامنا محفوظ لك دايماً.",
      counterEnabled: false,
      counterLabel: "",
      revealWord: "شكراً",
      scratchEnabled: true,
      scratchTitle: "هديتك النهاردة",
      scratchText: "يوم راحة كامل من كل شغل البيت + غدوة برّة من اختيارك 💐",
      finalEnabled: true,
      finalTitle: "دعوتنا لكِ",
      finalMessage: "ربنا يمتعك بالصحة والعافية ويبارك لنا في عمرك ويديمك سند وفرحة لقلوبنا دايماً.",
      reasons: ["دعواتك الصادقة قبل أي خطوة", "حنيتك اللي بتشيل كل تعبنا", "صبرك وكرمك مع الكل", "ريحتك وضحكتك في البيت"],
      showViralFooter: true,
      photos: [],
    },
  },
  "olive-branch": {
    id: "demo-olive-branch",
    publicToken: "demo-olive-branch",
    templateId: "olive-branch",
    senderGender: "male",
    recipientGender: "female",
    senderName: "طارق",
    recipientName: "ليلى",
    songRef: "soft-horizon",
    songUrl: getAudioTrackById("soft-horizon")?.src ?? null,
    songTitle: getAudioTrackById("soft-horizon")?.titleAr ?? null,
    voiceNoteUrl: null,
    scratchImageUrl: null,
    isDemo: true,
    photos: [
      { id: "p1", url: lightSvgDataCard("#E3ECF2", "#D3DFE9", "#355C7D", "#1B2A36", "بهدوء وصدق", "أعتذر عن خطئي", "🕊️"), caption: "زعلك عمره ما كان هيّن عندي", revealChar: "آ" },
      { id: "p2", url: lightSvgDataCard("#E9F0F5", "#DAE5ED", "#466E8F", "#1B2A36", "صفحة جديدة", "أصفى وأهدى", "🌿"), caption: "اللي بيننا يستاهل فرصة أهدى", revealChar: "س" },
      { id: "p3", url: lightSvgDataCard("#DFE8F0", "#CFDCE6", "#355C7D", "#1B2A36", "مستنيك", "لما تحبي نتكلم", "🤍"), caption: "من غير أي ضغط — وقتك يهمني", revealChar: "ف" },
    ],
    payload: {
      letterTitle: "كلمة من القلب بهدوء",
      letterBody:
        "يا ليلى، خدت وقتي عشان أراجع نفسي بهدوء وأعترف إني غلطت في طريقة كلامي. مش بكتبلك عشان أبرر، بكتبلك عشان أقولك إني آسف بجد ومقدّر زعلك ومش حابب يكون بيننا أي جفاء. خدي وقتك تماماً وأنا جاهز أسمعك أول ما تحبي.",
      counterEnabled: true,
      counterLabel: "من يوم ما وحشتني ضحكتك الصافية",
      counterDate: "2026-12-20T18:00:00.000Z",
      revealWord: "آسف",
      scratchEnabled: true,
      scratchTitle: "وعد مني",
      scratchText: "وعد صادق: هسمعك للآخر بهدوء ومش هسيب سوء الفهم يكبر تاني 🤍",
      finalEnabled: true,
      finalTitle: "آخر كلمة",
      finalMessage: "غلاوتك عندي أكبر بكتير من أي خلاف عابر.",
      reasons: ["لأنك تستاهلي معاملة أهدى وأحنّ", "لأن ثقتك غالية عندي", "لأني فعلاً بتعلم من غلطتي"],
      showViralFooter: true,
      photos: [],
    },
  },
  "baby-cloud": {
    id: "demo-baby-cloud",
    publicToken: "demo-baby-cloud",
    templateId: "baby-cloud",
    senderGender: "neutral",
    recipientGender: "plural",
    senderName: "ماما وبابا",
    recipientName: "العائلة الغالية",
    songRef: "lavender-musicbox",
    songUrl: getAudioTrackById("lavender-musicbox")?.src ?? null,
    songTitle: getAudioTrackById("lavender-musicbox")?.titleAr ?? null,
    voiceNoteUrl: null,
    scratchImageUrl: null,
    isDemo: true,
    photos: [
      { id: "p1", url: lightSvgDataCard("#E6F1FA", "#FDF2F5", "#4B799E", "#22303F", "أهلاً يا زين", "نوّرت دنيتنا", "☁️"), caption: "أول لحظة شفنا فيها عيونك", revealChar: "ن" },
      { id: "p2", url: lightSvgDataCard("#EDF5FB", "#F6EEF4", "#638EB0", "#22303F", "خطوات صغيرة", "وأحلام كبيرة", "⭐"), caption: "ربنا يحفظك ويبارك لنا فيك", revealChar: "و" },
      { id: "p3", url: lightSvgDataCard("#E4EFF8", "#FAF1F4", "#4B799E", "#22303F", "دعوة من القلب", "حياة مليانة خير", "🤍"), caption: "فرحتنا بيك مالهاش حدود", revealChar: "ر" },
    ],
    payload: {
      letterTitle: "أجمل خبر في حياتنا",
      letterBody:
        "بكل فرحة وحمد لله، بنشارككم لحظة وصول صغيرنا «زين» بالسلامة. ربنا يجعله من الصالحين ويملى بيتنا وبيوتكم خير وسعادة دايماً. شكراً لكل دعوة وكل كلمة حلوة وصلتنا منكم.",
      counterEnabled: true,
      counterLabel: "عُمر صغيرنا منذ لحظة قدومه",
      counterDate: "2026-12-10T06:30:00.000Z",
      revealWord: "نور",
      scratchEnabled: true,
      scratchTitle: "اكشطوا تفاصيل الوصول",
      scratchText: "زين وصل بالسلامة يوم 10 ديسمبر الساعة 6:30 صباحاً ☁️💙",
      finalEnabled: true,
      finalTitle: "دعوتنا لصغيرنا",
      finalMessage: "اللهم احفظه بحفظك واكتب له أياماً كلها نور وصحة وطمأنينة.",
      reasons: ["أول بكاء ملأ القلب فرحة", "راحة صوت نفسه وهو نايم", "فرحة العيلة كلها بوصوله"],
      showViralFooter: true,
      photos: [],
    },
  },
};
