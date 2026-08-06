"use client";
import * as React from "react";
import { Tabs } from "@/components/ui/Tabs";
import { VendorCard, type VendorCardData } from "@/components/cards/VendorCard";
import { EmptyState } from "@/components/ui/states";

type Trending = {
  mostSaved: VendorCardData[];
  topRated: VendorCardData[];
  mostReviewed: VendorCardData[];
  newest: VendorCardData[];
};

const TAB_KEYS = ["mostSaved", "topRated", "mostReviewed", "newest"] as const;
type TabKey = (typeof TAB_KEYS)[number];

const tabs: { key: TabKey; label: string }[] = [
  { key: "mostSaved", label: "بیشتر ذخیره‌شده" },
  { key: "topRated", label: "بهترین امتیاز" },
  { key: "mostReviewed", label: "بیشترین ریویو" },
  { key: "newest", label: "تازه اضافه‌شده" },
];

export function TrendsTabs({ trending }: { trending: Trending }) {
  const [active, setActive] = React.useState<TabKey>("mostSaved");
  const items = trending[active];

  return (
    <div>
      <Tabs tabs={tabs} value={active} onChange={(k) => setActive(k as TabKey)} />
      <div className="mt-4">
        {items.length === 0 ? (
          <EmptyState title="هنوز چیزی اینجا نیست" description="با ثبت تجربه‌ها این بخش پر می‌شه." />
        ) : (
          <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {items.map((v) => (
              <div key={v.slug} className="w-64 shrink-0 sm:w-auto">
                <VendorCard vendor={v} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
