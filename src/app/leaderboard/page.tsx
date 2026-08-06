import type { Metadata } from "next";
import { getLeaderboard } from "@/server/queries";
import { LeaderboardTabs } from "./LeaderboardTabs";

export const metadata: Metadata = { title: "لیدربورد کاربران" };
export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const [all, week] = await Promise.all([getLeaderboard("all", 50), getLeaderboard("week", 50)]);
  return (
    <div className="container-app py-6">
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold text-ink-900">🏆 لیدربورد جایی‌رو</h1>
        <p className="mt-1 text-sm text-ink-500">
          امتیاز اعتبار از مشارکت میاد: هر ریویوی تأییدشده ۱۰، هر رأی مفید ۳، هر وندور تأییدشده ۲۵ و هر گزارش درست ۵ امتیاز.
        </p>
      </div>
      <LeaderboardTabs all={all} week={week} />
    </div>
  );
}
