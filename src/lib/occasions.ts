/**
 * Categories for the home map hero, in two groups the dock switches between:
 *   • «حال‌وهوا» (moods / main categories): شاهکار، دونفره، دورهمی، اقتصادی، ...
 *   • «غذا» (food): برگر، پیتزا، قهوه، ایرانی، ...
 * Each maps onto our own tag slugs / vendor types / rating, and the same vocabulary powers
 * the free-text wish search — typing «یه کافه‌ی دنج برای دیت» and tapping «دونفره» agree.
 * Client-safe (no server imports).
 */
import type { OccasionName } from "@/components/illustrations/OccasionIcon";

export type MoodGroup = "mood" | "food";

export type Mood = {
  id: string;
  group: MoodGroup;
  label: string;
  /** Bespoke illustrated icon (moods), an illustrated sticker image (food), or a line icon. */
  art?: OccasionName;
  img?: string;
  icon?: string;
  /** Vendor must carry every one of these tag slugs. */
  tags: string[];
  type?: string;
  /** Minimum average rating (e.g. «شاهکار»). */
  minRating?: number;
  /** Placeholder shown in the search box while this category is selected. */
  example: string;
};

export const MOODS: Mood[] = [
  // ── moods / main categories ──
  { id: "masterpiece", group: "mood", label: "شاهکار", icon: "trophy", tags: [], minRating: 4.5, example: "بهترین‌هایی که همه ازشون تعریف می‌کنن…" },
  { id: "date", group: "mood", label: "دونفره", art: "date", tags: ["date"], example: "یه جای دنج و آروم برای دو نفر…" },
  { id: "gathering", group: "mood", label: "دورهمی", art: "gathering", tags: ["gathering"], example: "یه جا با میز بزرگ برای رفقا…" },
  { id: "budget", group: "mood", label: "اقتصادی", art: "budget", tags: ["budget"], example: "یه جای خوب و به‌صرفه…" },
  { id: "football", group: "mood", label: "فوتبال", art: "football", tags: ["football"], example: "جایی که بازی رو با پرده‌ی بزرگ پخش کنه…" },
  { id: "mafia", group: "mood", label: "مافیا", art: "mafia", tags: ["mafia"], example: "کافه‌ای برای یه شب مافیا…" },
  { id: "work", group: "mood", label: "کار و مطالعه", icon: "pen", tags: ["work"], example: "کافه‌ای آروم با وای‌فای برای کار…" },
  { id: "outdoor", group: "mood", label: "فضای باز", icon: "sun", tags: ["outdoor"], example: "یه جا با حیاط یا فضای باز…" },
  { id: "luxury", group: "mood", label: "لوکس", icon: "sparkles", tags: ["luxury"], example: "یه رستوران خاص برای یه شب مهم…" },
  // ── food ──
  { id: "burger", group: "food", label: "برگر", img: "/placeholders/fast_food.svg", tags: ["burger"], example: "یه برگر آبدار و درست‌وحسابی…" },
  { id: "pizza", group: "food", label: "پیتزا", img: "/placeholders/pizza.svg", tags: ["pizza"], example: "پیتزای خوب با خمیر نازک…" },
  { id: "coffee", group: "food", label: "قهوه", img: "/placeholders/cafe.svg", tags: ["coffee"], example: "یه اسپرسوی خوب و فضای آروم…" },
  { id: "persian", group: "food", label: "ایرانی", img: "/placeholders/restaurant.svg", tags: ["persian"], example: "کباب و چلوی خوب…" },
  { id: "icecream", group: "food", label: "بستنی و آبمیوه", img: "/placeholders/juice_ice_cream.svg", tags: ["icecream"], example: "یه بستنی سنتی یا آبمیوه‌ی خنک…" },
  { id: "breakfast", group: "food", label: "صبحانه", img: "/placeholders/breakfast.svg", tags: ["breakfast"], example: "یه صبحونه‌ی مفصل آخر هفته…" },
];

/** How many categories a group shows before «بیشتر». */
export const PRIMARY_COUNT = 6;

/** Keyword → tag. Every match is collected. */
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
  ["luxury", ["لوکس", "شیک", "مجلل"]],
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

const TOP_WORDS = ["شاهکار", "بهترین", "عالی", "معرکه", "خاص"];

export type MoodFilter = { label: string; tags: string[]; type?: string; minRating?: number };

export function moodToFilter(m: Mood): MoodFilter {
  return { label: m.label, tags: m.tags, type: m.type, minRating: m.minRating };
}

/** Turn a free-text wish into a filter over our own tags. Null when nothing was understood. */
export function parseWish(text: string): MoodFilter | null {
  // Normalise Arabic-keyboard letters so «كافه» / «دي» still match.
  const t = text.trim().replace(/ي/g, "ی").replace(/ك/g, "ک");
  if (!t) return null;
  const tags = TAG_WORDS.filter(([, words]) => words.some((w) => t.includes(w))).map(([tag]) => tag);
  const type = TYPE_WORDS.find(([, words]) => words.some((w) => t.includes(w)))?.[0];
  const top = TOP_WORDS.some((w) => t.includes(w));
  if (!tags.length && !type && !top) return null;
  return { label: t, tags, type, minRating: top ? 4.5 : undefined };
}

export type HeroVendor = {
  id: string;
  slug: string;
  name: string;
  vendor_type: string;
  neighborhood: string | null;
  address: string | null;
  latitude: number;
  longitude: number;
  avg_rating: number;
  reviews_count: number;
  price_range: number | null;
  image: string | null;
  tags: string[];
  tag_names: string[];
};

/**
 * Vendors matching a filter. Strict first (every tag + type + rating); if that is empty,
 * relax to "most tags in common" so a wish never dead-ends on an empty map.
 */
export function matchVendors(vendors: HeroVendor[], f: MoodFilter | null): { items: HeroVendor[]; exact: boolean } {
  if (!f) return { items: [], exact: true };
  const pool = vendors.filter((v) => (!f.type || v.vendor_type === f.type) && (!f.minRating || v.avg_rating >= f.minRating));
  const strict = pool.filter((v) => f.tags.every((tag) => v.tags.includes(tag)));
  if (strict.length) return { items: strict, exact: true };
  const scored = pool
    .map((v) => ({ v, score: f.tags.filter((tag) => v.tags.includes(tag)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.v.avg_rating - a.v.avg_rating);
  if (scored.length) {
    const best = scored[0].score;
    return { items: scored.filter((x) => x.score === best).map((x) => x.v), exact: false };
  }
  return { items: [], exact: false };
}
