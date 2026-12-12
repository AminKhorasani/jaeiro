/**
 * "Moods" for the home map hero: what a person is in the mood for, mapped onto our own
 * tag slugs / vendor types. Shared by the category dock and the natural-language search,
 * so typing «یه کافه‌ی دنج برای دیت» and tapping «دیت» use exactly the same vocabulary.
 * Client-safe (no server imports).
 */
import type { OccasionName } from "@/components/illustrations/OccasionIcon";

export type Mood = {
  id: string;
  label: string;
  /** Bespoke illustrated icon if we have one, otherwise a line icon name. */
  art?: OccasionName;
  icon?: string;
  /** Vendor must carry every one of these tag slugs. */
  tags: string[];
  type?: string;
  /** Placeholder shown in the search box while this mood is selected. */
  example: string;
};

export const MOODS: Mood[] = [
  { id: "date", label: "دیت", art: "date", tags: ["date"], example: "یه جای دنج و آروم برای دو نفر…" },
  { id: "gathering", label: "دورهمی", art: "gathering", tags: ["gathering"], example: "یه جا با میز بزرگ برای رفقا…" },
  { id: "football", label: "فوتبال", art: "football", tags: ["football"], example: "جایی که بازی رو با پرده‌ی بزرگ پخش کنه…" },
  { id: "mafia", label: "مافیا", art: "mafia", tags: ["mafia"], example: "کافه‌ای برای یه شب مافیا…" },
  { id: "breakfast", label: "صبحانه", art: "breakfast", tags: ["breakfast"], example: "یه صبحونه‌ی مفصل آخر هفته…" },
  { id: "budget", label: "اقتصادی", art: "budget", tags: ["budget"], example: "یه جای خوب و به‌صرفه…" },
  { id: "work", label: "کار و مطالعه", icon: "pen", tags: ["work"], example: "کافه‌ای آروم با وای‌فای برای کار…" },
  { id: "outdoor", label: "فضای باز", icon: "sun", tags: ["outdoor"], example: "یه جا با حیاط یا فضای باز…" },
  { id: "luxury", label: "خاص و لوکس", icon: "sparkles", tags: ["luxury"], example: "یه رستوران خاص برای یه شب مهم…" },
];

/** How many moods the dock shows before «بیشتر». */
export const PRIMARY_MOODS = 6;

/** Keyword → tag / type. Order does not matter: every match is collected. */
const TAG_WORDS: [string, string[]][] = [
  ["date", ["دیت", "قرار", "دونفره", "دو نفره", "رمانتیک", "عاشقانه"]],
  ["gathering", ["دورهمی", "دور همی", "گروهی", "رفقا", "دوستان", "تولد", "جمع"]],
  ["football", ["فوتبال", "دربی", "لیگ", "پرده"]],
  ["mafia", ["مافیا"]],
  ["breakfast", ["صبحانه", "صبحونه", "برانچ"]],
  ["budget", ["ارزان", "ارزون", "اقتصادی", "به‌صرفه", "به صرفه", "دانشجویی"]],
  ["work", ["لپ‌تاپ", "لپتاپ", "مطالعه", "درس", "جلسه", "کار کنم", "برای کار"]],
  ["wifi", ["وای‌فای", "وای فای", "وایفای", "اینترنت"]],
  ["outdoor", ["فضای باز", "حیاط", "تراس", "روباز", "هوای آزاد"]],
  ["luxury", ["لوکس", "شیک", "مجلل", "خاص"]],
  ["cozy", ["دنج", "آروم", "آرام", "خلوت", "ساکت"]],
  ["lively", ["شلوغ", "پرانرژی", "پر انرژی", "شاد"]],
  ["burger", ["برگر", "همبرگر"]],
  ["pizza", ["پیتزا"]],
  ["coffee", ["قهوه", "اسپرسو", "لاته"]],
  ["persian", ["ایرانی", "کباب", "چلو", "دیزی", "سنتی"]],
  ["icecream", ["بستنی", "آبمیوه", "اسموتی"]],
  ["parking", ["پارکینگ", "جای پارک"]],
  ["delivery", ["ارسال", "دلیوری", "بیرون‌بر"]],
];

const TYPE_WORDS: [string, string[]][] = [
  ["cafe", ["کافه", "کافی‌شاپ", "کافی شاپ"]],
  ["restaurant", ["رستوران"]],
  ["fast_food", ["فست‌فود", "فست فود", "فستفود"]],
];

export type MoodFilter = { label: string; tags: string[]; type?: string };

/** Turn a free-text wish into a filter over our own tags. Null when nothing was understood. */
export function parseWish(text: string): MoodFilter | null {
  // Normalise Arabic-keyboard letters so «كافه» / «دي» still match.
  const t = text.trim().replace(/ي/g, "ی").replace(/ك/g, "ک");
  if (!t) return null;
  const tags = TAG_WORDS.filter(([, words]) => words.some((w) => t.includes(w))).map(([tag]) => tag);
  const type = TYPE_WORDS.find(([, words]) => words.some((w) => t.includes(w)))?.[0];
  if (!tags.length && !type) return null;
  return { label: t, tags, type };
}

export type HeroVendor = {
  id: string;
  slug: string;
  name: string;
  vendor_type: string;
  neighborhood: string | null;
  latitude: number;
  longitude: number;
  avg_rating: number;
  reviews_count: number;
  image: string | null;
  tags: string[];
};

/**
 * Vendors matching a filter. Strict first (every tag + type); if that is empty, relax to
 * "most tags in common" so a wish never dead-ends on an empty map.
 */
export function matchVendors(vendors: HeroVendor[], f: MoodFilter | null): { items: HeroVendor[]; exact: boolean } {
  if (!f) return { items: [], exact: true };
  const byType = f.type ? vendors.filter((v) => v.vendor_type === f.type) : vendors;
  const strict = byType.filter((v) => f.tags.every((tag) => v.tags.includes(tag)));
  if (strict.length) return { items: strict, exact: true };
  const scored = byType
    .map((v) => ({ v, score: f.tags.filter((tag) => v.tags.includes(tag)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.v.avg_rating - a.v.avg_rating);
  if (scored.length) {
    const best = scored[0].score;
    return { items: scored.filter((x) => x.score === best).map((x) => x.v), exact: false };
  }
  return { items: f.type ? byType : [], exact: false };
}
