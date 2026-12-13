"use client";

import * as React from "react";
import Link from "next/link";
import { Tabs } from "@/components/ui/Tabs";
import { ReviewCard, type ReviewCardData } from "@/components/cards/ReviewCard";
import { VendorCard, type VendorCardData } from "@/components/cards/VendorCard";
import { EmptyState } from "@/components/ui/states";
import { StatusPill, statusTone } from "@/components/ui/Tag";
import { buttonClasses } from "@/components/ui/Button";
import { submissionStatusLabels, vendorTypeLabels, vendorTypeEmoji } from "@/lib/labels";
import { timeAgoFa } from "@/lib/format";

export type ProfileSubmission = {
  id: string;
  name: string;
  vendor_type: string;
  neighborhood: string | null;
  status: string;
  created_at: string;
  created_vendor_slug: string | null;
};

type TabKey = "reviews" | "saved" | "want_to_go" | "visited" | "submissions";

function VendorGrid({ items, empty }: { items: VendorCardData[]; empty: React.ReactNode }) {
  if (items.length === 0) return <>{empty}</>;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((v) => (
        <VendorCard key={v.slug} vendor={v} />
      ))}
    </div>
  );
}

export function ProfileTabs({
  reviews,
  saved,
  wantToGo,
  visited,
  submissions,
}: {
  reviews: ReviewCardData[];
  saved: VendorCardData[];
  wantToGo: VendorCardData[];
  visited: VendorCardData[];
  submissions: ProfileSubmission[];
}) {
  const [active, setActive] = React.useState<TabKey>("reviews");

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: "reviews", label: "ریویوهای من", count: reviews.length },
    { key: "saved", label: "ذخیره‌ها", count: saved.length },
    { key: "want_to_go", label: "می‌خوام برم", count: wantToGo.length },
    { key: "visited", label: "رفتم", count: visited.length },
    { key: "submissions", label: "جاهایی که پیشنهاد دادم", count: submissions.length },
  ];

  return (
    <div>
      <Tabs tabs={tabs} value={active} onChange={(k) => setActive(k as TabKey)} />
      <div className="mt-5">
        {active === "reviews" &&
          (reviews.length === 0 ? (
            <EmptyState
              icon="✍️"
              title="هنوز ریویویی ننوشتی"
              description="اولین تجربه‌ت رو ثبت کن تا اینجا ببینیش."
              action={
                <Link href="/#map" className={buttonClasses("primary", "md")}>
                  پیدا کردن یه جا
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} showStatus />
              ))}
            </div>
          ))}

        {active === "saved" && (
          <VendorGrid
            items={saved}
            empty={
              <EmptyState
                icon="★"
                title="چیزی ذخیره نکردی"
                description="جاهایی که دوست داری رو ذخیره کن تا بعداً راحت پیداشون کنی."
              />
            }
          />
        )}

        {active === "want_to_go" && (
          <VendorGrid
            items={wantToGo}
            empty={
              <EmptyState
                icon="🧭"
                title="لیست «می‌خوام برم» خالیه"
                description="جاهایی که می‌خوای امتحان کنی رو اینجا جمع کن."
              />
            }
          />
        )}

        {active === "visited" && (
          <VendorGrid
            items={visited}
            empty={
              <EmptyState
                icon="✅"
                title="هنوز جایی رو علامت نزدی"
                description="جاهایی که رفتی رو علامت بزن تا تاریخچه‌ت ساخته بشه."
              />
            }
          />
        )}

        {active === "submissions" &&
          (submissions.length === 0 ? (
            <EmptyState
              icon="➕"
              title="جایی پیشنهاد ندادی"
              description="یه رستوران یا کافه که می‌شناسی رو معرفی کن و امتیاز بگیر."
              action={
                <Link href="/add-vendor" className={buttonClasses("primary", "md")}>
                  اضافه کردن جا
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {submissions.map((s) => {
                const inner = (
                  <div className="flex items-center gap-3 rounded-lg border border-ink-100 bg-surface p-3.5 transition hover:bg-ink-50">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xl">
                      {vendorTypeEmoji[s.vendor_type] ?? "🍽️"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-ink-800">{s.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-400">
                        <span>{vendorTypeLabels[s.vendor_type] ?? s.vendor_type}</span>
                        {s.neighborhood && (
                          <>
                            <span>·</span>
                            <span>{s.neighborhood}</span>
                          </>
                        )}
                        <span>·</span>
                        <span>{timeAgoFa(s.created_at)}</span>
                      </div>
                    </div>
                    <StatusPill tone={statusTone(s.status)}>
                      {submissionStatusLabels[s.status] ?? s.status}
                    </StatusPill>
                  </div>
                );
                return s.created_vendor_slug ? (
                  <Link key={s.id} href={`/vendors/${s.created_vendor_slug}`} className="block">
                    {inner}
                  </Link>
                ) : (
                  <div key={s.id}>{inner}</div>
                );
              })}
            </div>
          ))}
      </div>
    </div>
  );
}
