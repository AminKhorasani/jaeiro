/** Slug generation. Transliterates spaces/punctuation; keeps Persian letters; adds a short suffix on demand. */
export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[‌‏‎]/g, "") // ZWNJ / RTL/LTR marks
    .replace(/[^a-z0-9؀-ۿ]+/g, "-") // keep latin + persian
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 140);
}

export function shortSuffix(len = 4): string {
  const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz";
  let out = "";
  for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

/** Ensures uniqueness via an existence check callback. */
export async function uniqueSlug(base: string, exists: (slug: string) => Promise<boolean>): Promise<string> {
  const root = slugify(base) || "item";
  if (!(await exists(root))) return root;
  for (let i = 0; i < 5; i++) {
    const candidate = `${root}-${shortSuffix()}`;
    if (!(await exists(candidate))) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}
