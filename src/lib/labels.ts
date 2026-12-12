/** Persian display labels for all enums (single source for UI). Keys match Prisma enum values. */

export const vendorTypeLabels: Record<string, string> = {
  restaurant: "رستوران",
  cafe: "کافه",
  fast_food: "فست‌فود",
  juice_ice_cream: "آبمیوه و بستنی",
};

export const vendorTypeEmoji: Record<string, string> = {
  restaurant: "🍽️",
  cafe: "☕",
  fast_food: "🍔",
  juice_ice_cream: "🍦",
};

export const vendorStatusLabels: Record<string, string> = {
  active: "فعال",
  inactive: "غیرفعال",
  closed: "تعطیل",
  archived: "آرشیو",
};

export const experienceTypeLabels: Record<string, string> = {
  dine_in: "حضوری رفتم",
  order: "سفارش دادم",
  date: "برای دیت رفتم",
  gathering: "برای دورهمی رفتم",
  football: "برای دیدن فوتبال رفتم",
  mafia: "برای مافیا رفتم",
  work_meeting: "برای کار/جلسه رفتم",
  breakfast: "برای صبحانه رفتم",
  birthday: "برای تولد رفتم",
  other: "سایر",
};

export const reviewStatusLabels: Record<string, string> = {
  pending: "در انتظار تأیید",
  approved: "تأییدشده",
  rejected: "ردشده",
  flagged: "نشان‌دار",
  deleted: "حذف‌شده",
};

export const eventTypeLabels: Record<string, string> = {
  football: "فوتبال",
  mafia: "مافیا",
  music: "موسیقی",
  discount: "تخفیف",
  occasion: "مناسبت",
  special_menu: "منوی ویژه",
  tasting: "تستینگ",
  gathering: "دورهمی",
};

export const eventStatusLabels: Record<string, string> = {
  draft: "پیش‌نویس",
  active: "فعال",
  ended: "تمام‌شده",
  cancelled: "لغوشده",
  inactive: "غیرفعال",
};

export const eventActionLabels: Record<string, string> = {
  interested: "علاقه‌مندم",
  going: "می‌رم",
  went: "رفتم",
};

export const userVendorActionLabels: Record<string, string> = {
  want_to_go: "می‌خوام برم",
  visited: "رفتم",
};

export const submissionStatusLabels: Record<string, string> = {
  pending: "در انتظار بررسی",
  approved: "تأییدشده",
  rejected: "ردشده",
  duplicate: "تکراری",
  needs_more_info: "نیازمند اطلاعات بیشتر",
};

export const reportReasonLabels: Record<string, string> = {
  wrong_info: "اطلاعات اشتباه",
  closed_place: "این مکان تعطیل شده",
  wrong_address: "آدرس اشتباه",
  wrong_tag: "تگ اشتباه",
  inappropriate_review: "ریویوی نامناسب",
  wrong_event: "ایونت اشتباه",
  inappropriate_content: "محتوای نامناسب",
};

export const reportEntityLabels: Record<string, string> = {
  vendor: "وندور",
  review: "ریویو",
  event: "ایونت",
  collection: "کالکشن",
  tag: "تگ",
};

export const reportStatusLabels: Record<string, string> = {
  open: "باز",
  in_progress: "در حال بررسی",
  resolved: "حل‌شده",
  dismissed: "رد‌شده",
};

export const userStatusLabels: Record<string, string> = {
  active: "فعال",
  suspended: "معلق",
  banned: "مسدود",
  deleted: "حذف‌شده",
};

export const roleLabels: Record<string, string> = {
  user: "کاربر",
  admin: "ادمین",
  super_admin: "سوپرادمین",
};

export const tagCategoryLabels: Record<string, string> = {
  cuisine: "نوع غذا",
  vibe: "حال‌وهوا",
  occasion: "مناسبت",
  feature: "امکانات",
  review_sentiment: "تگ ریویو",
};

export const interestCategoryLabels: Record<string, string> = {
  general: "علایق عمومی",
  food: "علایق غذایی",
  vibe: "حال‌وهوای مورد علاقه",
  neighborhood: "محله‌های مورد علاقه",
};

export const ratingFieldLabels: Record<string, string> = {
  rating: "امتیاز کلی",
  food_rating: "کیفیت غذا/نوشیدنی",
  value_rating: "قیمت نسبت به کیفیت",
  atmosphere_rating: "فضا",
  service_rating: "سرویس",
};

export const priceRangeLabels: Record<number, string> = {
  1: "اقتصادی",
  2: "متوسط",
  3: "بالا",
  4: "لوکس",
};

export function labelOr(map: Record<string, string>, key: string | null | undefined, fallback = "—") {
  if (!key) return fallback;
  return map[key] ?? key;
}

/** Short noun form of an experience type, for charts and tickers ("دیت", not "برای دیت رفتم"). */
export const experienceTypeShort: Record<string, string> = {
  dine_in: "حضوری",
  order: "سفارش",
  date: "دیت",
  gathering: "دورهمی",
  football: "فوتبال",
  mafia: "مافیا",
  work_meeting: "کار و جلسه",
  breakfast: "صبحانه",
  birthday: "تولد",
  other: "سایر",
};
