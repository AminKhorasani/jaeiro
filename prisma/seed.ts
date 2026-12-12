/**
 * Jaeiro seed — realistic (fictional) Tehran MVP data.
 * Run: npm run db:seed  (after `prisma db push`)
 *
 * Creates interests, tags, badges, users (+admin), 22 vendors across 4 types,
 * collections, events, approved + pending reviews, votes, submissions, reports,
 * then computes denormalized counters, reputation (ledger + score), ranks, and badges.
 */
import { PrismaClient, Prisma } from "@prisma/client";

import { existsSync } from "node:fs";
import { join } from "node:path";

const prisma = new PrismaClient();

/**
 * Seed images point at LOCAL brand placeholders, not a foreign placeholder service.
 * picsum.photos will not load reliably for users in Iran, which made every seeded
 * vendor/collection/event look broken. These SVGs are ~800 bytes each and ship with
 * the app. Real launch content should replace them with hosted photos.
 */
const img = (kind: "restaurant" | "cafe" | "fast_food" | "juice_ice_cream" | "collection" | "event" | "generic") =>
  `/placeholders/${kind}.svg`;

/**
 * Self-hosted mood photos (public/photos/<folder>/<slug>.jpg, see public/photos/CREDITS.md).
 * Falls back to the illustrated placeholder when no photo exists for a slug.
 * These are representative Unsplash images, not photos of the actual venues.
 */
const photoOr = (folder: "vendors" | "events" | "collections", slug: string, fallback: string) =>
  existsSync(join(process.cwd(), "public", "photos", folder, `${slug}.jpg`)) ? `/photos/${folder}/${slug}.jpg` : fallback;
const pick = <T>(arr: T[], i: number) => arr[i % arr.length];

async function wipe() {
  // FK-safe order
  await prisma.$transaction([
    prisma.analyticsEvent.deleteMany(),
    prisma.adminAuditLog.deleteMany(),
    prisma.reputationLedger.deleteMany(),
    prisma.userBadge.deleteMany(),
    prisma.chatbotPrompt.deleteMany(),
    prisma.report.deleteMany(),
    prisma.vendorSubmission.deleteMany(),
    prisma.reviewVote.deleteMany(),
    prisma.reviewTag.deleteMany(),
    prisma.review.deleteMany(),
    prisma.eventUserAction.deleteMany(),
    prisma.eventTag.deleteMany(),
    prisma.event.deleteMany(),
    prisma.savedCollection.deleteMany(),
    prisma.collectionVendor.deleteMany(),
    prisma.collection.deleteMany(),
    prisma.savedVendor.deleteMany(),
    prisma.userVendorAction.deleteMany(),
    prisma.menuItem.deleteMany(),
    prisma.vendorTag.deleteMany(),
    prisma.userInterest.deleteMany(),
    prisma.otpRequest.deleteMany(),
  ]);
  // these reference media/users
  await prisma.vendor.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.interest.deleteMany();
  await prisma.badge.deleteMany();
  await prisma.user.deleteMany();
}

// ---------------- reference data ----------------

const interests: { slug: string; name_fa: string; category: "general" | "food" | "vibe" | "neighborhood" }[] = [
  ...["موسیقی:music", "فیلم:film", "ورزش:sport", "کتاب:book", "بازی:game", "تکنولوژی:tech", "هنر:art"].map((s) => {
    const [name_fa, slug] = s.split(":");
    return { slug: `gen_${slug}`, name_fa, category: "general" as const };
  }),
  ...["برگر:burger", "پیتزا:pizza", "کافه:cafe", "قهوه:coffee", "غذای ایرانی:persian", "بستنی:icecream", "صبحانه:breakfast"].map((s) => {
    const [name_fa, slug] = s.split(":");
    return { slug: `food_${slug}`, name_fa, category: "food" as const };
  }),
  ...["دنج:cozy", "شلوغ:lively", "لوکس:luxury", "اقتصادی:budget", "مناسب دیت:date", "مناسب فوتبال:football", "مناسب مافیا:mafia"].map((s) => {
    const [name_fa, slug] = s.split(":");
    return { slug: `vibe_${slug}`, name_fa, category: "vibe" as const };
  }),
  ...["ولیعصر:valiasr", "تجریش:tajrish", "انقلاب:enghelab", "سعادت‌آباد:saadatabad", "یوسف‌آباد:yousefabad"].map((s) => {
    const [name_fa, slug] = s.split(":");
    return { slug: `nb_${slug}`, name_fa, category: "neighborhood" as const };
  }),
];

