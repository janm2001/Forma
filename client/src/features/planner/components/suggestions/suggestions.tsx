import type { Plan, Plans } from "@forma/contracts";
import { EasierWeek } from "./easier-week";
import { GapWarning } from "./gap-warning";
import { MissedWorkouts } from "./missed-workouts";
import { NewTimes } from "./new-times";

/** What recent runs suggest. Nothing changes until the athlete says so. */
export function Suggestions({ plan, plans }: { plan: Plan; plans: Plans }) {
  const { easierWeek, fitness } = plans;
  return (
    <>
      {easierWeek && plan.state === "APPROVED" && <EasierWeek plan={plan} week={easierWeek} />}
      {plan.state === "APPROVED" && (
        <>
          <MissedWorkouts />
          <GapWarning />
        </>
      )}
      {fitness?.suggestion && (
        <NewTimes
          // New runs can bring other times.
          key={JSON.stringify(fitness.suggestion.timesS)}
          fitness={fitness}
          suggestion={fitness.suggestion}
        />
      )}
    </>
  );
}
