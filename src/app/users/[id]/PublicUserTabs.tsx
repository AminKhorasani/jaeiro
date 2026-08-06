"use client";

import * as React from "react";
import { Tabs } from "@/components/ui/Tabs";
import { ReviewCard, type ReviewCardData } from "@/components/cards/ReviewCard";
import { VendorCard, type VendorCardData } from "@/components/cards/VendorCard";
import { EmptyState } from "@/components/ui/states";

type TabKey = "reviews" | "vendors";

export function PublicUserTabs({
  reviews,
  vendors,
}: {
  reviews: ReviewCardData[];
  vendors: VendorCardData[];
}) {
  const [active, setActive] = React.useState<TabKey>("reviews");

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: "reviews", label: "ریویوها", count: reviews.length },
    { key: "vendors", label: "جاهایی که معرفی کرده", count: vendors.length },
  ];

  return (
    <div>
      <Tabs tabs={tabs} value={active} onChange={(k) => setActive(k as TabKey)} />
      <div className="mt-5">
        {active === "reviews" &&
          (reviews.length === 0 ? (
            <EmptyState icon="✍️" title="هنوز ریویوی تأییدشده‌ای نداره" />
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
            </div>
          ))}

        {active === "vendors" &&
          (vendors.length === 0 ? (
            <EmptyState icon="➕" title="جایی معرفی نکرده" />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {vendors.map((v) => (
                <VendorCard key={v.slug} vendor={v} />
              ))}
            </div>
          ))}
      </div>
    </div>
  );
}
