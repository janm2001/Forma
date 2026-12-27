import type { FitnessCheck, Plan, Plans } from "@forma/contracts";
import Link from "next/link";
import { useState } from "react";
import { readTimes, TimesFields, timeTexts, useRefreshSettings } from "@/features/settings";
import { formatTime } from "@/shared/race-time";
import { answerFitness, easeWeek } from "./actions";
import { shortDate } from "./format";
import styles from "./planner.module.css";
import { usePlanChange } from "./queries";

const time = (seconds: number) => formatTime(Math.round(seconds));

/** What recent runs suggest. Nothing changes until the athlete says so. */
export function Suggestions({ plan, plans }: { plan: Plan; plans: Plans }) {
  const { easierWeek, fitness } = plans;
  return (
    <>
      {easierWeek && plan.state === "APPROVED" && <Easier plan={plan} week={easierWeek} />}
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

function Easier({ plan, week }: { plan: Plan; week: NonNullable<Plans["easierWeek"]> }) {
  const { pending, error, run } = usePlanChange();
  const show = () =>
    window.history.replaceState(null, "", `/planner?${new URLSearchParams({ day: week.startsOn })}`);
  return (
    <section className={styles.suggestion} aria-label="Easier week">
      <div>
        <h2>An easier week from {shortDate(week.startsOn)}?</h2>
        <p>
          In the last 7 days {week.reasons.join(", and ")}. An easier week has 15% fewer easy
          kilometres and 20% fewer reps. It opens as a draft for you to approve.
        </p>
        {error && (
          <p role="alert" className={styles.warning}>
            {error}
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => easeWeek(plan.id, plan.revision), show)}
      >
        {pending ? "Opening a draft…" : "Make next week easier ↗"}
      </button>
    </section>
  );
}

function NewTimes({
  fitness,
  suggestion,
  isDraft,
}: {
  fitness: FitnessCheck;
  suggestion: NonNullable<FitnessCheck["suggestion"]>;
  isDraft: boolean;
}) {
  const { pending, error, run } = usePlanChange();
  const refreshSettings = useRefreshSettings();
  const [open, setOpen] = useState(false);
  const [times, setTimes] = useState(() => timeTexts(suggestion.timesS));
  const { percent, basis } = suggestion;
  const answer = (timesS: Parameters<typeof answerFitness>[0]["timesS"]) =>
    run(
      () => answerFitness({ timesS }),
      () => {
        void refreshSettings();
        // New times open a draft, and that is what the page shows next.
        if (timesS) window.history.replaceState(null, "", "/planner");
      },
    );
  return (
    <section className={styles.suggestion} aria-label="New race times">
      <div>
        <h2>
          You look {Math.abs(percent)}% {percent < 0 ? "faster" : "slower"} than your saved times
        </h2>
        <p>
          {basis === "race"
            ? percent < 0
              ? "Your last race says so."
              : "Your last race and your threshold workouts both say so."
            : "The middle one of your recent threshold workouts says so."}{" "}
          Your saved 10K is {time(fitness.tenKS)}.
        </p>
        {error && (
          <p role="alert" className={styles.warning}>
            {error}
          </p>
        )}
      </div>
      {!open && (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            See new times
          </button>
          <button
            type="button"
            className={styles.quiet}
            disabled={pending}
            onClick={() => answer(null)}
          >
            Not now
          </button>
        </>
      )}
      {open && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const marked = event.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]');
            if (marked) return marked.focus();
            answer(readTimes(times));
          }}
        >
          <Evidence fitness={fitness} />
          <p>
            Correct a time if you know the official one.{" "}
            {isDraft
              ? "Every coming workout in this draft gets new paces."
              : "Your approved plan stays as it is. The new paces open as a draft."}
          </p>
          <div className={styles.fields}>
            <TimesFields times={times} onChange={setTimes} />
          </div>
          <div className={styles.foot}>
            <button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Use these times"}
            </button>
            <button
              type="button"
              className={styles.quiet}
              disabled={pending}
              onClick={() => answer(null)}
            >
              Not now
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

/** The runs behind the numbers. */
export function Evidence({ fitness }: { fitness: FitnessCheck }) {
  if (!fitness.evidence.length)
    return (
      <p>No race in the last 8 weeks and no full threshold workout outside in the last 6 weeks.</p>
    );
  return (
    <table className={styles.evidence}>
      <thead>
        <tr>
          <th>Run</th>
          <th>Date</th>
          <th>10K it points to</th>
        </tr>
      </thead>
      <tbody>
        {fitness.evidence.map(({ activityId, localDate, kind, label, tenKS }) => (
          <tr key={activityId}>
            <th scope="row">
              <Link href={{ pathname: "/workouts", query: { activity: activityId } }}>
                {kind === "race" ? "Race" : "Threshold"} · {label}
              </Link>
            </th>
            <td>{shortDate(localDate)}</td>
            <td>{time(tenKS)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
