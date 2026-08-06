import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { AdminTable, type Column } from "@/components/admin/AdminTable";
import { StatusPill, statusTone } from "@/components/ui/Tag";
import { buttonClasses } from "@/components/ui/Button";
import { userStatusLabels, roleLabels, labelOr } from "@/lib/labels";
import { toFaDigits, formatJalali } from "@/lib/format";

export const dynamic = "force-dynamic";

type UserRow = {
  id: string;
  display_name: string;
  role: string;
  status: string;
  reputation_score: number;
  approved_reviews_count: number;
  created_at: string;
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;
  const where: Prisma.UserWhereInput = {};
  if (q) {
    where.OR = [
      { display_name: { contains: q, mode: "insensitive" } },
      { username: { contains: q, mode: "insensitive" } },
    ];
  }
  if (status && ["active", "suspended", "banned", "deleted"].includes(status)) {
    where.status = status as UserRow["status"] as never;
  }

  // Note: phone_number is intentionally NOT selected — never surfaced to the client.
  const users = await prisma.user.findMany({
    where,
    orderBy: { reputation_score: "desc" },
    take: 100,
    select: {
      id: true,
      display_name: true,
      role: true,
      status: true,
      reputation_score: true,
      approved_reviews_count: true,
      created_at: true,
    },
  });

  const rows: UserRow[] = users.map((u) => ({
    id: u.id,
    display_name: u.display_name || "بی‌نام",
    role: u.role,
    status: u.status,
    reputation_score: u.reputation_score,
    approved_reviews_count: u.approved_reviews_count,
    created_at: u.created_at.toISOString(),
  }));

  const columns: Column<UserRow>[] = [
    { key: "name", header: "کاربر", render: (u) => <span className="font-semibold text-ink-900">{u.display_name}</span> },
    { key: "role", header: "نقش", render: (u) => labelOr(roleLabels, u.role) },
    {
      key: "status",
      header: "وضعیت",
      render: (u) => <StatusPill tone={statusTone(u.status)}>{labelOr(userStatusLabels, u.status)}</StatusPill>,
    },
    { key: "rep", header: "امتیاز", render: (u) => toFaDigits(u.reputation_score) },
    { key: "reviews", header: "ریویو", render: (u) => toFaDigits(u.approved_reviews_count) },
    { key: "joined", header: "عضویت", render: (u) => formatJalali(u.created_at) },
  ];

  const statuses = ["", "active", "suspended", "banned", "deleted"];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-ink-900">کاربران</h1>

      <form className="flex flex-wrap gap-2" action="/admin/users">
        <input
          name="q"
          defaultValue={q || ""}
          placeholder="جستجو: نام / نام‌کاربری"
          className="input-base max-w-sm"
        />
        <select name="status" defaultValue={status || ""} className="input-base max-w-[10rem]">
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s === "" ? "همه وضعیت‌ها" : userStatusLabels[s]}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonClasses("outline", "md")}>
          جستجو
        </button>
      </form>

      <AdminTable
        columns={columns}
        rows={rows}
        rowKey={(u) => u.id}
        emptyLabel="کاربری پیدا نشد."
        actions={(u) => (
          <Link href={`/admin/users/${u.id}`} className="text-sm text-brand-600 hover:underline">
            مشاهده ›
          </Link>
        )}
      />
    </div>
  );
}
