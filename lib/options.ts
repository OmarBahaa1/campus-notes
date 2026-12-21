export const CATEGORIES = [
  "الدراسة والمذاكرة",
  "الشؤون والإجراءات",
  "المواصلات",
  "التيمات والمشاريع",
  "الجداول والدكاترة",
  "حاجة تانية",
] as const;

export const FREQUENCIES = [
  { value: 1, label: "نادراً" },
  { value: 2, label: "كل فترة" },
  { value: 3, label: "كل شهر" },
  { value: 4, label: "كل أسبوع" },
  { value: 5, label: "كل يوم" },
] as const;

export const PAIN_MIN = 10;
export const PAIN_MAX = 2000;
export const FACULTY_MAX = 120;
