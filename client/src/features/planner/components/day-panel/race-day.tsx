import { lengthOf, type Plan, type PlanDay } from "@forma/contracts";
import { formatPace } from "@/features/workouts";
import { formatTime } from "@/shared/utils/race-time";
import { lengthText } from "../../utils/race-length";

export function RaceDay({ plan, day }: { plan: Plan; day: PlanDay }) {
  const race = plan.settings.races.find(({ localDate }) => localDate === day.localDate);
  if (!race) return null;
  return (
    <p>
      {lengthText(lengthOf(race))} · {race.priority} race
      {race.priority === "A" &&
        ` · Goal ${formatTime(plan.settings.goalTimeS)}, ${formatPace(plan.goalPaceSPerKm)}/km`}
    </p>
  );
}
