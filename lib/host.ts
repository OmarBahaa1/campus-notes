// Lines the host says. Kept calm and short, Egyptian Arabic.
// Every line must be reachable from HOST_LINES (bottom of file): the bubble uses
// that list to reserve space for the longest one.

export const HOST_DEFAULT = {
  intro: "أهلاً! احكيلي، ومحدش هيعرف إنت مين.",
  profile: "كام حاجة عنك الأول. الاسم مش مطلوب.",
  category: "لو أكتر من حاجة، علّم عليهم كلهم.",
  impact: "واخدة منك قد إيه بقى؟",
  story: "طيب، إيه اللي بيحصل معاك فيها؟",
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
const STORY_MANY = "افتح كل واحدة واكتب سطر عن اللي حصل.";

/** The impact and story steps cover all ticked problems at once; say so. */
export function impactLine(count: number): string {
  return count > 1 ? IMPACT_MANY : HOST_DEFAULT.impact;
}
export function storyLine(count: number): string {
  return count > 1 ? STORY_MANY : HOST_DEFAULT.story;
}

/** The required one-line follow-up under each problem's chips. */
export const NOTE_PROMPT = "إيه أكتر موقف ضايقك في الموضوع ده؟ (سطر واحد بس)";
export const NOTE_PLACEHOLDERS: Record<string, string> = {
  "الدراسة والمذاكرة": "مثال: الامتحان جه من حاجات ماتشرحتش خالص...",
  "الشؤون والإجراءات": "مثال: رحت الشؤون 3 مرات عشان ورقة واحدة...",
  "المواصلات": "مثال: بستنى الميكروباص أكتر من نص ساعة الصبح...",
  "التيمات والمشاريع": "مثال: عملت المشروع لوحدي والدرجة للكل...",
  "الجداول والدكاترة": "مثال: الدكتور بيلغي المحاضرة بعد ما أكون وصلت...",
  "حاجة تانية": "مثال: السيستم وقع يوم تسجيل المواد...",
};
export const NOTE_HINT = "اكتب بس جملة بسيطة عشان نفهم المشكلة أكتر";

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

const IMPACT_LINES: Record<string, string> = {
  "أقل من ساعة في اليوم": "مش كتير، بس كل يوم بيتجمّع.",
  "من ساعة لـ 3 ساعات في اليوم": "يعني محاضرتين رايحين كل يوم.",
  "بيضيع نص اليوم أو أكتر": "نص اليوم؟ ده كتير بجد.",
  "مش وقت بس — بيسحب طاقتي وأعصابي": "دي أصعب من الوقت نفسه.",
  "مأثر على مذاكرتي ودرجاتي": "لا، كده الموضوع بقى جد.",
};

/** Reaction to the latest pick on the impact chips. */
export function impactReaction(picked: readonly string[], problemCount: number): string {
  const latest = picked.at(-1);
  return latest ? IMPACT_LINES[latest] : impactLine(problemCount);
}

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
  ...Object.values(IMPACT_LINES),
  ...Object.values(FREQUENCY_LINES),
];
