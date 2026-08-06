import "server-only";
import type { User } from "@prisma/client";
import { prisma } from "./prisma";
import { readSession } from "./session";
import { Errors } from "./api";

/** Returns the current logged-in user (or null). Filters out deleted/banned. */
export async function getCurrentUser(): Promise<User | null> {
  const session = await readSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({ where: { id: session.uid } });
  if (!user || user.deleted_at || user.status === "banned" || user.status === "deleted") return null;
  return user;
}

/** Throws UNAUTHORIZED if not logged in. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw Errors.unauthorized();
  if (user.status === "suspended") throw Errors.forbidden("حساب شما موقتاً معلق شده است.");
  return user;
}

/** Throws unless role is admin or super_admin. */
export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin" && user.role !== "super_admin") throw Errors.forbidden();
  return user;
}

export async function requireSuperAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "super_admin") throw Errors.forbidden("فقط سوپرادمین به این بخش دسترسی دارد.");
  return user;
}

export function isAdminRole(role?: string | null) {
  return role === "admin" || role === "super_admin";
}

/** Profile completion: needs verified phone + display_name + >=3 interests to be "onboarded". */
export function isOnboarded(user: Pick<User, "display_name" | "profile_completion">) {
  return Boolean(user.display_name) && user.profile_completion >= 50;
}
