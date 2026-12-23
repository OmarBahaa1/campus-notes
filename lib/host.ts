// Lines the host says. Kept calm and short, Egyptian Arabic.
// Every line must be reachable from HOST_LINES (bottom of file): the bubble uses
// that list to reserve space for the longest one.

export const HOST_NAME = "صاحبك في الكلية";

export const HOST_DEFAULT = {
  intro: "أهلاً! احكيلي، ومحدش هيعرف إنت مين.",
  profile: "كام حاجة عنك الأول. الاسم مش مطلوب.",
  category: "لو أكتر من حاجة، علّم عليهم كلهم.",
  impact: "واخدة منك قد إيه بقى؟",
  story: "احكي زي ما بتحكي لصاحبك.",
  done: "وصلت. شكراً إنك حكيت.",
} as const;

export const AGAIN_LINE = "ماشي، إيه كمان؟";

export const YEAR_LINES: Record<string, string> = {
  "أولى": "أولى؟ يعني لسه بتكتشف المكان.",
  "تانية": "تانية.. يعني خلاص حفظت المكان.",
  "تالتة": "تالتة، يعني في النص كده.",
  "رابعة / خامسة": "هانت، ربنا يعدّيها على خير.",
  "خريج / دراسات عليا": "يعني شفت كل حاجة خلاص.",
};

const CATEGORY_LINES: Record<string, string> = {
  "الدراسة والمذاكرة": "المذاكرة لوحدها حوار.",
  "الشؤون والإجراءات": "آه، الشؤون.. «تعالى بكرة».",
  "المواصلات": "المواصلات بتاكل نص اليوم.",
  "التيمات والمشاريع": "أكيد فيه حد في التيم مختفي.",
  "الجداول والدكاترة": "الجدول لما يتغير فجأة بيبوّظ اليوم.",
  "حاجة تانية": "تمام، هتحكيلي عنها كمان شوية.",
};

const TWO_PROBLEMS = "حاجتين مع بعض؟ مش سهلة.";
const MANY_PROBLEMS = "لا، كده كتير عليك فعلاً.";

/** Reaction to what's ticked so far on the category step. */
export function categoryLine(picked: readonly string[]): string {
  if (picked.length === 0) return HOST_DEFAULT.category;
  if (picked.length === 1) return CATEGORY_LINES[picked[0]];
  return picked.length === 2 ? TWO_PROBLEMS : MANY_PROBLEMS;
}

const IMPACT_MANY = "احسبهم كلهم على بعض.";
const STORY_MANY = "احكي عن أكتر واحدة فيهم، أو عنهم كلهم.";

/** The impact and story steps cover all ticked problems at once; say so. */
export function impactLine(count: number): string {
  return count > 1 ? IMPACT_MANY : HOST_DEFAULT.impact;
}
export function storyLine(count: number): string {
  return count > 1 ? STORY_MANY : HOST_DEFAULT.story;
}

const STORY_PLACEHOLDERS: Record<string, string> = {
  "الدراسة والمذاكرة": "مثلاً: الماتريال متلخبطة ومش عارف أذاكر منين قبل الميدتيرم...",
  "الشؤون والإجراءات": "مثلاً: وقفت ساعتين في الطابور عشان ورقة، وفي الآخر قالولي تعالى بكرة...",
  "المواصلات": "مثلاً: بقعد ساعة ونص في الطريق وبوصل السكشن متأخر...",
  "التيمات والمشاريع": "مثلاً: نص التيم مش بيرد والتسليم بعد يومين...",
  "الجداول والدكاترة": "مثلاً: الجدول بيتغير كل أسبوع وبنعرف في نفس اليوم...",
};

export function storyPlaceholder(picked: readonly string[]): string {
  return (picked.length === 1 && STORY_PLACEHOLDERS[picked[0]]) || "اكتب اللي بيحصل زي ما هو...";
}

const PAIN_LINES = {
  high: "لا، كده معاك حق تتضايق.",
  mid: "يعني مش حاجة تتفوّت.",
  low: "خفيفة، بس بتزن.",
};

export function painLine(score: number): string {
  if (score >= 8) return PAIN_LINES.high;
  if (score >= 4) return PAIN_LINES.mid;
  return PAIN_LINES.low;
}

export const TIME_LINES: Record<string, string> = {
  "أقل من ساعة": "مش كتير، بس بيتجمّع.",
  "1–3 ساعات": "يعني محاضرة كاملة كل أسبوع.",
  "4–7 ساعات": "ده يوم مذاكرة كامل كل أسبوع.",
  "أكتر من 7 ساعات": "ده يوم كامل بيروح كل أسبوع.",
};

export const FREQUENCY_LINES: Record<number, string> = {
  1: "مش كتير، بس لما بتيجي بتعكنن.",
  2: "كل فين وفين يعني.",
  3: "كل شهر كده، ماشي.",
  4: "كل أسبوع؟ بقت عادة.",
  5: "كل يوم؟ لا كده كتير.",
};

/** Everything the host can say. */
export const HOST_LINES: readonly string[] = [
  ...Object.values(HOST_DEFAULT),
  AGAIN_LINE,
  ...Object.values(YEAR_LINES),
  ...Object.values(CATEGORY_LINES),
  TWO_PROBLEMS,
  MANY_PROBLEMS,
  IMPACT_MANY,
  STORY_MANY,
  ...Object.values(PAIN_LINES),
  ...Object.values(TIME_LINES),
  ...Object.values(FREQUENCY_LINES),
];
