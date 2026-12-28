export type TemplateCategory =
  | "newyear"
  | "couples"
  | "birthday"
  | "friends"
  | "parents"
  | "graduation"
  | "apology"
  | "baby";

export type ParticleStyle = "hearts" | "stars" | "confetti" | "petals" | "sparkles" | "clouds" | "fireworks";

export interface TemplateThemeTokens {
  mode: "dark" | "light";
  bg: string;
  bgSecondary: string;
  surface: string;
  surfaceBorder: string;
  text: string;
  textMuted: string;
  accent: string;
  accentText: string;
  sealColor: string;
  sealRim: string;
  envelopeBody: string;
  envelopeFlap: string;
  paperBg: string;
  paperText: string;
  particleStyle: ParticleStyle;
  gradientBackdrop: string;
}

export interface TemplateDefinition {
  id: string;
  slug: string;
  category: TemplateCategory;
  categoryLabelAr: string;
  nameAr: string;
  taglineAr: string;
  descriptionAr: string;
  coverImage: string;
  coverAltAr: string;
  recommendedAudioId: string;
  defaultRevealWord: string;
  theme: TemplateThemeTokens;
  defaultCounterLabel: string;
  defaultScratchText: string;
  defaultFinalMessage: string;
  sampleReasons: string[];
  sortOrder: number;
}

export const CATEGORY_LABELS: Record<TemplateCategory | "all", string> = {
  all: "الكل",
  newyear: "رأس السنة",
  couples: "حب وكابلز",
  birthday: "عيد ميلاد",
  friends: "أصدقاء",
  parents: "الأم والأب",
  graduation: "تخرّج",
  apology: "اعتذار",
  baby: "مولود جديد",
};

