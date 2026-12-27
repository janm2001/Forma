"use client";

import {
  type GoalRace,
  type Plan,
  type PlanDay,
  paceRaceSchema,
  phaseSchema,
} from "@forma/contracts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { phaseLabels } from "@/features/principles";
import { formatPace } from "@/features/workouts";
import { formatTime, paceLabels } from "@/shared/race-time";
import { addDays, isEasyDay, longDate, monday, shortDate, weekdays, weekLoad } from "./format";
import styles from "./plan-sheet.module.css";
import { usePlans } from "./queries";
import { dayLines } from "./sheet-text";

/** The whole plan on paper. The browser saves it as a PDF. */
export function PlanSheet() {
  const { data, error, refetch } = usePlans();
  const wanted = useSearchParams().get("plan");
  if (!data)
    return (
      <p role="status" className={styles.empty}>
        {error?.message ?? "Loading your plan…"}{" "}
        {error && (
          <button type="button" onClick={() => void refetch()}>
            Retry
          </button>
        )}
      </p>
    );
  const { draft, approved } = data;
  const plan = wanted === "approved" ? approved : (draft ?? approved);
  if (!plan)
    return (
      <p className={styles.empty}>
        There is no plan to export yet. <Link href="/planner">Build one in the planner</Link>
      </p>
    );
  return <Sheet plan={plan} />;
}

function Sheet({ plan }: { plan: Plan }) {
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
        <Notes plan={plan} />
        <Legend plan={plan} />
      </article>
    </div>
  );
}

function WeekRow({
  plan,
  number,
  start,
  days,
}: {
  plan: Plan;
  number: number;
  start: string;
  days: PlanDay[];
}) {
  const { km, time } = weekLoad(days);
  return (
    <tr data-shaded={number % 2 === 0 || undefined}>
      <th scope="row">
        {number}
        <small>{shortDate(start)}</small>
      </th>
      {weekdays.map((name, position) => {
        const parts = days.filter(({ localDate }) => localDate === addDays(start, position));
        const [day] = parts;
        return (
          <td key={name} data-hard={(day && !isEasyDay(day)) || undefined}>
            {dayLines(parts, plan).map((line, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: lines never move and can repeat
              <span key={index}>{line}</span>
            ))}
            {position === 6 && (
              <span className={styles.total}>
                Running: {km}
                <br />
                Total: {time}
              </span>
            )}
          </td>
        );
      })}
    </tr>
  );
}

function Notes({ plan: { days } }: { plan: Plan }) {
  const hasCross = days.some(({ kind }) => kind === "cross");
  return (
    <section className={styles.notes}>
      <h2>Notes</h2>
      <ul>
        <li>
          Warm-up and cool-down are not written in the schedule, but they count toward the
          kilometres. Usually that is 3 km before a workout and 2 km after it.
        </li>
        <li>AM is the morning run and PM the evening run.</li>
        <li>
          Running counts only the kilometres you run. Total is the time of all training
          {hasCross && ", with cross-training"}.
        </li>
        <li>The paces are explained on the last page.</li>
        <li>New race times change these paces. Export the plan again after you change them.</li>
      </ul>
    </section>
  );
}

function Legend({ plan: { legend, settings } }: { plan: Plan }) {
  const known = paceRaceSchema.options.flatMap((race) => {
    const timeS = settings.timesS[race];
    return timeS ? [`${paceLabels[race]} in ${formatTime(timeS)}`] : [];
  });
  return (
    <section className={styles.legend}>
      <h2>What the paces mean</h2>
      <p>
        Percentages are a share of a pace: 95% of 10K pace is 5% slower than 10K pace. They come
        from the times you can run now: {known.join(", ")}.
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">In the plan</th>
            <th scope="col">Pace</th>
            <th scope="col">Of 10K pace</th>
            <th scope="col">What it is</th>
          </tr>
        </thead>
        <tbody>
          {legend.map(({ name, paceSPerKm, percentOf10k, meaning }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{paceSPerKm === null ? "By feel" : `${formatPace(paceSPerKm)}/km`}</td>
              <td>{percentOf10k === null ? "–" : `${percentOf10k}%`}</td>
              <td>{meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
