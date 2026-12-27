import type { PlanCheck } from "@forma/contracts";
import type { StoredDay } from "../builder/plan-context";
import { easyPace } from "../paces/paces";
import type { ReviewedPlan } from "./reviewed-plan";

/** Easy runs that take longer than the principles allow. */
export function checkEasyRuns({ days, context }: ReviewedPlan): PlanCheck[] {
  const { decide } = context;
  const minutesOf = ({ distanceM }: StoredDay) => (distanceM * easyPace(context.paces)) / 60000;
  const tooLong = days.filter(
    (day) =>
      day.kind === "easy" &&
      !day.title.startsWith("Long") &&
      minutesOf(day) > decide.easyRun(day.phase).value + 1,
  );
  return tooLong.map((day) => ({
    localDate: day.localDate,
    message: `${day.title} takes about ${Math.round(minutesOf(day))} minutes. The longest easy run is ${decide.easyRun(day.phase).value}. Add an evening run instead.`,
  }));
}
