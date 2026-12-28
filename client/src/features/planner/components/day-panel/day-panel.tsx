import type { Plan, PlanDay } from "@forma/contracts";
import { useState } from "react";
import { usePlanChange } from "../../api/queries";
import type { Unit } from "../../utils/amounts";
import { addDays, dayDate } from "../../utils/dates";
import { dayTitle, headline, isEasyDay } from "../../utils/titles";
import { EditForm } from "../day-forms/edit-form";
import { SwapForm } from "../day-forms/swap-form";
import shared from "../planner.module.css";
import { Result } from "../results/result";
import { BlockWorkout } from "./block-workout";
import { DayActions } from "./day-actions";
import styles from "./day-panel.module.css";
import { DaySummary } from "./day-summary";
import { MissButton } from "./miss-button";
import { NextWorkout } from "./next-workout";
import { PlannedWorkout } from "./planned-workout";
import { Reasons } from "./reasons";
import { TodayLinks } from "./today-links";

/** The days around today that can be missed. */
const missDays = 14;

export function DayPanel({
  plan,
  parts,
  today,
  next,
  hasDraft,
  unit,
  onDirty,
  onSelect,
}: {
  plan: Plan;
  // Some days have two runs.
  parts: PlanDay[];
  today: string;
  next?: PlanDay;
  hasDraft: boolean;
  unit: Unit;
  onDirty: (dirty: boolean) => void;
  onSelect: (date: string) => void;
}) {
  // The part of the day that is being changed, or a swap of the whole day.
  const [form, setForm] = useState<PlanDay["part"] | "swap" | null>(null);
  const change = usePlanChange();
  const [day, second] = parts;
  if (!day) return null;
  const { localDate, kind } = day;
  const isBlock = kind === "block";
  const isToday = localDate === today;
  // An approved plan is final. Adjust plan opens a draft of it.
  const isDraft = plan.state === "DRAFT";
  const canChange = isDraft && kind !== "race" && localDate >= today;
  const result = plan.results.find((item) => item.localDate === localDate);
  // One draft at a time, so an open one has to be finished first.
  const canMiss =
    (isDraft || !hasDraft) &&
    !isEasyDay(day) &&
    kind !== "race" &&
    localDate >= addDays(today, -missDays) &&
    localDate <= addDays(today, missDays) &&
    result?.status !== "done" &&
    result?.status !== "sick";
  const edited = parts.some((part) => part.edited);
  const status = edited ? "Changed by you" : isDraft ? "Draft" : "Planned";
  function close() {
    onDirty(false);
    setForm(null);
  }
  return (
    <section className={styles.panel} aria-label={dayDate(localDate)}>
      <p className={`${shared.mono} ${styles.crumb}`}>
        {isToday ? "Today" : status} / {dayDate(localDate)}
      </p>
      <h2>{kind === "easy" ? dayTitle(parts, unit) : headline(day).main}</h2>
      <DaySummary plan={plan} day={day} second={second} unit={unit} />
      {result && <Result result={result} parts={parts} />}
      {!canChange && isToday && !isBlock && (
        <div className={styles.links}>
          <TodayLinks parts={parts} />
        </div>
      )}
      {canChange && !form && (
        <DayActions
          plan={plan}
          day={day}
          second={second}
          today={today}
          unit={unit}
          change={change}
          onEdit={() => setForm(1)}
          onSwap={() => setForm("swap")}
        />
      )}
      {canMiss && !form && <MissButton plan={plan} day={day} isPast={localDate < today} />}
      {form === "swap" && (
        <SwapForm
          plan={plan}
          day={day}
          today={today}
          onClose={close}
          onSwapped={(date) => {
            close();
            onSelect(date);
          }}
        />
      )}
      {parts.map((part) =>
        form === part.part ? (
          <EditForm
            key={part.part}
            plan={plan}
            day={part}
            evening={isBlock ? undefined : second}
            onDirty={onDirty}
            onClose={close}
          />
        ) : isBlock ? (
          <BlockWorkout
            key={part.part}
            plan={plan}
            part={part}
            isToday={isToday}
            canChange={canChange && !form}
            unit={unit}
            change={change}
            onEdit={() => setForm(part.part)}
          />
        ) : (
          <PlannedWorkout key={part.part} part={part} />
        ),
      )}
      <Reasons day={day} />
      {next && <NextWorkout day={next} onSelect={onSelect} />}
    </section>
  );
}
