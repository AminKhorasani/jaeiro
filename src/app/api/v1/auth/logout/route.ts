import { handle, ok } from "@/lib/api";
import { destroySession } from "@/lib/session";

export async function POST() {
  return handle(async () => {
    await destroySession();
    return ok({ logged_out: true });
  });
}
