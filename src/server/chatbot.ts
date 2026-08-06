import "server-only";
import type { chatbot_intent } from "@prisma/client";

/** Naive keyword-based intent detection over the (Persian) prompt text. */
export function detectIntent(promptText: string): chatbot_intent {
  const t = promptText.toLowerCase();
  const has = (...words: string[]) => words.some((w) => t.includes(w));

  if (has("date", "دیت", "قرار", "دونفره", "رمانتیک")) return "find_date_spot";
  if (has("فوتبال", "بازی", "لیگ", "دربی")) return "find_football_spot";
  if (has("مافیا")) return "find_mafia_spot";
  if (has("ارزان", "اقتصادی", "ارزون", "کم‌هزینه", "کم هزینه")) return "find_cheap_spot";
  if (has("کافه", "کافی", "قهوه")) return "find_cafe";
  if (has("برگر", "همبرگر")) return "find_burger";
  if (has("صبحانه", "صبحونه")) return "find_breakfast";
  if (has("دورهمی", "دور همی", "جمع", "گروهی")) return "find_gathering";
  return "general";
}

/** Map a detected intent to a list of seed collection slugs to suggest. */
export function intentToCollectionSlugs(intent: chatbot_intent): string[] {
  switch (intent) {
    case "find_date_spot":
      return ["cafes-for-date", "cozy-cafes"];
    case "find_football_spot":
      return ["football-spots"];
    case "find_mafia_spot":
      return ["mafia-places"];
    case "find_cheap_spot":
      return ["budget-spots"];
    case "find_burger":
      return ["best-burgers-tehran"];
    case "find_cafe":
      return ["cozy-cafes", "cafes-for-date"];
    default:
      return ["cozy-cafes", "best-burgers-tehran"];
  }
}
