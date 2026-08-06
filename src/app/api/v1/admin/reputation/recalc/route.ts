import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { recalcAll, recomputeRanks } from "@/lib/reputation";

export async function POST() {
  return handle(async () => {
    const admin = await requireAdmin();
    const count = await recalcAll();
    await recomputeRanks();

    await audit(prisma, {
      adminId: admin.id,
      action: "reputation.recalc_all",
      entityType: "system",
      after: { users: count },
      note: `محاسبه مجدد اعتبار ${count} کاربر`,
    });

    return ok({ users: count });
  });
}