const tags: { slug: string; name_fa: string; category: "cuisine" | "vibe" | "occasion" | "feature" | "review_sentiment" }[] = [
  // cuisine
  { slug: "burger", name_fa: "برگر", category: "cuisine" },
  { slug: "pizza", name_fa: "پیتزا", category: "cuisine" },
  { slug: "coffee", name_fa: "قهوه", category: "cuisine" },
  { slug: "breakfast", name_fa: "صبحانه", category: "cuisine" },
  { slug: "persian", name_fa: "غذای ایرانی", category: "cuisine" },
  { slug: "icecream", name_fa: "بستنی", category: "cuisine" },
  // vibe
  { slug: "cozy", name_fa: "دنج", category: "vibe" },
  { slug: "lively", name_fa: "شلوغ و پرانرژی", category: "vibe" },
  { slug: "luxury", name_fa: "لوکس", category: "vibe" },
  { slug: "budget", name_fa: "اقتصادی", category: "vibe" },
  // occasion
  { slug: "date", name_fa: "مناسب دیت", category: "occasion" },
  { slug: "gathering", name_fa: "مناسب دورهمی", category: "occasion" },
  { slug: "football", name_fa: "مناسب فوتبال", category: "occasion" },
  { slug: "mafia", name_fa: "مناسب مافیا", category: "occasion" },
  { slug: "work", name_fa: "مناسب کار", category: "occasion" },
  // feature
  { slug: "wifi", name_fa: "وای‌فای", category: "feature" },
  { slug: "outdoor", name_fa: "فضای باز", category: "feature" },
  { slug: "parking", name_fa: "پارکینگ", category: "feature" },
  { slug: "delivery", name_fa: "ارسال دارد", category: "feature" },
  // review_sentiment
  { slug: "tasty", name_fa: "خوشمزه بود", category: "review_sentiment" },
  { slug: "pricey", name_fa: "گرون بود", category: "review_sentiment" },
  { slug: "worth_it", name_fa: "ارزش خرید داشت", category: "review_sentiment" },
  { slug: "good_service", name_fa: "برخورد خوب بود", category: "review_sentiment" },
  { slug: "would_return", name_fa: "دوباره می‌رم", category: "review_sentiment" },
  { slug: "not_recommend", name_fa: "پیشنهاد نمی‌کنم", category: "review_sentiment" },
];

const badges = [
  { slug: "newcomer", name_fa: "تازه‌وارد", description: "به جایی‌رو خوش اومدی!", icon: "👋", condition_type: "profile_completed", condition_value: 1, sort_order: 1 },
  { slug: "active_foodie", name_fa: "شکمو فعال", description: "۱۰ ریویوی تأییدشده", icon: "🍴", condition_type: "approved_reviews_count", condition_value: 10, sort_order: 2 },
  { slug: "trusted_critic", name_fa: "منتقد قابل اعتماد", description: "۵۰ رأی مفید", icon: "🎖️", condition_type: "helpful_votes_received", condition_value: 50, sort_order: 3 },
  { slug: "burger_expert", name_fa: "برگرشناس", description: "۵ ریویوی برگر", icon: "🍔", condition_type: "approved_reviews_with_tag:burger", condition_value: 5, sort_order: 4 },
  { slug: "cafe_hopper", name_fa: "کافه‌گرد", description: "۱۰ ریویوی کافه", icon: "☕", condition_type: "approved_reviews_on_type:cafe", condition_value: 10, sort_order: 5 },
  { slug: "discoverer", name_fa: "کشف‌کننده", description: "۳ وندور تأییدشده", icon: "🧭", condition_type: "approved_submissions_count", condition_value: 3, sort_order: 6 },
  { slug: "event_goer", name_fa: "ایونت‌باز", description: "۵ ایونت", icon: "🎟️", condition_type: "events_attended_count", condition_value: 5, sort_order: 7 },
  { slug: "tehran_guide", name_fa: "راهنمای تهران", description: "امتیاز ۱۰۰۰+", icon: "🗺️", condition_type: "reputation_score", condition_value: 1000, sort_order: 8 },
];

// ---------------- vendors ----------------

type VSeed = {
  slug: string; name: string; type: "restaurant" | "cafe" | "fast_food" | "juice_ice_cream";
  neighborhood: string; address: string; lat: number; lng: number; price: number;
  desc: string; tags: string[]; ig?: string;
};

