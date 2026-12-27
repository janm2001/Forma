import type { Plan, Plans } from "@forma/contracts";
import { EasierWeek } from "./easier-week";
import { NewTimes } from "./new-times";

/** What recent runs suggest. Nothing changes until the athlete says so. */
export function Suggestions({ plan, plans }: { plan: Plan; plans: Plans }) {
  const { easierWeek, fitness } = plans;
  return (
    <>
      {easierWeek && plan.state === "APPROVED" && <EasierWeek plan={plan} week={easierWeek} />}
      {fitness?.suggestion && (
        <NewTimes
          // New runs can bring other times.
          key={JSON.stringify(fitness.suggestion.timesS)}
          fitness={fitness}
          suggestion={fitness.suggestion}
          isDraft={plan.state === "DRAFT"}
        />
      )}
    </>
  );
}
