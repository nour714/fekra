const ARABIC_LETTER_RE = /[\u0621-\u064A\u0671-\u06D3]/;
const LTR_CHAR_OR_DIGIT_RE = /[0-9A-Za-z\u0660-\u0669\u06F0-\u06F9]/;

/**
 * Determines whether a reveal word / sequence (e.g. "٢٠٢٧", "2027", "14/2", "LOVE")
 * should flow Left-to-Right inside an RTL layout so digits and Latin words stay in
 * their natural reading order instead of appearing reversed.
 */
export function isLtrRevealSequence(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return false;
  return !ARABIC_LETTER_RE.test(cleaned) && LTR_CHAR_OR_DIGIT_RE.test(cleaned);
}