const vendors: VSeed[] = [
  { slug: "kababsara-valiasr", name: "کبابسرای ولیعصر", type: "restaurant", neighborhood: "ولیعصر", address: "خ ولیعصر، بالاتر از پارک‌وی", lat: 35.797, lng: 51.411, price: 3, desc: "چلوکباب و خورشت‌های اصیل ایرانی با فضای سنتی و دنج.", tags: ["persian", "gathering", "parking"] },
  { slug: "burger-lab-yousefabad", name: "برگر لب", type: "fast_food", neighborhood: "یوسف‌آباد", address: "یوسف‌آباد، خ سیدجمال‌الدین", lat: 35.735, lng: 51.405, price: 2, desc: "برگرهای دست‌ساز با گوشت تازه؛ پاتوق برگردوست‌ها.", tags: ["burger", "lively", "budget", "delivery"] },
  { slug: "cafe-naderi-enghelab", name: "کافه نادری نو", type: "cafe", neighborhood: "انقلاب", address: "خ انقلاب، نرسیده به فردوسی", lat: 35.701, lng: 51.418, price: 2, desc: "کافه‌ای با حال‌وهوای قدیم تهران؛ مناسب کتاب خوندن و کار.", tags: ["coffee", "cozy", "work", "wifi"] },
  { slug: "pizza-rooma-tajrish", name: "پیتزا روما", type: "fast_food", neighborhood: "تجریش", address: "تجریش، خ ولیعصر", lat: 35.804, lng: 51.434, price: 2, desc: "پیتزای ایتالیایی با خمیر نازک و فر هیزمی.", tags: ["pizza", "lively", "delivery"] },
  { slug: "shamshiri-saadatabad", name: "شمشیری سعادت‌آباد", type: "restaurant", neighborhood: "سعادت‌آباد", address: "سعادت‌آباد، میدان کاج", lat: 35.785, lng: 51.376, price: 3, desc: "کباب کوبیده‌ی معروف با برنج ایرانی.", tags: ["persian", "gathering", "parking"] },
  { slug: "lamiz-coffee-valiasr", name: "لمیز کافی", type: "cafe", neighborhood: "ولیعصر", address: "ولیعصر، نرسیده به ونک", lat: 35.762, lng: 51.41, price: 3, desc: "قهوه‌ی تخصصی و فضای مدرن؛ عالی برای دیت.", tags: ["coffee", "date", "luxury", "wifi"], ig: "lamiz" },
  { slug: "fast-burger-enghelab", name: "فست برگر", type: "fast_food", neighborhood: "انقلاب", address: "انقلاب، خ ۱۶ آذر", lat: 35.703, lng: 51.394, price: 1, desc: "ساندویچ و برگر اقتصادی محبوب دانشجوها.", tags: ["burger", "budget", "lively"] },
  { slug: "bastani-akbar-mashti", name: "بستنی اکبر مشتی", type: "juice_ice_cream", neighborhood: "تجریش", address: "تجریش، بازار", lat: 35.806, lng: 51.43, price: 2, desc: "بستنی سنتی زعفرانی و فالوده‌ی افسانه‌ای.", tags: ["icecream", "lively"] },
  { slug: "abmive-tabarzin", name: "آبمیوه تبرزین", type: "juice_ice_cream", neighborhood: "یوسف‌آباد", address: "یوسف‌آباد، فاطمی", lat: 35.728, lng: 51.408, price: 1, desc: "آبمیوه و معجون تازه با میوه‌ی روز.", tags: ["icecream", "budget"] },
  { slug: "cafe-godot-mafia", name: "کافه گودو", type: "cafe", neighborhood: "ولیعصر", address: "ولیعصر، زرتشت", lat: 35.722, lng: 51.41, price: 2, desc: "کافه‌ای دنج با اتاق بازی؛ پاتوق شب‌های مافیا.", tags: ["coffee", "mafia", "gathering", "cozy"] },
  { slug: "sportbar-azadi", name: "اسپرت‌بار آزادی", type: "restaurant", neighborhood: "سعادت‌آباد", address: "سعادت‌آباد، سرو غربی", lat: 35.78, lng: 51.37, price: 3, desc: "نمایش زنده‌ی فوتبال روی پرده‌ی بزرگ با غذا و نوشیدنی.", tags: ["football", "lively", "gathering"] },
  { slug: "haft-khan-restaurant", name: "رستوران هفت‌خوان", type: "restaurant", neighborhood: "سعادت‌آباد", address: "سعادت‌آباد، بلوار دریا", lat: 35.776, lng: 51.368, price: 4, desc: "رستوران لوکس با منوی متنوع ایرانی و فرنگی.", tags: ["persian", "luxury", "date", "parking"] },
  { slug: "cafe-vienna-tajrish", name: "کافه وین", type: "cafe", neighborhood: "تجریش", address: "تجریش، خ فنا خسرو", lat: 35.8, lng: 51.426, price: 3, desc: "کافه‌ای آرام با کیک‌های خانگی و چای دمنوش.", tags: ["coffee", "cozy", "date", "wifi"] },
  { slug: "pizza-italia-valiasr", name: "پیتزا ایتالیا", type: "fast_food", neighborhood: "ولیعصر", address: "ولیعصر، توانیر", lat: 35.755, lng: 51.41, price: 2, desc: "پیتزا و پاستا با طعم اصیل ایتالیایی.", tags: ["pizza", "delivery", "gathering"] },
  { slug: "sobhane-khane", name: "خانه صبحانه", type: "cafe", neighborhood: "یوسف‌آباد", address: "یوسف‌آباد، کرمان", lat: 35.732, lng: 51.41, price: 2, desc: "صبحانه‌ی کامل ایرانی و فرنگی از صبح زود.", tags: ["breakfast", "cozy", "wifi"] },
  { slug: "kebab-bahar-enghelab", name: "کباب بهار", type: "restaurant", neighborhood: "انقلاب", address: "انقلاب، خ بهار", lat: 35.71, lng: 51.43, price: 2, desc: "کباب و جوجه‌ی اقتصادی و خوش‌طعم.", tags: ["persian", "budget"] },
  { slug: "creamery-saadatabad", name: "کریمری", type: "juice_ice_cream", neighborhood: "سعادت‌آباد", address: "سعادت‌آباد، میدان کاج", lat: 35.787, lng: 51.378, price: 3, desc: "بستنی‌های ایتالیایی و میلک‌شیک‌های خاص.", tags: ["icecream", "date", "luxury"] },
  { slug: "burger-house-tajrish", name: "برگرهاوس", type: "fast_food", neighborhood: "تجریش", address: "تجریش، خ شریعتی", lat: 35.797, lng: 51.435, price: 3, desc: "برگرهای گورمه با نان بریوش.", tags: ["burger", "luxury", "date"] },
  { slug: "cafe-ketab-valiasr", name: "کافه‌کتاب", type: "cafe", neighborhood: "ولیعصر", address: "ولیعصر، نزدیک تئاتر شهر", lat: 35.7, lng: 51.408, price: 2, desc: "کافه‌کتاب‌فروشی دنج برای کار و مطالعه.", tags: ["coffee", "work", "cozy", "wifi"] },
  { slug: "dizi-sara-bazaar", name: "دیزی‌سرای بازار", type: "restaurant", neighborhood: "انقلاب", address: "بازار تهران", lat: 35.674, lng: 51.42, price: 1, desc: "دیزی سنتی در فضای قدیمی بازار.", tags: ["persian", "budget", "gathering"] },
  { slug: "juice-bar-vanak", name: "جوس‌بار ونک", type: "juice_ice_cream", neighborhood: "ولیعصر", address: "میدان ونک", lat: 35.76, lng: 51.41, price: 2, desc: "اسموتی و آبمیوه‌های سالم و رنگارنگ.", tags: ["icecream", "budget", "outdoor"] },
  { slug: "mafia-night-cafe", name: "کافه شب‌نشین", type: "cafe", neighborhood: "سعادت‌آباد", address: "سعادت‌آباد، علامه", lat: 35.781, lng: 51.372, price: 2, desc: "کافه‌ای با میزهای بزرگ و گرداننده‌ی حرفه‌ای مافیا.", tags: ["mafia", "gathering", "lively", "coffee"] },
];

