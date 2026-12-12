import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { getLeaderboard } from "@/server/queries";
import { LeaderboardTabs } from "./LeaderboardTabs";

export const metadata: Metadata = { title: "لیدربورد کاربران" };
export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const [all, week] = await Promise.all([getLeaderboard("all", 50), getLeaderboard("week", 50)]);
  return (
    <div className="container-app py-6">
      <PageHero
        title="لیدربورد جایی‌رو"
        subtitle="امتیاز اعتبار از مشارکت میاد: هر ریویوی تأییدشده ۱۰، هر رأی مفید ۳، هر وندور تأییدشده ۲۵ و هر گزارش درست ۵ امتیاز."
        illustration="trophy"
      />
      <LeaderboardTabs all={all} week={week} />
    </div>
  );
}
