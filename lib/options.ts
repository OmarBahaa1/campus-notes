export const AGE_RANGES = ["أقل من 19", "19–20", "21–22", "23+"] as const;

export const ACADEMIC_YEARS = [
  "أولى",
  "تانية",
  "تالتة",
  "رابعة / خامسة",
  "خريج / دراسات عليا",
] as const;

export const FACULTY_TYPES = [
  "هندسة وتقنية",
  "طبية وصيدلة",
  "تجارة وإدارة",
  "حقوق وآداب",
  "تانية",
] as const;

export const CATEGORIES = [
  "الدراسة والمذاكرة",
  "الشؤون والإجراءات",
  "المواصلات",
  "التيمات والمشاريع",
  "الجداول والدكاترة",
  "حاجة تانية",
] as const;

/** Several categories share the sheet's single "category" column, joined with this. */
export const CATEGORY_SEPARATOR = ", ";

/** Quick-tap reasons per category. Stored in the sheet: avoid , | [ ] and quotes in labels. */
export const REASONS: Record<string, readonly string[]> = {
  "الدراسة والمذاكرة": ["المنهج كتير", "الشرح مش واضح", "الماتريال متلخبطة", "بأجّل لآخر وقت"],
  "الشؤون والإجراءات": ["طوابير وزحمة", "كل شوية تعالى بكرة", "محدش بيفهّمني المطلوب", "ورق وأختام كتير"],
  "المواصلات": ["الطريق زحمة", "الأجرة غالية", "مفيش مواصلة مباشرة", "بوصل متأخر"],
  "التيمات والمشاريع": ["فيه حد مش بيشتغل", "محدش بيرد", "الشغل مش متقسّم صح", "كله في آخر لحظة"],
  "الجداول والدكاترة": ["الجدول بيتغير فجأة", "وقت ضايع بين المحاضرات", "الدرجات مش مفهومة", "صعب أوصل للدكتور"],
  "حاجة تانية": ["المصاريف", "القاعات والمباني", "النت والسيستم", "الضغط النفسي"],
};

export type Detail = { reasons: string[]; note: string };
export const EMPTY_DETAIL: Detail = { reasons: [], note: "" };
export const NOTE_MAX = 300;

export const TIME_WASTED = ["أقل من ساعة", "1–3 ساعات", "4–7 ساعات", "أكتر من 7 ساعات"] as const;

export const FREQUENCIES = [
  { value: 1, label: "نادراً" },
  { value: 2, label: "كل فترة" },
  { value: 3, label: "كل شهر" },
  { value: 4, label: "كل أسبوع" },
  { value: 5, label: "كل يوم" },
] as const;

// Limits for the single free-text answer sent by tabs opened before per-problem details.
export const PAIN_MIN = 10;
export const PAIN_MAX = 2000;
export const UNIVERSITY_MAX = 120;

export function painLabel(score: number): string {
  if (score <= 3) return "مضايقة خفيفة";
  if (score <= 6) return "بتعطلني";
  if (score <= 8) return "بتعصبني";
  return "جابت آخرها معايا";
}