const collectionsSeed = [
  { slug: "best-burgers-tehran", title: "برگرهای خوب تهران", desc: "اگه عاشق برگری، این لیست رو از دست نده.", featured: true, vendors: ["burger-lab-yousefabad", "fast-burger-enghelab", "burger-house-tajrish", "pizza-italia-valiasr"] },
  { slug: "cafes-for-date", title: "کافه‌های مناسب دیت", desc: "جاهای دنج و خاص برای یه قرار خوب.", featured: true, vendors: ["lamiz-coffee-valiasr", "cafe-vienna-tajrish", "creamery-saadatabad"] },
  { slug: "football-spots", title: "رستوران‌هایی برای دیدن فوتبال", desc: "بازی رو روی پرده‌ی بزرگ ببین.", featured: true, vendors: ["sportbar-azadi", "fast-burger-enghelab"] },
  { slug: "mafia-places", title: "جاهای مافیا", desc: "بهترین کافه‌ها برای شب مافیا.", featured: true, vendors: ["cafe-godot-mafia", "mafia-night-cafe"] },
  { slug: "budget-spots", title: "جاهای اقتصادی", desc: "خوشمزه و سبک برای جیب.", featured: false, vendors: ["fast-burger-enghelab", "kebab-bahar-enghelab", "dizi-sara-bazaar", "abmive-tabarzin"] },
  { slug: "cozy-cafes", title: "کافه‌های دنج", desc: "آروم، گرم و مناسب کار و کتاب.", featured: true, vendors: ["cafe-naderi-enghelab", "cafe-ketab-valiasr", "sobhane-khane", "cafe-vienna-tajrish"] },
];

const usersSeed = [
  { phone: "+989121111111", name: "سارا محمدی", interests: ["food_burger", "vibe_date", "gen_music"], nb: "ولیعصر" },
  { phone: "+989122222222", name: "علی رضایی", interests: ["food_cafe", "vibe_mafia", "gen_game", "food_coffee"], nb: "سعادت‌آباد" },
  { phone: "+989123333333", name: "نگار احمدی", interests: ["food_coffee", "vibe_cozy", "gen_book", "food_breakfast"], nb: "یوسف‌آباد" },
  { phone: "+989124444444", name: "رضا کریمی", interests: ["vibe_football", "food_persian", "gen_sport"], nb: "انقلاب" },
  { phone: "+989125555555", name: "مریم حسینی", interests: ["food_icecream", "vibe_date", "gen_art", "food_pizza"], nb: "تجریش" },
  { phone: "+989126666666", name: "امیر تهرانی", interests: ["food_burger", "food_persian", "vibe_budget"], nb: "ولیعصر" },
];

