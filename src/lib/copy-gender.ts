export type SenderGender = "male" | "female" | "neutral";
export type RecipientGender = "male" | "female" | "neutral" | "plural";

export interface GenderedCopy {
  toPronoun: string; // لكَ / لكِ / لكم / لكم
  forYouHeading: string; // لكَ وحدك / لكِ وحدك / لك / لكم
  envelopeGreeting: (recipientName: string) => string;
  tapToOpen: string;
  secretPrompt: string;
  secretPlaceholder: string;
  wrongSecret: string;
  capsuleWaiting: string;
  typewriterTitle: string;
  readAllLabel: string;
  galleryTitle: string;
  scratchTitle: string;
  scratchHint: string;
  scratchRevealAria: string;
  voiceNoteLabel: string;
  finalButtonLabel: string;
  reasonsTitle: (count: number) => string;
  sentWith: (senderName: string) => string;
}

function formatArabicReasons(
  count: number,
  forms: { singular: string; dual: string; plural: string }
): string {
  const n = Math.max(0, Math.floor(count));
  if (n === 1) return `سبب واحد ${forms.singular}`;
  if (n === 2) return `سببان ${forms.dual}`;
  if (n >= 3 && n <= 10) return `${n} أسباب ${forms.plural}`;
  if (n % 100 === 0 && n > 0) return `${n} سبب ${forms.singular}`;
  return `${n} سبباً ${forms.singular}`;
}

export function getGenderedCopy(
  senderGender: SenderGender,
  recipientGender: RecipientGender
): GenderedCopy {
  const fromWord =
    senderGender === "female"
      ? "بكل حب من"
      : senderGender === "male"
        ? "بكل حب من"
        : "مع خالص الود من";

  if (recipientGender === "male") {
    return {
      toPronoun: "لكَ",
      forYouHeading: "لكَ وحدك",
      envelopeGreeting: (name) => `إليكَ يا ${name}`,
      tapToOpen: "اضغط لفتح الظرف",
      secretPrompt: "اكتب كلمة السر اللي بيننا لتفتح هديتك",
      secretPlaceholder: "كلمة السر...",
      wrongSecret: "كلمة السر غير صحيحة — جرّب مرة تانية",
      capsuleWaiting: "هذه الهدية محفوظة لكَ حتى يحين موعدها",
      typewriterTitle: "رسالة من قلبي إليكَ",
      readAllLabel: "اعرض الرسالة كاملة",
      galleryTitle: "ذكرياتنا معاً",
      scratchTitle: "اكشط المفاجأة",
      scratchHint: "مرّر إصبعك على البطاقة لتكشف ما أخفيته لكَ",
      scratchRevealAria: "اكشف مفاجأة بطاقة الخدش",
      voiceNoteLabel: "رسالة صوتية خاصة لكَ",
      finalButtonLabel: "رسالة أخيرة",
      reasonsTitle: (count) =>
        formatArabicReasons(count, {
          singular: "يجعلني أقدّرك",
          dual: "يجعلانني أقدّرك",
          plural: "تجعلني أقدّرك",
        }),
      sentWith: (sender) => `${fromWord} ${sender}`,
    };
  }

  if (recipientGender === "plural") {
    return {
      toPronoun: "لكم",
      forYouHeading: "لكم جميعاً",
      envelopeGreeting: (name) => `إلى ${name}`,
      tapToOpen: "اضغطوا لفتح الظرف",
      secretPrompt: "اكتبوا كلمة السر لفتح هذه الهدية",
      secretPlaceholder: "كلمة السر...",
      wrongSecret: "كلمة السر غير صحيحة — حاولوا مرة أخرى",
      capsuleWaiting: "هذه الهدية محفوظة لكم حتى يحين موعدها",
      typewriterTitle: "رسالة من القلب لكم",
      readAllLabel: "عرض الرسالة كاملة",
      galleryTitle: "لحظات لا تُنسى",
      scratchTitle: "اكشطوا المفاجأة",
      scratchHint: "مرّروا إصبعكم على البطاقة لكشف الرسالة المخفية",
      scratchRevealAria: "اكشف مفاجأة بطاقة الخدش",
      voiceNoteLabel: "رسالة صوتية خاصة لكم",
      finalButtonLabel: "رسالة أخيرة",
      reasonsTitle: (count) =>
        formatArabicReasons(count, {
          singular: "يجعلني أعتزّ بكم",
          dual: "يجعلانني أعتزّ بكم",
          plural: "تجعلني أعتزّ بكم",
        }),
      sentWith: (sender) => `${fromWord} ${sender}`,
    };
  }

  if (recipientGender === "neutral") {
    return {
      toPronoun: "لك",
      forYouHeading: "هدية خاصة",
      envelopeGreeting: (name) => `إلى ${name}`,
      tapToOpen: "اضغط لفتح الظرف",
      secretPrompt: "أدخل كلمة السر لفتح هذه الهدية",
      secretPlaceholder: "كلمة السر...",
      wrongSecret: "كلمة السر غير صحيحة — حاول مرة أخرى",
      capsuleWaiting: "هذه الهدية محفوظة في كبسولة زمنية حتى يحين موعدها",
      typewriterTitle: "رسالة من القلب",
      readAllLabel: "عرض الرسالة كاملة",
      galleryTitle: "لحظات وذكريات",
      scratchTitle: "اكشط المفاجأة",
      scratchHint: "مرّر إصبعك على البطاقة لكشف الرسالة المخفية",
      scratchRevealAria: "اكشف مفاجأة بطاقة الخدش",
      voiceNoteLabel: "رسالة صوتية مرفقة",
      finalButtonLabel: "رسالة أخيرة",
      reasonsTitle: (count) =>
        formatArabicReasons(count, {
          singular: "لوجودك في حياتي",
          dual: "لوجودك في حياتي",
          plural: "لوجودك في حياتي",
        }),
      sentWith: (sender) => `${fromWord} ${sender}`,
    };
  }

  // default: female
  return {
    toPronoun: "لكِ",
    forYouHeading: "لكِ وحدك",
    envelopeGreeting: (name) => `إليكِ يا ${name}`,
    tapToOpen: "اضغطي لفتح الظرف",
    secretPrompt: "اكتبي كلمة السر اللي بيننا لتفتحي هديتكِ",
    secretPlaceholder: "كلمة السر...",
    wrongSecret: "كلمة السر غير صحيحة — جرّبي مرة تانية",
    capsuleWaiting: "هذه الهدية محفوظة لكِ حتى يحين موعدها",
    typewriterTitle: "رسالة من قلبي إليكِ",
    readAllLabel: "اعرضي الرسالة كاملة",
    galleryTitle: "ذكرياتنا معاً",
    scratchTitle: "اكشطي المفاجأة",
    scratchHint: "مرّري إصبعكِ على البطاقة لتكشفي ما أخفيته لكِ",
    scratchRevealAria: "اكشفي مفاجأة بطاقة الخدش",
    voiceNoteLabel: "رسالة صوتية خاصة لكِ",
    finalButtonLabel: "رسالة أخيرة",
    reasonsTitle: (count) =>
      formatArabicReasons(count, {
        singular: "يجعلني أحبكِ وأقدّركِ",
        dual: "يجعلانني أحبكِ وأقدّركِ",
        plural: "تجعلني أحبكِ وأقدّركِ",
      }),
    sentWith: (sender) => `${fromWord} ${sender}`,
  };
}
