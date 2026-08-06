import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { Interest } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { interestCategoryLabels } from "@/lib/labels";
import { OnboardingForm, type InterestGroup } from "./OnboardingForm";
import { Logo } from "@/components/brand/Logo";

export const metadata: Metadata = { title: "تکمیل پروفایل" };
export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/onboarding");

  const [interests, current] = await Promise.all([
    prisma.interest.findMany({
      where: { is_active: true },
      orderBy: [{ category: "asc" }, { sort_order: "asc" }, { name_fa: "asc" }],
    }),
    prisma.userInterest.findMany({ where: { user_id: user.id }, select: { interest_id: true } }),
  ]);

  // Group interests by category, preserving the label-map ordering.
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
    <div className="container-app max-w-xl py-8">
      <div className="mb-6 flex flex-col items-center text-center">
        <Logo size={40} textClassName="text-lg" />
        <h1 className="mt-3 text-xl font-extrabold text-ink-900">پروفایلت رو کامل کن</h1>
        <p className="mt-1 text-sm text-ink-500">چند قدم کوتاه تا تجربه‌ی شخصی‌سازی‌شده‌ی جایی‌رو.</p>
      </div>
      <OnboardingForm
        groups={groups}
        defaultName={user.display_name ?? ""}
        defaultAgeRange={user.age_range ?? ""}
        defaultNeighborhood={user.neighborhood ?? ""}
        defaultOccupation={user.occupation ?? ""}
        initialInterestIds={(current as { interest_id: string }[]).map((c) => c.interest_id)}
      />
    </div>
  );
}