async function main() {
  console.log("🌱 wiping...");
  await wipe();

  console.log("🌱 interests, tags, badges...");
  await prisma.interest.createMany({ data: interests.map((i, idx) => ({ ...i, sort_order: idx })) });
  await prisma.tag.createMany({ data: tags.map((t) => ({ ...t, usage_count: 0 } as Prisma.TagCreateManyInput)) });
  await prisma.badge.createMany({ data: badges });

  const tagMap = new Map((await prisma.tag.findMany()).map((t) => [t.slug, t.id]));
  const interestMap = new Map((await prisma.interest.findMany()).map((i) => [i.slug, i.id]));

  // -------- users --------
  console.log("🌱 users...");
  const superAdmin = await prisma.user.create({
    data: {
      phone_number: process.env.SEED_ADMIN_PHONE || "+989120000000",
      phone_verified_at: new Date(),
      display_name: process.env.SEED_ADMIN_NAME || "مدیر جایی‌رو",
      role: "super_admin",
      city: "tehran",
      profile_completion: 100,
    },
  });
  const admin = await prisma.user.create({
    data: {
      phone_number: "+989120000001",
      phone_verified_at: new Date(),
      display_name: "ادمین محتوا",
      role: "admin",
      city: "tehran",
      profile_completion: 100,
    },
  });

  const users = [];
  for (const u of usersSeed) {
    const user = await prisma.user.create({
      data: {
        phone_number: u.phone,
        phone_verified_at: new Date(),
        display_name: u.name,
        city: "tehran",
        neighborhood: u.nb,
        age_range: pick(["18_24", "25_34", "35_44"], u.name.length),
        profile_completion: 80,
        interests: {
          create: u.interests.filter((s) => interestMap.has(s)).map((s) => ({ interest_id: interestMap.get(s)! })),
        },
      },
    });
    users.push(user);
  }

  // -------- vendors --------
  console.log("🌱 vendors + menus...");
  const vendorMap = new Map<string, string>();
  for (const v of vendors) {
    const vendor = await prisma.vendor.create({
      data: {
        slug: v.slug,
        name: v.name,
        vendor_type: v.type,
        status: "active",
        description: v.desc,
        address: v.address,
        neighborhood: v.neighborhood,
        latitude: new Prisma.Decimal(v.lat),
        longitude: new Prisma.Decimal(v.lng),
        phone: "021" + Math.floor(10000000 + Math.random() * 89999999),
        price_range: v.price,
        instagram_handle: v.ig ?? null,
        created_by: admin.id,
        opening_hours: { sat_thu: "10:00-23:00", fri: "12:00-23:00" },
        tags: { create: v.tags.filter((s) => tagMap.has(s)).map((s) => ({ tag_id: tagMap.get(s)! })) },
      },
    });
    vendorMap.set(v.slug, vendor.id);

    // hero media
    const media = await prisma.mediaAsset.create({
      data: { owner_type: "vendor", owner_id: vendor.id, url: photoOr("vendors", v.slug, img(v.type)), alt: v.name, uploaded_by: admin.id },
    });
    await prisma.vendor.update({ where: { id: vendor.id }, data: { hero_media_id: media.id } });

    // a couple menu items
    await prisma.menuItem.createMany({
      data: [
        { vendor_id: vendor.id, name: "آیتم ویژه", price: new Prisma.Decimal((v.price + 1) * 250000), is_signature: true, sort_order: 0, category: "محبوب" },
        { vendor_id: vendor.id, name: "نوشیدنی", price: new Prisma.Decimal(180000), sort_order: 1, category: "نوشیدنی" },
      ],
    });
  }

  // tag usage_count
  for (const [slug, id] of tagMap) {
    const c = await prisma.vendorTag.count({ where: { tag_id: id } });
    if (c) await prisma.tag.update({ where: { id }, data: { usage_count: c } });
    void slug;
  }

  // -------- collections --------
  console.log("🌱 collections...");
  for (const [idx, c] of collectionsSeed.entries()) {
    const col = await prisma.collection.create({
      data: {
        slug: c.slug,
        title: c.title,
        description: c.desc,
        is_featured: c.featured,
        is_public: true,
        sort_order: idx,
        created_by: admin.id,
        vendors_count: c.vendors.length,
        vendors: {
          create: c.vendors
            .filter((s) => vendorMap.has(s))
            .map((s, order) => ({ vendor_id: vendorMap.get(s)!, sort_order: order })),
        },
      },
    });
    const cover = await prisma.mediaAsset.create({
      data: { owner_type: "collection", owner_id: col.id, url: photoOr("collections", c.slug, img("collection")), alt: c.title, uploaded_by: admin.id },
    });
    await prisma.collection.update({ where: { id: col.id }, data: { cover_media_id: cover.id } });
  }

  // -------- events --------
  console.log("🌱 events...");
  const now = Date.now();
  const day = 86400000;
  const eventsSeed = [
    { slug: "football-derby-azadi", title: "پخش زنده‌ی دربی", type: "football" as const, vendor: "sportbar-azadi", inDays: 2, dur: 3 },
    { slug: "mafia-night-godot", title: "شب مافیا — گودو", type: "mafia" as const, vendor: "cafe-godot-mafia", inDays: 1, dur: 4 },
    { slug: "live-music-vienna", title: "موسیقی زنده‌ی جاز", type: "music" as const, vendor: "cafe-vienna-tajrish", inDays: 4, dur: 2 },
    { slug: "burger-discount-lab", title: "تخفیف ۳۰٪ برگر لب", type: "discount" as const, vendor: "burger-lab-yousefabad", inDays: 0, dur: 24 },
    { slug: "special-menu-haftkhan", title: "منوی ویژه‌ی پاییز", type: "special_menu" as const, vendor: "haft-khan-restaurant", inDays: 6, dur: 48 },
    { slug: "coffee-tasting-lamiz", title: "تستینگ قهوه", type: "tasting" as const, vendor: "lamiz-coffee-valiasr", inDays: 5, dur: 2 },
    { slug: "gathering-shabneshin", title: "دورهمی بازی", type: "gathering" as const, vendor: "mafia-night-cafe", inDays: 3, dur: 5 },
    { slug: "mafia-night-shabneshin", title: "شب مافیای حرفه‌ای", type: "mafia" as const, vendor: "mafia-night-cafe", inDays: 8, dur: 4 },
  ];
  const eventIds: string[] = [];
  for (const [idx, e] of eventsSeed.entries()) {
    const start = new Date(now + e.inDays * day + 18 * 3600000);
    const ev = await prisma.event.create({
      data: {
        slug: e.slug,
        title: e.title,
        event_type: e.type,
        status: "active",
        vendor_id: vendorMap.get(e.vendor) ?? null,
        description: "یه ایونت خاص که نباید از دستش بدی. منتظرتیم!",
        start_time: start,
        end_time: new Date(start.getTime() + e.dur * 3600000),
        reservation_required: idx % 3 === 0,
        capacity: idx % 2 === 0 ? 30 : null,
        created_by: admin.id,
      },
    });
    eventIds.push(ev.id);
    const cover = await prisma.mediaAsset.create({
      data: { owner_type: "event", owner_id: ev.id, url: photoOr("events", e.slug, img("event")), alt: e.title, uploaded_by: admin.id },
    });
    await prisma.event.update({ where: { id: ev.id }, data: { cover_media_id: cover.id } });
  }

  // -------- reviews + votes --------
  console.log("🌱 reviews + votes...");
  const sentimentTags = ["tasty", "worth_it", "good_service", "would_return", "pricey"];
  const expTypes = ["dine_in", "date", "gathering", "football", "mafia", "breakfast", "order"] as const;
  const vendorSlugs = [...vendorMap.keys()];

  const approvedReviews: { id: string; authorId: string }[] = [];
  let reviewSeq = 0;
  // ~18 approved reviews spread across vendors+users
  for (let i = 0; i < 18; i++) {
    const vSlug = pick(vendorSlugs, i);
    const author = pick(users, i + 1);
    const rating = 3 + (i % 3); // 3..5
    const r = await prisma.review.create({
      data: {
        vendor_id: vendorMap.get(vSlug)!,
        user_id: author.id,
        rating,
        food_rating: rating,
        value_rating: 3 + (i % 2),
        atmosphere_rating: 3 + ((i + 1) % 3),
        service_rating: 3 + (i % 3),
        experience_type: pick([...expTypes], i),
        text: pick(
          [
            "تجربه‌ی خیلی خوبی بود، حتماً دوباره می‌رم. کیفیت غذا عالی بود.",
            "فضاش دنج بود ولی یکم شلوغ. در کل راضی بودم.",
            "قیمت‌ها منصفانه بود و برخورد پرسنل گرم. پیشنهاد می‌کنم.",
            "برای دیت عالیه، نور و موزیک خوبی داشت.",
            "غذا خوب بود ولی سرویس یکم کند بود.",
          ],
          i,
        ),
        status: "approved",
        moderated_by: admin.id,
        moderated_at: new Date(),
        created_at: new Date(now - (i + 1) * day),
        tags: {
          create: [pick(sentimentTags, i), pick(sentimentTags, i + 2)]
            .filter((s, idx, arr) => arr.indexOf(s) === idx && tagMap.has(s))
            .map((s) => ({ tag_id: tagMap.get(s)! })),
        },
      },
    });
    approvedReviews.push({ id: r.id, authorId: author.id });
    reviewSeq++;
  }

  // ~5 pending reviews (for moderation queue)
  for (let i = 0; i < 5; i++) {
    const vSlug = pick(vendorSlugs, i + 3);
    const author = pick(users, i);
    await prisma.review.create({
      data: {
        vendor_id: vendorMap.get(vSlug)!,
        user_id: author.id,
        rating: 4,
        experience_type: pick([...expTypes], i),
        text: "این ریویو هنوز تأیید نشده و باید توسط ادمین بررسی شود.",
        status: "pending",
        tags: { create: [{ tag_id: tagMap.get("tasty")! }] },
      },
    });
    reviewSeq++;
  }

  // votes: each approved review gets votes from other users (no self-vote, unique)
  for (const [i, rev] of approvedReviews.entries()) {
    const voters = users.filter((u) => u.id !== rev.authorId);
    const n = 2 + (i % 3);
    for (let j = 0; j < n && j < voters.length; j++) {
      const voter = voters[(i + j) % voters.length];
      const vote_type = (i + j) % 4 === 0 ? "not_helpful" : "helpful";
      await prisma.reviewVote.upsert({
        where: { review_id_user_id: { review_id: rev.id, user_id: voter.id } },
        create: { review_id: rev.id, user_id: voter.id, vote_type },
        update: { vote_type },
      });
    }
    // update denormalized counts on the review
    const [h, nh] = await Promise.all([
      prisma.reviewVote.count({ where: { review_id: rev.id, vote_type: "helpful" } }),
      prisma.reviewVote.count({ where: { review_id: rev.id, vote_type: "not_helpful" } }),
    ]);
    await prisma.review.update({ where: { id: rev.id }, data: { helpful_votes_count: h, not_helpful_votes_count: nh } });
  }

  // -------- vendor save / actions --------
  console.log("🌱 saves + actions...");
  for (const [i, u] of users.entries()) {
    const s1 = pick(vendorSlugs, i);
    const s2 = pick(vendorSlugs, i + 5);
    await prisma.savedVendor.create({ data: { user_id: u.id, vendor_id: vendorMap.get(s1)! } });
    await prisma.userVendorAction.create({ data: { user_id: u.id, vendor_id: vendorMap.get(s2)!, action_type: "want_to_go" } });
    await prisma.userVendorAction.create({ data: { user_id: u.id, vendor_id: vendorMap.get(s1)!, action_type: "visited" } });
    if (eventIds[i]) await prisma.eventUserAction.create({ data: { user_id: u.id, event_id: eventIds[i], action_type: "going" } });
  }

  // -------- vendor submissions --------
  console.log("🌱 submissions...");
  await prisma.vendorSubmission.createMany({
    data: [
      { submitted_by: users[0].id, name: "کافه جدید نیاوران", vendor_type: "cafe", neighborhood: "نیاوران", address: "نیاوران، جماران", note: "تازه باز شده، قهوه‌ش خوبه", suggested_tags: ["coffee", "cozy"], user_has_experience: true, status: "pending" },
      { submitted_by: users[1].id, name: "فست‌فود ستارخان", vendor_type: "fast_food", neighborhood: "ستارخان", note: "ساندویچ‌های خوبی داره", suggested_tags: ["burger"], user_has_experience: true, status: "pending" },
      { submitted_by: users[2].id, name: "آبمیوه میرداماد", vendor_type: "juice_ice_cream", neighborhood: "میرداماد", status: "needs_more_info", admin_note: "آدرس دقیق لازم است" },
    ],
  });

  // one already-approved submission -> creates a vendor + reputation for submitter
  const approvedSubVendor = await prisma.vendor.create({
    data: {
      slug: "cafe-darband-approved",
      name: "کافه دربند",
      vendor_type: "cafe",
      status: "active",
      neighborhood: "دربند",
      address: "دربند، ابتدای جاده",
      latitude: new Prisma.Decimal(35.83),
      longitude: new Prisma.Decimal(51.42),
      price_range: 2,
      description: "کافه‌ای با چشم‌انداز کوه؛ پیشنهادشده توسط کاربران.",
      created_by: users[3].id,
      tags: { create: [{ tag_id: tagMap.get("coffee")! }, { tag_id: tagMap.get("outdoor")! }] },
    },
  });
  await prisma.vendorSubmission.create({
    data: {
      submitted_by: users[3].id,
      name: "کافه دربند",
      vendor_type: "cafe",
      neighborhood: "دربند",
      status: "approved",
      created_vendor_id: approvedSubVendor.id,
      reviewed_by: admin.id,
      reviewed_at: new Date(),
      admin_note: "تأیید شد، ممنون!",
      user_has_experience: true,
    },
  });

  // -------- reports --------
  console.log("🌱 reports...");
  const someVendorId = vendorMap.get("dizi-sara-bazaar")!;
  await prisma.report.create({ data: { reporter_id: users[0].id, entity_type: "vendor", entity_id: someVendorId, reason: "closed_place", details: "فکر کنم تعطیل شده.", status: "open" } });
  await prisma.report.create({ data: { reporter_id: users[1].id, entity_type: "vendor", entity_id: vendorMap.get("kebab-bahar-enghelab")!, reason: "wrong_address", details: "آدرس درست نیست.", status: "open" } });

  // -------- chatbot prompts --------
  await prisma.chatbotPrompt.createMany({
    data: [
      { user_id: users[0].id, prompt_text: "برای دیت کجا برم؟", detected_intent: "find_date_spot" },
      { user_id: null, prompt_text: "بهترین برگر تهران کجاست؟", detected_intent: "find_burger", session_id: "guest-1" },
    ],
  });

  // ===================== reputation, counters, ranks, badges =====================
  console.log("🌱 computing reputation...");
  const allUsers = await prisma.user.findMany({ where: { role: "user" } });
  for (const u of allUsers) {
    const [approvedReviewsCount, helpful, notHelpful, approvedSubs, validReports] = await Promise.all([
      prisma.review.count({ where: { user_id: u.id, status: "approved", deleted_at: null } }),
      prisma.reviewVote.count({ where: { vote_type: "helpful", review: { user_id: u.id } } }),
      prisma.reviewVote.count({ where: { vote_type: "not_helpful", review: { user_id: u.id } } }),
      prisma.vendorSubmission.count({ where: { submitted_by: u.id, status: "approved" } }),
      prisma.report.count({ where: { reporter_id: u.id, status: "resolved", is_valid: true } }),
    ]);

    const score = Math.max(0, 10 * approvedReviewsCount + 3 * helpful - 1 * notHelpful + 25 * approvedSubs + 5 * validReports);

    // ledger entries (audit)
    const ledger: Prisma.ReputationLedgerCreateManyInput[] = [];
    if (approvedReviewsCount) ledger.push({ user_id: u.id, source_type: "review_approved", delta: 10 * approvedReviewsCount, reason: "ریویوهای تأییدشده" });
    if (helpful) ledger.push({ user_id: u.id, source_type: "vote_received", delta: 3 * helpful, reason: "رأی‌های مفید" });
    if (notHelpful) ledger.push({ user_id: u.id, source_type: "vote_received", delta: -1 * notHelpful, reason: "رأی‌های غیرمفید" });
    if (approvedSubs) ledger.push({ user_id: u.id, source_type: "submission_approved", delta: 25 * approvedSubs, reason: "وندورهای تأییدشده" });
    if (ledger.length) await prisma.reputationLedger.createMany({ data: ledger });

    await prisma.user.update({
      where: { id: u.id },
      data: {
        approved_reviews_count: approvedReviewsCount,
        helpful_votes_received: helpful,
        not_helpful_votes_received: notHelpful,
        approved_submissions_count: approvedSubs,
        valid_reports_count: validReports,
        reputation_score: score,
      },
    });
  }

  // ranks
  const ranked = await prisma.user.findMany({ where: { role: "user", deleted_at: null }, orderBy: [{ reputation_score: "desc" }, { created_at: "asc" }] });
  for (const [i, u] of ranked.entries()) {
    await prisma.user.update({ where: { id: u.id }, data: { reputation_rank: i + 1 } });
  }

  // denormalized vendor counters
  console.log("🌱 vendor counters...");
  for (const id of vendorMap.values()) {
    const agg = await prisma.review.aggregate({ where: { vendor_id: id, status: "approved", deleted_at: null }, _avg: { rating: true }, _count: true });
    const [saves, visited, want] = await Promise.all([
      prisma.savedVendor.count({ where: { vendor_id: id } }),
      prisma.userVendorAction.count({ where: { vendor_id: id, action_type: "visited" } }),
      prisma.userVendorAction.count({ where: { vendor_id: id, action_type: "want_to_go" } }),
    ]);
    await prisma.vendor.update({
      where: { id },
      data: {
        avg_rating: new Prisma.Decimal((agg._avg.rating ?? 0).toFixed(2)),
        reviews_count: agg._count,
        saves_count: saves,
        visited_count: visited,
        want_to_go_count: want,
      },
    });
  }

  // event counters
  for (const id of eventIds) {
    const [interested, going, went] = await Promise.all([
      prisma.eventUserAction.count({ where: { event_id: id, action_type: "interested" } }),
      prisma.eventUserAction.count({ where: { event_id: id, action_type: "going" } }),
      prisma.eventUserAction.count({ where: { event_id: id, action_type: "went" } }),
    ]);
    await prisma.event.update({ where: { id }, data: { interested_count: interested, going_count: going, went_count: went } });
  }

  // badges: award newcomer to onboarded users + any threshold-qualifying
  console.log("🌱 badges...");
  const badgeRows = await prisma.badge.findMany();
  const newcomer = badgeRows.find((b) => b.slug === "newcomer")!;
  for (const u of allUsers) {
    if (u.profile_completion >= 50 && u.display_name) {
      await prisma.userBadge.upsert({
        where: { user_id_badge_id: { user_id: u.id, badge_id: newcomer.id } },
        create: { user_id: u.id, badge_id: newcomer.id },
        update: {},
      });
    }
  }

  console.log("✅ seed complete.");
  console.log(`   super_admin: ${superAdmin.phone_number}  | admin: ${admin.phone_number}`);
  console.log(`   users: ${users.map((u) => u.phone_number).join(", ")}`);
  console.log(`   OTP (dev): ${process.env.OTP_DEV_CODE || "123456"}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
