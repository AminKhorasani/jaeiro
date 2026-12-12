import { redirect } from "next/navigation";

/**
 * The map now lives in the home hero (app/_home/MapHero.tsx) — there is one map in the
 * product and everything on it works in place. Old /map links (and their ?tag= filter)
 * land on that map instead of a dead page.
 */
export default async function MapPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  redirect(sp.tag ? `/?tag=${encodeURIComponent(sp.tag)}#map` : "/#map");
}
