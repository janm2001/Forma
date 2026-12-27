import type { PlanDay } from "@forma/contracts";
import Link from "next/link";
import { openInWorkouts } from "../../utils/titles";

/** Sending today's workout works from the approved plan too. */
export function TodayLinks({ parts }: { parts: PlanDay[] }) {
  return parts.map(
    (part) =>
      part.resolvedText &&
      part.kind !== "cross" && (
        <Link key={part.part} href={openInWorkouts(part)}>
          Open {parts.length > 1 && `${part.title} `}in Create workout ↗
        </Link>
      ),
  );
}
