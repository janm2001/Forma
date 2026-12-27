"use client";

import { type Phase, type Plan, type Plans, phaseSchema } from "@forma/contracts";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { phaseLabels } from "@/features/principles";
import { crossText } from "@/features/settings";
import { confirmLeave, useUnsavedWarning } from "@/shared/unsaved";
import { adjustPlan, approvePlan, discardDraft } from "./actions";
import { Calendar, Flag } from "./calendar";
import { DayPanel } from "./day-panel";
import { IntensityWeeks } from "./intensity";
import { ResultKey } from "./results";
import { Suggestions } from "./suggestions";
import { dayDate, daysBetween, isEasyDay, monday, shortDate, type Unit, weekLoad } from "./format";
import { Paces } from "./paces";
import styles from "./planner.module.css";
import { usePlanChange, usePlans } from "./queries";
import { SetupForm } from "./setup-form";

/** Everything on this page is one address, so a change never waits for the server. */
function show(query: Record<string, string>) {
  const search = new URLSearchParams(query).toString();
  window.history.replaceState(null, "", search ? `/planner?${search}` : "/planner");
}

export function Planner({ heading }: { heading: ReactNode }) {
  const query = usePlans();
  const params = useSearchParams();
  const plans = query.data;
  if (!plans)
    return (
      <>
        {heading}
        <p role="status" className={styles.empty}>
          {query.error?.message ?? "Loading your plan…"}{" "}
          {query.error && (
            <button type="button" onClick={() => void query.refetch()}>
              Retry
            </button>
          )}
        </p>
      </>
    );
  const { draft, approved } = plans;
  const plan = params.get("plan") === "approved" ? approved : (draft ?? approved);
  if (!plan || params.get("view") === "setup")
    return (
      <>
        {heading}
        <SetupForm plans={plans} onDone={() => show({})} />
      </>
    );
  return <PlanView key={plan.id} plan={plan} plans={plans} day={params.get("day")} />;
}

const unitKey = "forma-planner-unit";
/** Kilometres or time. This browser remembers the choice. */
function useUnit() {
  // Plans only load in the browser, so there is always a storage to read.
  const [unit, setUnit] = useState<Unit>(() =>
    window.localStorage.getItem(unitKey) === "min" ? "min" : "km",
  );
  return [
    unit,
    (next: Unit) => {
      window.localStorage.setItem(unitKey, next);
      setUnit(next);
    },
  ] as const;
}

function Countdown({ plan, today }: { plan: Plan; today: string }) {
  const race = plan.settings.races.find(({ priority }) => priority === "A");
  if (!race) return null;
  const left = daysBetween(today, race.localDate);
  const weeks = [...new Set(plan.days.map(({ localDate }) => monday(localDate)))];
  const phaseOf = (start?: string) =>
    plan.days.find(({ localDate }) => start && monday(localDate) === start)?.phase;
  return (
    <div className={styles.countdown}>
      <p>
        <strong>{race.name}</strong> <span>{shortDate(race.localDate)}</span>
      </p>
      <p>
        {left > 0 ? (
          <>
            <b>
              {left} day{left === 1 ? "" : "s"}
            </b>{" "}
            to go
          </>
        ) : left === 0 ? (
          <b>Today</b>
        ) : (
          "Finished"
        )}
      </p>
      {/* One mark per week. A long mark starts a phase. */}
      <div className={styles.line} aria-hidden="true">
        {weeks.map((start, index) => (
          <i
            key={start}
            data-start={phaseOf(start) !== phaseOf(weeks[index - 1]) || undefined}
            data-now={start === monday(today) || undefined}
          />
        ))}
        <Flag />
      </div>
    </div>
  );
}

