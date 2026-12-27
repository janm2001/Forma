import { type GoalRace, type Plan, phaseSchema } from "@forma/contracts";
import Link from "next/link";
import { useEffect } from "react";
import { phaseLabels } from "@/features/principles";
import { formatTime, paceLabels } from "@/shared/utils/race-time";
import { addDays, longDate, monday, weekdays } from "../../utils/dates";
import { PaceLegend } from "./pace-legend";
import styles from "./plan-sheet.module.css";
import { SheetNotes } from "./sheet-notes";
import { WeekRow } from "./week-row";

export function Sheet({ plan }: { plan: Plan }) {
  const { days, settings, state } = plan;
  const goal = settings.races.find((race): race is GoalRace => race.priority === "A");
  const weeks = [...new Set(days.map(({ localDate }) => monday(localDate)))].map((start) => {
    const end = addDays(start, 6);
    const inWeek = days.filter(({ localDate }) => localDate >= start && localDate <= end);
    return { start, inWeek, phase: inWeek[0]?.phase ?? "general" };
  });
  const name = goal ? `${goal.name} training plan` : "Training plan";
  // The browser suggests this as the name of the file.
  useEffect(() => {
    const before = document.title;
    document.title = name;
    return () => {
      document.title = before;
    };
  }, [name]);
  const mostM = Math.max(
    ...weeks.map(({ inWeek }) => inWeek.reduce((sum, { distanceM }) => sum + distanceM, 0)),
  );
  const isDraft = state === "DRAFT";
  return (
    <div className={styles.page}>
      <div className={styles.actions}>
        <Link href={isDraft ? "/planner" : "/planner?plan=approved"}>Back to the planner</Link>
        <p>Choose Save as PDF as the printer. Turn off headers and footers if you see them.</p>
        <button type="button" onClick={() => window.print()}>
          Save as PDF ↗
        </button>
      </div>
      <article className={styles.sheet} data-mode="light">
        <h1>{name}</h1>
        <p className={styles.lead}>
          {isDraft && <strong>Draft. </strong>}
          {weeks.length} weeks, up to {Math.round(mostM / 1000)} km of running a week
          {goal &&
            `. ${goal.race === "half" ? "Half marathon" : paceLabels[goal.race]} on ${longDate(goal.localDate)} ${goal.localDate.slice(0, 4)}, goal ${formatTime(settings.goalTimeS)}`}
          .
        </p>
        <table className={styles.schedule}>
          <thead>
            <tr>
              <th scope="col">Week</th>
              {weekdays.map((day) => (
                <th key={day} scope="col">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          {phaseSchema.options.map((phase) => {
            const inPhase = weeks.filter((week) => week.phase === phase);
            return (
              inPhase.length > 0 && (
                <tbody key={phase}>
                  <tr className={styles.phase}>
                    <th colSpan={8} scope="colgroup">
                      {phaseLabels[phase]} phase
                    </th>
                  </tr>
                  {inPhase.map((week) => (
                    <WeekRow
                      key={week.start}
                      plan={plan}
                      number={weeks.indexOf(week) + 1}
                      start={week.start}
                      days={week.inWeek}
                    />
                  ))}
                </tbody>
              )
            );
          })}
        </table>
        <SheetNotes plan={plan} />
        <PaceLegend plan={plan} />
      </article>
    </div>
  );
}
