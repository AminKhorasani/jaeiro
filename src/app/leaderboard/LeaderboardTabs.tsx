"use client";
import * as React from "react";
import { Tabs } from "@/components/ui/Tabs";
import { UserRankCard, type UserRankData } from "@/components/cards/UserRankCard";
import { EmptyState } from "@/components/ui/states";

export function LeaderboardTabs({ all, week }: { all: UserRankData[]; week: UserRankData[] }) {
  const [tab, setTab] = React.useState<"all" | "week">("all");
  const list = tab === "all" ? all : week;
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
      <div className="mt-4 space-y-2">
        {list.length === 0 ? (
          <EmptyState icon="🏆" title="هنوز رتبه‌ای ثبت نشده" description="با ثبت ریویو و مشارکت، اولین نفر باش!" />
        ) : (
          list.map((u, i) => <UserRankCard key={u.id} user={u} rank={i + 1} />)
        )}
      </div>
    </div>
  );
}
