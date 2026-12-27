import type { Plans } from "@forma/contracts";
import { WeekFields } from "@/features/settings";
import { DateField } from "./date-field";

export function SetupWeeks({ recent }: { recent: Plans["recent"] }) {
  return (
    <fieldset>
      <legend>Your weeks</legend>
      {recent && (
        <p>
          Your imported runs show {recent.averageWeekKm} km a week in the last 4 weeks and{" "}
          {recent.highestWeekKm} km in your highest week of the last 12.
        </p>
      )}
      <WeekFields>
        <DateField name="startsOn" label="First day" />
      </WeekFields>
    </fieldset>
  );
}
