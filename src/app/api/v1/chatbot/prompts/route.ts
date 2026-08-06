import { NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { enforceLimit, hoursAgo, LIMITS } from "@/lib/rate-limit";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { chatbotPromptSchema } from "@/lib/validation";
import { track } from "@/lib/analytics";
import { detectIntent, intentToCollectionSlugs } from "@/server/chatbot";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const u = await getCurrentUser();
    const body = chatbotPromptSchema.parse(await req.json());

    // Anonymous prompts are allowed. chatbot_prompts has no ip column, so unauthenticated
    // callers are limited by their client-supplied session_id. That is spoofable, which is
    // acceptable here: the endpoint only writes a waitlist row and returns public
    // collections. It exists to keep an honest browser from looping, not to stop a
    // determined attacker — that needs edge rate limiting (see IMPLEMENTATION_NOTES).
    const limitScope = u ? { user_id: u.id } : body.session_id ? { session_id: body.session_id } : null;
    if (limitScope) {
      await enforceLimit({
        count: () =>
          prisma.chatbotPrompt.count({ where: { created_at: { gte: hoursAgo(24) }, ...limitScope } }),
        max: LIMITS.chatbotPromptsPerDay,
        message: "امروز سوال‌های زیادی پرسیدی. فردا دوباره امتحان کن.",
      });
    }

    const intent = detectIntent(body.prompt_text);
    const slugs = intentToCollectionSlugs(intent);

    const collections = await prisma.collection.findMany({
      where: { slug: { in: slugs }, is_public: true, deleted_at: null },
      include: { cover_media: { select: { url: true } } },
    });
    // Preserve the mapped slug order.
    const ordered = slugs
      .map((s) => collections.find((c) => c.slug === s))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

    await prisma.chatbotPrompt.create({
      data: {
        user_id: u?.id ?? null,
        prompt_text: body.prompt_text,
        detected_intent: intent,
        suggested_collection_ids: ordered.map((c) => c.id),
        session_id: body.session_id ?? undefined,
      },
    });

    await track("chatbot_prompt_submitted", { userId: u?.id ?? null, properties: { intent } });

    return ok({
      intent,
      suggested_collections: ordered.map((c) => ({
        slug: c.slug,
        title: c.title,
        description: c.description,
        image: c.cover_media?.url ?? null,
      })),
    });
  });
}