function PlanView({ plan, plans, day }: { plan: Plan; plans: Plans; day: string | null }) {
  const { days, settings } = plan;
  const today = plans.localDate;
  const phases = phaseSchema.options.filter((phase) => days.some((item) => item.phase === phase));
  const isHard = (item: Plan["days"][number]) => !isEasyDay(item);
  const inPhase = (phase: Phase) => days.filter((item) => item.phase === phase);
  const firstOf = (from: Plan["days"]) =>
    from.find(({ localDate }) => localDate === today) ?? from.find(isHard) ?? from[0];
  const selected = days.find(({ localDate }) => localDate === day) ?? firstOf(days);
  const [dirty, setDirty] = useState(false);
  const [discard] = useState(() => () => setDirty(false));
  useUnsavedWarning(dirty, discard);
  const { pending, error, run } = usePlanChange();
  const [unit, setUnit] = useUnit();

  // On a phone the panel moves when another day opens, so the chosen day stays in view.
  const follow = useRef(false);
  const date = selected?.localDate;
  useEffect(() => {
    if (follow.current && date)
      document.getElementById(`day-${date}`)?.scrollIntoView({ block: "nearest" });
    follow.current = false;
  }, [date]);

  if (!selected || !date) return null;
  const isDraft = plan.state === "DRAFT";
  const other: Record<string, string> = isDraft || !plans.draft ? {} : { plan: "approved" };
  function open(next?: string) {
    if (!next || next === date || (dirty && !confirmLeave())) return;
    setDirty(false);
    show({ ...other, day: next });
  }
  const { phase } = selected;
  const phaseDays = inPhase(phase);
  const [first, last] = [phaseDays[0]?.localDate ?? date, phaseDays.at(-1)?.localDate ?? date];
  const weeks = new Set(phaseDays.map(({ localDate }) => monday(localDate))).size;
  const average = weekLoad(phaseDays, weeks);
  const isOver = settings.races.every(({ localDate }) => localDate < today);
  const openSetup = () => {
    if (dirty && !confirmLeave()) return;
    show({ view: "setup" });
    window.scrollTo(0, 0);
  };

  return (
    <div className={styles.planner}>
      <header className={styles.hero}>
        <div>
          <p className={styles.kicker}>
            Planner <span>/</span> {last.slice(0, 4)}
          </p>
          <h1>
            {shortDate(first)} – <span>{shortDate(last)}</span>
          </h1>
        </div>
        <Countdown plan={plan} today={today} />
      </header>
      <div className={styles.strip}>
        <p role="status">
          {error ? (
            <span className={styles.warning}>{error}</span>
          ) : isDraft ? (
            plans.approved ? (
              "This is a draft. Your approved plan stays active until you approve this one."
            ) : (
              "This is a draft. Change what you don’t like, then approve it."
            )
          ) : plans.draft ? (
            "This is your approved plan. It stays active until you approve the draft."
          ) : (
            "This plan is approved and final. Adjust it to change days, kilometres or races."
          )}
        </p>
        <Link
          className={styles.quiet}
          href={{ pathname: "/planner/print", query: isDraft ? {} : { plan: "approved" } }}
        >
          Export PDF
        </Link>
        {isDraft ? (
          <>
            <button type="button" className={styles.quiet} onClick={openSetup}>
              Races and kilometres
            </button>
            {plans.approved && (
              <button
                type="button"
                className={styles.quiet}
                onClick={() => show({ plan: "approved" })}
              >
                See approved plan
              </button>
            )}
            <button
              type="button"
              className={styles.quiet}
              disabled={pending}
              onClick={() => {
                if (window.confirm("Discard this draft and everything you changed in it?"))
                  run(
                    () => discardDraft(plan.id),
                    () => show({}),
                  );
              }}
            >
              Discard
            </button>
            <button
              type="button"
              disabled={pending || dirty}
              onClick={() =>
                run(
                  () => approvePlan(plan.id, plan.revision),
                  () => show({}),
                )
              }
            >
              {pending ? "Saving…" : "Approve plan ↗"}
            </button>
          </>
        ) : plans.draft ? (
          <button type="button" onClick={() => show({})}>
            Back to the draft
          </button>
        ) : isOver ? (
          <button type="button" onClick={openSetup}>
            Build the next plan ↗
          </button>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              run(
                () => adjustPlan(plan.id, plan.revision),
                () => show({ day: date }),
              )
            }
          >
            {pending ? "Opening a draft…" : "Adjust plan ↗"}
          </button>
        )}
      </div>
      <Suggestions plan={plan} plans={plans} />
      <div className={styles.bar}>
        <nav className={styles.tabs} aria-label="Phases">
          {phases.map((item) => (
            <button
              type="button"
              key={item}
              aria-pressed={item === phase}
              onClick={() => item !== phase && open(firstOf(inPhase(item))?.localDate)}
            >
              {phaseLabels[item]}
            </button>
          ))}
        </nav>
        <span>
          {weeks} week{weeks === 1 ? "" : "s"}, on average {average.km} of running and{" "}
          {average.time} in total
        </span>
        <fieldset className={styles.units} aria-label="Show runs in">
          {(["km", "min"] as const).map((item) => (
            <button
              type="button"
              key={item}
              aria-pressed={item === unit}
              onClick={() => setUnit(item)}
            >
              {item}
            </button>
          ))}
        </fieldset>
      </div>
      <div className={styles.body}>
        <Calendar
          plan={plan}
          days={phaseDays}
          selected={date}
          today={today}
          unit={unit}
          onSelect={(next) => {
            follow.current = true;
            open(next);
          }}
        />
        <DayPanel
          key={date}
          plan={plan}
          parts={days.filter(({ localDate }) => localDate === date)}
          today={today}
          unit={unit}
          next={days.find((item) => item.localDate > date && item.part === 1 && isHard(item))}
          onDirty={setDirty}
          onSelect={open}
        />
      </div>
      {plan.results.some((result) => phaseDays.some((item) => item.localDate === result.localDate)) && (
        <ResultKey />
      )}
      <Checks plan={plan} onSelect={open} />
      <IntensityWeeks plan={plan} />
      <Paces plan={plan} fitness={plans.fitness} />
      <div className={styles.foot}>
        <p>
          {settings.currentWeekKm} km a week now, {settings.highestWeekKm} km at most
          {settings.crossTraining.daysPerWeek > 0 && `, ${crossText(settings.crossTraining)}`}.
        </p>
      </div>
    </div>
  );
}

/** Where the plan misses a principle or a rule. It never blocks approval. */
function Checks({ plan, onSelect }: { plan: Plan; onSelect: (date: string) => void }) {
  const { checks, state } = plan;
  return (
    <details className={styles.section} open={state === "DRAFT"}>
      <summary>
        <h2>Check</h2>
        <span>
          {checks.length ? `${checks.length} to look at` : "Every principle that is on is followed"}
        </span>
      </summary>
      <ul>
        {checks.map(({ message, localDate, principle }) => (
          <li key={`${localDate}${principle?.key}${message}`}>
            {localDate && (
              <button type="button" onClick={() => onSelect(localDate)}>
                {dayDate(localDate)}
              </button>
            )}
            {principle && <Link href={`/principles?item=${principle.key}`}>{principle.title}</Link>}
            <p>{message}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}
