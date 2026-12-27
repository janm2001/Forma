import { Overview } from "@/features/overview";
import { pages } from "@/shared/components/layout/pages";

export const metadata = { title: `${pages.overview.title} · Forma` };

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ activities?: string | string[]; sport?: string | string[] }>;
}) {
  const { activities, sport } = await searchParams;
  return (
    <Overview
      period={activities === "month" || activities === "week" ? activities : undefined}
      sport={typeof sport === "string" ? sport : undefined}
    />
  );
}
