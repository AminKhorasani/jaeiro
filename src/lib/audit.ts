import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

type Db = Prisma.TransactionClient | typeof prisma;

/** Append an admin audit log row (docs/10 §6). Append-only, never blocks the action fatally. */
export async function audit(
  db: Db,
  params: {
    adminId: string;
    action: string; // e.g. "review.approve", "vendor.edit", "user.ban", "reputation.adjust"
    entityType: string;
    entityId?: string | null;
    before?: unknown;
    after?: unknown;
    note?: string | null;
    ip?: string | null;
  },
): Promise<void> {
  try {
    await db.adminAuditLog.create({
      data: {
        admin_id: params.adminId,
        action: params.action,
        entity_type: params.entityType,
        entity_id: params.entityId ?? null,
        before: (params.before ?? undefined) as Prisma.InputJsonValue | undefined,
        after: (params.after ?? undefined) as Prisma.InputJsonValue | undefined,
        note: params.note ?? null,
        ip_address: params.ip ?? null,
      },
    });
  } catch (e) {
    console.warn("[audit] failed:", (e as Error).message);
  }
}
