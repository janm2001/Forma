import { lengthOf, type Plan, type PlanDay } from "@forma/contracts";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatPace, Steps, WorkoutChart } from "@/features/workouts";
import { formatTime } from "@/shared/race-time";
import { editDay } from "./actions";
import { EditForm, SwapForm } from "./day-forms";
import {
  amount,
  dayDate,
  dayTitle,
  headline,
  lengthText,
  oneRunKm,
  openInWorkouts,
  stepsOf,
  type Unit,
} from "./format";
import styles from "./planner.module.css";
import { usePlanChange } from "./queries";
import { Result } from "./results";

const eveningKm = 8;

function RaceDay({ plan, day }: { plan: Plan; day: PlanDay }) {
  const race = plan.settings.races.find(({ localDate }) => localDate === day.localDate);
  if (!race) return null;
  return (
    <p>
      {lengthText(lengthOf(race))} · {race.priority} race
      {race.priority === "A" &&
        ` · Goal ${formatTime(plan.settings.goalTimeS)}, ${formatPace(Math.round(plan.goalPaceSPerKm))}/km`}
    </p>
  );
}

/** Adds or removes a rep or a kilometre with one press, and saves it right away. */
function QuickSteps({
  plan,
  part,
  name,
  unit,
  change,
}: {
  plan: Plan;
  part: PlanDay;
  name?: string;
  unit: Unit;
  change: ReturnType<typeof usePlanChange>;
}) {
  const { pending, run, revisionOf } = change;
  const [text, setText] = useState(part.text);
  const sent = useRef(part.text);
  const { localDate, part: number, kind } = part;
  useEffect(() => {
    // Presses during a save are saved together after it.
    if (pending || kind === "race" || text === sent.current) return;
    const before = sent.current;
    sent.current = text;
    const input = { revision: revisionOf(plan), localDate, part: number, kind, text };
    run(
      () => editDay(plan.id, input),
      undefined,
      () => {
        sent.current = before;
        setText(before);
      },
    );
  });
  // Before the answer arrives, an easy run takes as long per kilometre as it did.
  const time = (km: string) =>
    amount(
      [{ distanceM: 0, durationS: (part.durationS * parseInt(km, 10) * 1000) / part.distanceM }],
      unit,
    );
  return stepsOf({ kind, text }).map(({ id, name: step, label, less, more }) => (
    <fieldset key={id} className={styles.step} aria-label={name ?? "Workout"}>
      {name && <span className={styles.mono}>{name}</span>}
      <button
        type="button"
        aria-label={`One ${step} less`}
        disabled={!less}
        onClick={() => less && setText(less)}
      >
        −
      </button>
      <strong aria-live="polite">{kind === "easy" && unit === "min" ? time(label) : label}</strong>
      <button
        type="button"
        aria-label={`One ${step} more`}
        disabled={!more}
        onClick={() => more && setText(more)}
      >
        +
      </button>
    </fieldset>
  ));
}

