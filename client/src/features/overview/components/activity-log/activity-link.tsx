import Link from "next/link";
import type { PeriodKey } from "../../utils/format";

export function ActivityLink({ period, count }: { period: PeriodKey; count: number }) {
  return (
    <Link href={`/?activities=${period}#journal`}>
      View {count} {count === 1 ? "activity" : "activities"} ↗
    </Link>
  );
}
