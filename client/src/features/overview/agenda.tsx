import type { Activity, IntervalsSnapshot, Period, PlanDay, WorkoutStep } from "@forma/contracts";
import Link from "next/link";
import { openInWorkouts } from "@/features/planner";
import { describeRecovery, describeTarget, measure, targetLabel } from "@/features/workouts";
import { ActivityLink } from "./activity-log";
import { duration, shortDate, volume } from "./format";
import styles from "./overview.module.css";

type Plans = Extract<IntervalsSnapshot, { status: "connected" }>["workouts"];

function instructions(step: WorkoutStep) {
  if (step.role !== "repeat") {
    const label = { warmup: "warm-up", easy: "easy", cooldown: "cool-down" }[step.role];
    return `${measure(step.duration)} ${label}`;
  }
  const { work, count, recovery, recoverAfterLast } = step;
  const reps = count > 1 ? `${count} × ` : "";
  const target = work.target;
  const pace = target
    ? ` at ${target.key === "fixed" ? describeTarget(target) : targetLabel(target.key)}`
    : "";
  const rest = recovery
    ? `, ${describeRecovery(recovery)}${recovery.kind === "jog" || recovery.kind === "float" ? "" : " recovery"}${count > 1 ? (recoverAfterLast ? " after each rep" : " between reps") : ""}`
    : "";
  return `${reps}${measure(work.duration)}${pace}${rest}`;
}

function Runner() {
  return (
    <div className={styles.runner} aria-hidden="true">
      <svg
        aria-hidden="true"
        viewBox="0 0 500 230"
        fill="none"
        stroke="var(--secondary)"
        opacity=".4"
      >
        <path d="M16 132Q76 105 165 116M84 94Q104 87 159 88M327 172Q403 158 492 168" />
      </svg>
      <svg aria-hidden="true" viewBox="92 8 534 504">
        <image href="/assets/athletics.png" width="1536" height="1024" />
      </svg>
    </div>
  );
}

/** A day from the approved plan that isn't in the calendar yet. */
function FromPlan({
  day,
  when,
  withRunner,
}: {
  day: PlanDay;
  // Morning or evening, on a day with two runs.
  when: string;
  withRunner: boolean;
}) {
  return (
    <article>
      <div className={withRunner ? styles.featured : undefined}>
        <div>
          <h2>{day.title}</h2>
          <p>From your plan{when}</p>
          {day.steps.length > 0 && <p>{day.steps.map(instructions).join(" · ")}</p>}
        </div>
        {withRunner && <Runner />}
      </div>
      <div className={styles.foot}>
        {day.resolvedText && day.kind !== "cross" && (
          <Link href={openInWorkouts(day)}>Open in Create workout ↗</Link>
        )}
        <Link href="/planner">See plan</Link>
      </div>
    </article>
  );
}

export function Today({
  plans,
  planned,
  completed,
}: {
  plans?: Plans;
  planned: PlanDay[];
  completed?: Activity[];
}) {
  return (
    <section className={styles.session}>
      <div className={styles.row}>
        <span className={styles.mono}>Today’s session</span>
        <Link href="/workouts?view=create">＋ Create workout</Link>
      </div>
      {!plans?.length && (plans === null || !planned.length) && (
        <div className={styles.featured}>
          {plans === null ? (
            <p>Calendar unavailable. Check Intervals.icu before adding a run.</p>
          ) : (
            plans && <h2>No workout planned</h2>
          )}
          <Runner />
        </div>
      )}
      {plans?.map((plan, index) => (
        <article key={plan.id}>
          <div className={index === 0 ? styles.featured : undefined}>
            <div>
              <h2>{plan.name}</h2>
              <p>{plan.sport} · Planned</p>
              {plan.steps ? (
                <p>{plan.steps.map(instructions).join(" · ")}</p>
              ) : (
                plan.description && (
                  <details>
                    <summary>Workout instructions</summary>
                    <p className={styles.instructions}>{plan.description}</p>
                  </details>
                )
              )}
            </div>
            {index === 0 && <Runner />}
          </div>
          <div className={styles.foot}>
            {plan.sessionId && !plan.identifierMismatch ? (
              <Link href={{ pathname: "/workouts", query: { session: plan.sessionId } }}>
                Edit workout ↗
              </Link>
            ) : (
              <a href="https://intervals.icu/activities" rel="noreferrer" target="_blank">
                Open in Intervals.icu ↗
              </a>
            )}
            {plan.identifierMismatch && (
              <details className={styles.warning}>
                <summary>Delivery unconfirmed</summary>
                <p>
                  These steps match a saved run with a different calendar identifier. Editing and
                  resending are blocked.
                </p>
              </details>
            )}
          </div>
        </article>
      ))}
      {planned.map((day, index) => (
        <FromPlan
          key={day.part}
          day={day}
          when={planned.length > 1 ? (day.part === 2 ? ", evening" : ", morning") : ""}
          withRunner={!plans?.length && !index}
        />
      ))}
      {completed && (
        <div className={styles.completed}>
          <div className={styles.mono}>Completed today</div>
          {!completed.length && <p>No activities recorded.</p>}
          {completed.map((item) => (
            <div className={styles.row} key={item.id}>
              <div>
                <strong>{item.name}</strong>
                <p>
                  {item.sport} · {item.startLocal.slice(11, 16)}
                </p>
              </div>
              <span>
                {item.unit !== "sessions" && `${volume(item)} · `}
                {duration(item.durationS)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function Week({ week, date, plans }: { week: Period; date: string; plans?: Plans }) {
  return (
    <section className={styles.week}>
      <div className={styles.row}>
        <h2>This week</h2>
        <span>
          {shortDate(week.start)} – {shortDate(date)}
        </span>
      </div>
      <ol>
        {week.days.map((day) => {
          const current = day.date === date;
          const actual = week.activities.filter((a) => a.startLocal.startsWith(day.date));
          const planned = current ? (plans ?? []) : [];
          const stamp = new Date(day.date).toLocaleDateString("en-GB", {
            timeZone: "UTC",
            weekday: "short",
          });
          return (
            <li key={day.date} aria-current={current ? "date" : undefined}>
              <span aria-hidden="true">{current ? "◉" : actual.length ? "✓" : "–"}</span>
              <time dateTime={day.date}>
                {stamp} {day.date.slice(-2)}
              </time>
              <div>
                {actual.map((item) => (
                  <div className={styles.row} key={item.id}>
                    <span>{item.name}</span>
                    <span>
                      {item.unit === "sessions" ? duration(item.durationS) : volume(item)}
                    </span>
                  </div>
                ))}
                {planned.map((item) => (
                  <div className={styles.row} key={item.id}>
                    <span>{item.name}</span>
                    <span>Planned</span>
                  </div>
                ))}
                {!actual.length && !planned.length && <p>No activity recorded</p>}
              </div>
            </li>
          );
        })}
      </ol>
      <div className={styles.foot}>
        <ActivityLink period="week" count={week.activities.length} />
        <span>{duration(week.durationS)}</span>
      </div>
    </section>
  );
}