export const TEMPLATES: TemplateDefinition[] = [
  {
    id: "new-year-spark",
    slug: "new-year-spark",
    category: "newyear",
    categoryLabelAr: "رأس السنة",
    nameAr: "ليلة العام الجديد",
    taglineAr: "كحلي منتصف الليل وذهب شامبانيا وبريق ألعاب نارية",
    descriptionAr: "قالب احتفالي فاخر لرأس السنة بعدّاد حي لمنتصف الليل، كبسولة زمنية تفتح الساعة 12، كارت خدش لأمنية العام الجديد، وشرارات ذهبية.",
    coverImage: "/templates/new-year-spark.webp",
    coverAltAr: "ظرف قطني كريمي بختم شمعي ياقوتي وذهبي فوق مخمل كحلي ليلي مع غصن صنوبر ونجوم ذهبية وشرارة رأس السنة",
    recommendedAudioId: "newyear-celebration",
    defaultRevealWord: "٢٠٢٧",
    defaultCounterLabel: "العدّ التنازلي لبداية عامنا الجديد",
    defaultScratchText: "أمنيتي ليك في العام الجديد: سنة كلها جبر خاطر ونجاح وسفرة حلوة سوا ✨🥂",
    defaultFinalMessage: "كل سنة وأنتِ/أنتَ بألف خير — يا رب تكون السنة الجديدة بداية لأجمل أيام حياتك وتتحقق فيها كل أحلامك.",
    sampleReasons: [
      "لأن وجودك خلّى السنة اللي فاتت أهون وأجمل بكتير",
      "على كل ضحكة وموقف حلو جمعنا خلال السنة",
      "لأني متأكد إن العام الجديد هيكون مليان خير ليك",
      "عشان نبدأ صفحة جديدة سوا بطاقة وأمل وحب",
      "على كل مرة وقفت فيها جنبي وشجّعتني أكمل",
    ],
    theme: {
      mode: "dark",
      bg: "#070E1D",
      bgSecondary: "#0D182D",
      surface: "#11203A",
      surfaceBorder: "#7B612F",
      text: "#FDF8EE",
      textMuted: "#E4D7BB",
      accent: "#F0CC76",
      accentText: "#140F06",
      sealColor: "#9F1930",
      sealRim: "#F3D37E",
      envelopeBody: "#F7EFE0",
      envelopeFlap: "#FCF7EC",
      paperBg: "#FCF6E9",
      paperText: "#231A13",
      particleStyle: "fireworks",
      gradientBackdrop:
        "radial-gradient(ellipse 90% 60% at 50% 0%, #1F2B47 0%, #0B1528 52%, #050A14 100%)",
    },
    sortOrder: 0,
  },
  {
    id: "crimson-seal",
    slug: "crimson-seal",
    category: "couples",
    categoryLabelAr: "حب وكابلز",
    nameAr: "ختم القُرمزي",
    taglineAr: "أحمر مخملي وختم شمعي ذهبي",
    descriptionAr: "تجربة رومانسية كلاسيكية بظرف مختوم بالشمع، عداد علاقة حي، معرض صور بحروف كشف، و100 سبب.",
    coverImage: "/templates/crimson-seal.webp",
    coverAltAr: "ظرف قطني كريمي بختم شمعي أحمر قرمزي فوق مخمل داكن وبتلات ورد",
    recommendedAudioId: "crimson-romance",
    defaultRevealWord: "بحبك",
    defaultCounterLabel: "منذ أول يوم بدأنا فيه حكايتنا",
    defaultScratchText: "أوعدك بعشا رومانسي في مكاننا المفضّل الأسبوع الجاي 🕯️",
    defaultFinalMessage: "مهما عدّت السنين، هتفضلي أجمل صدفة وأصدق قرار في حياتي.",
    sampleReasons: [
      "ضحكتك اللي بتغيّر مزاج اليوم كله",
      "إنك بتسمعيني قبل ما أخلص كلامي",
      "تفاصيلك الصغيرة اللي مش بتفوتك",
      "دعمك الهادئ في أصعب الأيام",
      "إن وجودك بيخلي البيت بيت فعلاً",
    ],
    theme: {
      mode: "dark",
      bg: "#1D090F",
      bgSecondary: "#2B0D16",
      surface: "#34101B",
      surfaceBorder: "#642638",
      text: "#FDF6F0",
      textMuted: "#E4C8CF",
      accent: "#C89B54",
      accentText: "#1D090F",
      sealColor: "#8E1B31",
      sealRim: "#D9B16C",
      envelopeBody: "#4A1221",
      envelopeFlap: "#5C182A",
      paperBg: "#FBF4E9",
      paperText: "#28141A",
      particleStyle: "hearts",
      gradientBackdrop: "radial-gradient(circle at 20% 20%, #4C1223 0%, #1D090F 58%, #120509 100%)",
    },
    sortOrder: 1,
  },
  {
    id: "lavender-night",
    slug: "lavender-night",
    category: "couples",
    categoryLabelAr: "حب وكابلز",
    nameAr: "سماء اللافندر",
    taglineAr: "كحلي ليلي ونجوم هادئة",
    descriptionAr: "مناسب للخطوبة والذكرى السنوية والرسائل الليلية، بتصميم سماوي حالم مع كبسولة زمنية ورسالة صوتية.",
    coverImage: "/templates/lavender-night.webp",
    coverAltAr: "سماء ليلية كحلية مرصعة بالنجوم الذهبية مع ظرف لافندر ناعم",
    recommendedAudioId: "lavender-lovesong",
    defaultRevealWord: "سوا",
    defaultCounterLabel: "وقتنا سوا تحت نفس السماء",
    defaultScratchText: "احجزلي يوم الجمعة — المفاجأة جاهزة تحت النجوم ✨",
    defaultFinalMessage: "كل نجمة في السماء بتفكرني بإن وجودك نعمة تستاهل الحمد كل يوم.",
    sampleReasons: [
      "هدوءك اللي بيريّح قلبي",
      "أحاديثنا الطويلة بعد نص الليل",
      "ثقتك في أحلامنا الصغيرة والكبيرة",
      "صوتك وأنت بتطمنيني",
    ],
    theme: {
      mode: "dark",
      bg: "#121329",
      bgSecondary: "#1B1E3D",
      surface: "#22254B",
      surfaceBorder: "#414682",
      text: "#F5F3FF",
      textMuted: "#CFCBE8",
      accent: "#C5A8F5",
      accentText: "#121329",
      sealColor: "#6B52A8",
      sealRim: "#E3D4FF",
      envelopeBody: "#2C2E61",
      envelopeFlap: "#3A3C78",
      paperBg: "#F7F4FF",
      paperText: "#1D1B38",
      particleStyle: "stars",
      gradientBackdrop: "radial-gradient(circle at 80% 15%, #37306B 0%, #121329 60%, #0B0C1C 100%)",
    },
    sortOrder: 2,
  },
  {
    id: "confetti-pop",
    slug: "confetti-pop",
    category: "birthday",
    categoryLabelAr: "عيد ميلاد",
    nameAr: "بهجة",
    taglineAr: "كريمي دافئ وقصاصات احتفال",
    descriptionAr: "قالب أعياد الميلاد الحيوي بعدّاد عمر أو عدّ تنازلي لليوم المنتظر، كارت خدش للأمنية، وصور ذكريات.",
    coverImage: "/templates/confetti-pop.webp",
    coverAltAr: "تصميم احتفالي لعيد الميلاد بشرائط مرجانية وقصاصات ذهبية وشمعة احتفال",
    recommendedAudioId: "birthday-carefree",
    defaultRevealWord: "فرحة",
    defaultCounterLabel: "من يوم ما نوّرت الدنيا",
    defaultScratchText: "أمنيتك للسنة الجديدة: سفرة سوا على حسابي أو هديتك مستنياك 🎁",
    defaultFinalMessage: "كل سنة وأنت بخير وسعادة وصحة — وتكون السنة الجاية أحلى من كل اللي فات!",
    sampleReasons: [
      "طاقتك اللي بتملأ المكان بهجة",
      "روحك الخفيفة وضحكتك الصادقة",
      "وقفتك جنب كل اللي بتحبهم",
      "إنك تستاهل كل خير وفرحة",
    ],
    theme: {
      mode: "light",
      bg: "#FFF8F0",
      bgSecondary: "#FFF0E2",
      surface: "#FFFFFF",
      surfaceBorder: "#F0D1B8",
      text: "#2A1812",
      textMuted: "#6B4B3F",
      accent: "#C93D52",
      accentText: "#FFFFFF",
      sealColor: "#D1493B",
      sealRim: "#F2C14E",
      envelopeBody: "#FCE4CF",
      envelopeFlap: "#F5D0B1",
      paperBg: "#FFFFFF",
      paperText: "#2A1812",
      particleStyle: "confetti",
      gradientBackdrop: "radial-gradient(circle at 15% 15%, #FFE8CE 0%, #FFF8F0 55%, #FFF1F3 100%)",
    },
    sortOrder: 3,
  },
  {
    id: "polaroid-friends",
    slug: "polaroid-friends",
    category: "friends",
    categoryLabelAr: "أصدقاء",
    nameAr: "ذكرياتنا",
    taglineAr: "ألبوم Polaroid وزيتوني دافئ",
    descriptionAr: "مصمم للأصدقاء وذكريات الجامعة والتخرّج والوداع، مع ألبوم صور بتعليقات ومواقف لا تُنسى.",
    coverImage: "/templates/polaroid-friends.webp",
    coverAltAr: "إطارات صور بولارويد مع كوب قهوة دافئ وأغصان زيتون فوق طاولة بيج مشمسة",
    recommendedAudioId: "friends-porch",
    defaultRevealWord: "أخوة",
    defaultCounterLabel: "عُمر صداقتنا الحقيقية",
    defaultScratchText: "قهوتك الجاية وعزومتك في القعدة اللي بنأجّلها من شهور عليّا ☕",
    defaultFinalMessage: "الصحبة الحقيقية مش بالكلام — هي باللي بيفضل جنبك مهما اتغيرت الأيام.",
    sampleReasons: [
      "ضحكنا في أسخف المواقف وأصعبها",
      "جدعنتك اللي مش بتحتاج كلام",
      "إنك فاكر تفاصيل مش فاكرها أنا",
      "الطمأنينة اللي بتيجي من قعدة واحدة معاك",
    ],
    theme: {
      mode: "light",
      bg: "#F5F3EC",
      bgSecondary: "#EAE6DA",
      surface: "#FFFFFF",
      surfaceBorder: "#D2CEBE",
      text: "#1F261E",
      textMuted: "#515C4E",
      accent: "#3D5B45",
      accentText: "#FFFFFF",
      sealColor: "#486B51",
      sealRim: "#D6B77A",
      envelopeBody: "#E3DFCF",
      envelopeFlap: "#D4CEBA",
      paperBg: "#FCFBF7",
      paperText: "#1F261E",
      particleStyle: "petals",
      gradientBackdrop: "radial-gradient(circle at 80% 10%, #E7ECE1 0%, #F5F3EC 60%, #EFECE1 100%)",
    },
    sortOrder: 4,
  },
  {
    id: "warm-linen",
    slug: "warm-linen",
    category: "parents",
    categoryLabelAr: "الأم والأب",
    nameAr: "امتنان",
    taglineAr: "كتّان عاجي وخط واضح مريح",
    descriptionAr: "هدية دافئة لعيد الأم أو الأب أو الشكر، بتباين عالٍ ومريح للقراءة مع رسالة صوتية نابعة من القلب.",
    coverImage: "/templates/warm-linen.webp",
    coverAltAr: "ظرف ورقي يدوي مع زهور الياسمين وأغصان الكافور فوق قماش كتان عاجي مشمس",
    recommendedAudioId: "parents-heartwarming",
    defaultRevealWord: "شكراً",
    defaultCounterLabel: "من أول يوم وأنت سندي",
    defaultScratchText: "يوم إجازة كامل من كل حاجة — وكل اللي نفسك فيه علينا 🌿",
    defaultFinalMessage: "ربنا يبارك في عمرك وصحتك ويديمك نعمة وسند لينا طول العمر.",
    sampleReasons: [
      "دعواتك الصادقة اللي بتفتح كل باب مقفول",
      "تعبك وصبرك اللي عمره ما خلص",
      "حضنك اللي بيصلّح كل حاجة في الدنيا",
      "حكمتك وكلامك اللي بينوّر طريقي",
    ],
    theme: {
      mode: "light",
      bg: "#FAF6F0",
      bgSecondary: "#F1EAE0",
      surface: "#FFFFFF",
      surfaceBorder: "#DFD3C3",
      text: "#2C221B",
      textMuted: "#615043",
      accent: "#7D5229",
      accentText: "#FFFFFF",
      sealColor: "#8C5D31",
      sealRim: "#DFBF84",
      envelopeBody: "#EDE2D3",
      envelopeFlap: "#E1D2BE",
      paperBg: "#FFFDFA",
      paperText: "#2C221B",
      particleStyle: "sparkles",
      gradientBackdrop: "radial-gradient(circle at 20% 80%, #EFE4D4 0%, #FAF6F0 65%, #F6EFE6 100%)",
    },
    sortOrder: 5,
  },
  {
    id: "olive-branch",
    slug: "olive-branch",
    category: "apology",
    categoryLabelAr: "اعتذار",
    nameAr: "غصن أبيض",
    taglineAr: "أزرق رمادي هادئ لبداية صافية",
    descriptionAr: "طريقة صادقة وهادئة لتقول آسف/آسفة بدون ضغط، بمساحة للكلام الصافي ووعد مكتوب داخل كارت الخدش.",
    coverImage: "/templates/olive-branch.webp",
    coverAltAr: "رسالة قطنية بيضاء مربوطة بشريط رمادي بجانب غصن زيتون أخضر فوق كتان أزرق هادئ",
    recommendedAudioId: "apology-touching",
    defaultRevealWord: "سامحني",
    defaultCounterLabel: "من يوم ما وحشتني ضحكتك",
    defaultScratchText: "وعد مني: هسمع أكتر ومش هسمح للزعل يطوّل بيننا تاني 🤍",
    defaultFinalMessage: "غلاوتك عندي أكبر بكتير من أي خلاف — مستنيك لما تحب نتكلم.",
    sampleReasons: [
      "لأن زعلك بيفرق معايا جداً",
      "لأن اللي بيننا أغلى من أي سوء تفاهم",
      "لأني مقدّر صبرك وقلبك الطيب",
      "لأني عايز نبدأ صفحة أصفى وأهدى",
    ],
    theme: {
      mode: "light",
      bg: "#F3F6F8",
      bgSecondary: "#E6ECF0",
      surface: "#FFFFFF",
      surfaceBorder: "#CBD6DF",
      text: "#1B2A36",
      textMuted: "#4C6273",
      accent: "#355C7D",
      accentText: "#FFFFFF",
      sealColor: "#466E8F",
      sealRim: "#CBD7E0",
      envelopeBody: "#DCE5EC",
      envelopeFlap: "#CDD9E3",
      paperBg: "#FCFDFF",
      paperText: "#1B2A36",
      particleStyle: "petals",
      gradientBackdrop: "radial-gradient(circle at 75% 15%, #E3ECF2 0%, #F3F6F8 60%, #EEF2F5 100%)",
    },
    sortOrder: 6,
  },
  {
    id: "baby-cloud",
    slug: "baby-cloud",
    category: "baby",
    categoryLabelAr: "مولود جديد",
    nameAr: "سحابة صغيرة",
    taglineAr: "باستيل هادئ لاستقبال أجمل بداية",
    descriptionAr: "احتفالية ناعمة بقدوم مولود جديد، مع عداد عمر الطفل، صور أول لحظات، وأمنيات العائلة في صفحة تُحفظ للعمر.",
    coverImage: "/templates/baby-cloud.webp",
    coverAltAr: "بطانية مولود محبوكة بألوان باستيل سماوية وكريمية مع سحابة قطنية ونجمة خشبية",
    recommendedAudioId: "baby-musicbox",
    defaultRevealWord: "نور",
    defaultCounterLabel: "عُمر صغيرنا منذ لحظة قدومه",
    defaultScratchText: "أول هدية محفوظة لك لما تكبر وتقرأ الرسالة دي بنفسك ☁️",
    defaultFinalMessage: "نورت دنيتنا يا صغيرنا — ربنا يحفظك ويكبرك في خير وسعادة وطمأنينة.",
    sampleReasons: [
      "أول ابتسامة خطفت قلوب البيت كله",
      "هدوءك وأنت نايم في أمان",
      "البهجة الجديدة اللي دخلت حياتنا",
      "كل دعوة بتبدأ باسمك من النهاردة",
    ],
    theme: {
      mode: "light",
      bg: "#F6F9FC",
      bgSecondary: "#EBF2F8",
      surface: "#FFFFFF",
      surfaceBorder: "#D4E1EE",
      text: "#22303F",
      textMuted: "#54697E",
      accent: "#4B799E",
      accentText: "#FFFFFF",
      sealColor: "#638EB0",
      sealRim: "#E6C79C",
      envelopeBody: "#E3EEF7",
      envelopeFlap: "#D5E4F0",
      paperBg: "#FFFFFF",
      paperText: "#22303F",
      particleStyle: "clouds",
      gradientBackdrop: "radial-gradient(circle at 20% 20%, #E7F2FA 0%, #F6F9FC 55%, #FDF5F7 100%)",
    },
    sortOrder: 7,
  },
];

export function getTemplateById(id: string | null | undefined): TemplateDefinition {
  return (
    TEMPLATES.find((t) => t.id === id || t.slug === id) ||
    TEMPLATES.find((t) => t.id === "crimson-seal") ||
    TEMPLATES[0]
  );
}

export function getTemplatesByCategory(category: TemplateCategory | "all"): TemplateDefinition[] {
  if (category === "all") return TEMPLATES;
  return TEMPLATES.filter((t) => t.category === category);
}
