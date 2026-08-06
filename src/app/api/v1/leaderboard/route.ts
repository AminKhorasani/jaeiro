import { NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { getLeaderboard } from "@/server/queries";

export async function GET(req: NextRequest) {
  return handle(async () => {
    const period = req.nextUrl.searchParams.get("period") === "week" ? "week" : "all";
    const users = await getLeaderboard(period);
    return ok({ users });
  });
}
