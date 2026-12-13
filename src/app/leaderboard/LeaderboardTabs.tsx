"use client";
import * as React from "react";
import Link from "next/link";
import { Tabs } from "@/components/ui/Tabs";
import { UserRankCard, type UserRankData } from "@/components/cards/UserRankCard";
import { EmptyState } from "@/components/ui/states";
import { Avatar } from "@/components/ui/Avatar";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

/** Podium order on screen (RTL): 2nd · 1st · 3rd, with rising heights. */
const podium = [
  { place: 2, h: "h-24", tone: "from-ink-100 to-ink-200", ring: "ring-ink-200", delay: "0.15s" },
  { place: 1, h: "h-32", tone: "from-[#FFD36B] to-warning", ring: "ring-warning", delay: "0s" },
  { place: 3, h: "h-16", tone: "from-brand-200 to-accent", ring: "ring-brand-200", delay: "0.3s" },
];

function Podium({ users }: { users: UserRankData[] }) {
  return (
    <div className="mb-6 flex items-end justify-center gap-3 rounded-3xl border border-ink-200/60 bg-gradient-to-b from-surface-warm to-surface px-3 pt-8 sm:gap-6">
      {podium.map((p) => {
        const u = users[p.place - 1];
        if (!u) return <div key={p.place} className="w-24 sm:w-32" />;
        return (
          <Link
            key={u.id}
            href={`/users/${u.id}`}
            className="group flex w-24 animate-fade-up flex-col items-center text-center sm:w-32"
            style={{ animationDelay: p.delay }}
          >
            <div className="relative">
              {p.place === 1 && (
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-2xl anim-bob" aria-hidden>
                  👑
                </span>
              )}
              <Avatar
                name={u.display_name}
                size={p.place === 1 ? 64 : 52}
                className={cn("ring-4 transition-transform duration-300 group-hover:scale-105", p.ring)}
              />
            </div>
            <div className="mt-2 line-clamp-1 text-sm font-bold text-ink-800">{u.display_name ?? "کاربر جایی‌رو"}</div>
            <div className="text-xs font-bold text-brand-600 tnum">{toFaDigits(u.reputation_score)} امتیاز</div>
            <div
              className={cn(
                "mt-2 flex w-full items-start justify-center rounded-t-2xl bg-gradient-to-b pt-2 text-2xl font-black text-white shadow-inner",
                p.tone,
                p.h,
              )}
            >
              {toFaDigits(p.place)}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export function LeaderboardTabs({ all, week }: { all: UserRankData[]; week: UserRankData[] }) {
  const [tab, setTab] = React.useState<"all" | "week">("all");
  const list = tab === "all" ? all : week;
  const showPodium = list.length >= 3;
  return (
    <div>
      <Tabs
        value={tab}
        onChange={(k) => setTab(k as "all" | "week")}
        tabs={[
          { key: "all", label: "همه‌ی زمان‌ها", count: all.length },
          { key: "week", label: "این هفته", count: week.length },
        ]}
      />
      <div className="mt-5" key={tab}>
        {list.length === 0 ? (
          <EmptyState illustration="trophy" title="هنوز رتبه‌ای ثبت نشده" description="با ثبت ریویو و مشارکت، اولین نفر باش!" />
        ) : (
          <>
            {showPodium && <Podium users={list} />}
            <div className="space-y-2">
              {list.map((u, i) =>
                showPodium && i < 3 ? null : <UserRankCard key={u.id} user={u} rank={i + 1} />,
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
