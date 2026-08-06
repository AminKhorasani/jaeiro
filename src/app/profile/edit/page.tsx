import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { Interest } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { interestCategoryLabels } from "@/lib/labels";
import { ProfileEditForm, type InterestGroup } from "./ProfileEditForm";

export const metadata: Metadata = { title: "ویرایش پروفایل" };
export const dynamic = "force-dynamic";

export default async function ProfileEditPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/profile/edit");

  const [interests, current] = await Promise.all([
    prisma.interest.findMany({
      where: { is_active: true },
      orderBy: [{ category: "asc" }, { sort_order: "asc" }, { name_fa: "asc" }],
    }),
    prisma.userInterest.findMany({ where: { user_id: user.id }, select: { interest_id: true } }),
  ]);

  // Group by category, preserving the label-map ordering (same as onboarding).
  const groups: InterestGroup[] = Object.keys(interestCategoryLabels)
    .map((category) => ({
      category,
      label: interestCategoryLabels[category],
      items: (interests as Interest[])
        .filter((i) => i.category === category)
        .map((i) => ({ id: i.id, name_fa: i.name_fa, icon: i.icon })),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="container-app max-w-2xl py-6">
      <ProfileEditForm
        groups={groups}
        initial={{
          display_name: user.display_name ?? "",
          age_range: user.age_range ?? "",
          neighborhood: user.neighborhood ?? "",
          occupation: user.occupation ?? "",
          bio: user.bio ?? "",
          interest_ids: (current as { interest_id: string }[]).map((c) => c.interest_id),
        }}
      />
    </div>
  );
}