export function DayPanel({
  plan,
  parts,
  today,
  next,
  unit,
  onDirty,
  onSelect,
}: {
  plan: Plan;
  // Some days have two runs.
  parts: PlanDay[];
  today: string;
  next?: PlanDay;
  unit: Unit;
  onDirty: (dirty: boolean) => void;
  onSelect: (date: string) => void;
}) {
  const [form, setForm] = useState<{ edit: PlanDay["part"] } | "swap" | null>(null);
  const change = usePlanChange();
  const [day, second] = parts;
  if (!day) return null;
  const { localDate, kind, why, link, principles } = day;
  const { main, effort } = headline(day);
  const isBlock = kind === "block";
  const isEasy = kind === "easy";
  const isCross = kind === "cross";
  const isDraft = plan.state === "DRAFT";
  // An approved plan is final. Adjust plan opens a draft of it.
  const canChange = isDraft && kind !== "race" && localDate >= today;
  const result = plan.results.find((item) => item.localDate === localDate);
  const oneKm = oneRunKm(parts, plan);
  const edited = parts.some((part) => part.edited);
  const status = edited ? "Changed by you" : isDraft ? "Draft" : "Planned";
  const size = amount(parts, unit);
  const nameOf = ({ part }: PlanDay) => (part === 2 ? "Evening" : isEasy ? "Morning" : undefined);
  const close = () => {
    onDirty(false);
    setForm(null);
  };
  const setEvening = (text: string) =>
    change.run(() =>
      editDay(plan.id, {
        revision: change.revisionOf(plan),
        localDate,
        part: 2,
        kind: text ? "easy" : "rest",
        text,
      }),
    );
  const makeOne = (km: number) => {
    // Strides after the morning run stay.
    const text = day.text.replace(/\d+(\.\d+)?\s*km(?=\s+easy)/i, `${km}km`);
    change.run(() =>
      editDay(plan.id, {
        revision: change.revisionOf(plan),
        localDate,
        part: 1,
        kind: "easy",
        text: text === day.text ? `${km}km easy` : text,
        onlyRun: true,
      }),
    );
  };
  // Sending today's workout works from the approved plan too.
  const openToday =
    localDate === today &&
    !isBlock &&
    parts.map(
      (part) =>
        part.resolvedText &&
        part.kind !== "cross" && (
          <Link key={part.part} href={openInWorkouts(part)}>
            Open {second && `${part.title} `}in Create workout ↗
          </Link>
        ),
    );
  return (
    <section className={styles.panel} aria-label={dayDate(localDate)}>
      <p className={styles.crumb}>
        {localDate === today ? "Today" : status} / {dayDate(localDate)}
      </p>
      <h2>{isEasy ? dayTitle(parts, unit) : main}</h2>
      {kind === "race" ? (
        <RaceDay plan={plan} day={day} />
      ) : isEasy ? (
        second && <p className={styles.effort}>{size} in two runs</p>
      ) : (
        kind !== "rest" &&
        !isCross && (
          <p className={styles.effort}>
            {!isBlock && effort && `${effort} · `}
            {size} with warm-up and cool-down{second && !isBlock && ", and an evening run"}
          </p>
        )
      )}
      {result && <Result result={result} parts={parts} />}
      {!canChange && openToday && <div className={styles.links}>{openToday}</div>}
      {canChange && !form && (
        <div className={styles.steps}>
          {!isBlock &&
            parts.map((part) => (
              <QuickSteps
                // One run starts over with the kilometres of both.
                key={`${part.part}${second ? "" : " only"}`}
                plan={plan}
                part={part}
                name={second && nameOf(part)}
                unit={unit}
                change={change}
              />
            ))}
          {change.error && (
            <p role="alert" className={styles.warning}>
              {change.error}
            </p>
          )}
          <div className={styles.links}>
            {openToday}
            {!isBlock && (
              <button type="button" onClick={() => setForm({ edit: 1 })}>
                Change workout
              </button>
            )}
            <button type="button" className={styles.quiet} onClick={() => setForm("swap")}>
              Swap with another day
            </button>
            {!isBlock && kind !== "rest" && (
              <button
                type="button"
                className={styles.quiet}
                disabled={change.pending}
                onClick={() =>
                  oneKm ? makeOne(oneKm) : setEvening(second ? "" : `${eveningKm}km easy`)
                }
              >
                {oneKm
                  ? `Make it one ${oneKm} km run`
                  : second
                    ? "Remove evening run"
                    : "Add evening run"}
              </button>
            )}
          </div>
        </div>
      )}
      {form === "swap" && (
        <SwapForm
          plan={plan}
          day={day}
          today={today}
          onDirty={onDirty}
          onClose={close}
          onSwapped={(date) => {
            close();
            onSelect(date);
          }}
        />
      )}
      {parts.map((part) =>
        typeof form === "object" && form?.edit === part.part ? (
          <EditForm
            key={part.part}
            plan={plan}
            day={part}
            evening={isBlock ? undefined : second}
            onDirty={onDirty}
            onClose={close}
          />
        ) : (
          (part.steps.length > 1 || part.steps[0]?.role === "repeat") && (
            <div key={part.part} className={styles.workout}>
              {isBlock && (
                <>
                  <h3>{headline(part).effort}</h3>
                  {canChange && !form && (
                    <div className={styles.steps}>
                      <QuickSteps plan={plan} part={part} unit={unit} change={change} />
                    </div>
                  )}
                </>
              )}
              {part.steps.some(({ role }) => role === "repeat") && (
                <WorkoutChart steps={part.steps} />
              )}
              <Steps steps={part.steps} />
              {isBlock && (
                <div className={styles.links}>
                  {localDate === today && (
                    <Link href={openInWorkouts(part)}>Open in Create workout ↗</Link>
                  )}
                  {canChange && !form && (
                    <button
                      type="button"
                      className={styles.quiet}
                      onClick={() => setForm({ edit: part.part })}
                    >
                      Change {headline(part).effort}
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        ),
      )}
      <h3 className={styles.mono}>Why this day?</h3>
      <p>{why}</p>
      {(principles.length > 0 || link) && (
        <ul className={styles.reasons}>
          {principles.map(({ key, title }) => (
            <li key={key}>
              <Link href={`/principles?item=${key}`}>{title}</Link>
            </li>
          ))}
          {link && (
            <li>
              <a href={link} target="_blank" rel="noreferrer">
                Read the source of this workout ↗
              </a>
            </li>
          )}
        </ul>
      )}
      {next && (
        <button type="button" className={styles.next} onClick={() => onSelect(next.localDate)}>
          <span>Next</span>
          <strong>{next.kind === "block" ? "Special block" : next.title}</strong>
          <span>{dayDate(next.localDate)}</span>
        </button>
      )}
    </section>
  );
}
