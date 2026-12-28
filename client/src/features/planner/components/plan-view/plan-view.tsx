import { type Plan, type PlanDay, type Plans, phaseSchema } from "@forma/contracts";
import { useCallback, useState } from "react";
import { crossText } from "@/features/settings";
import { confirmLeave, useUnsavedWarning } from "@/shared/hooks/use-unsaved-warning";
import { useFollowDay } from "../../hooks/use-follow-day";
import { useUnit } from "../../hooks/use-unit";
import { showPlanner } from "../../utils/address";
import { isEasyDay } from "../../utils/titles";
import { Calendar } from "../calendar/calendar";
import { DayPanel } from "../day-panel/day-panel";
import { IntensityWeeks } from "../intensity/intensity-weeks";
import { Paces } from "../paces/paces";
import shared from "../planner.module.css";
import { ResultKey } from "../results/result-key";
import { Suggestions } from "../suggestions/suggestions";
import { Checks } from "./checks";
import { PhaseBar } from "./phase-bar";
import { PlanHeader } from "./plan-header";
import { PlanStatus } from "./plan-status";
import styles from "./plan-view.module.css";

/** Today when it is one of these days, or else the first workout. */
const firstOf = (days: PlanDay[], today: string) =>
  days.find(({ localDate }) => localDate === today) ??
  days.find((day) => !isEasyDay(day)) ??
  days[0];

export function PlanView({ plan, plans, day }: { plan: Plan; plans: Plans; day: string | null }) {
  const { days, settings } = plan;
  const today = plans.localDate;
  const selected = days.find(({ localDate }) => localDate === day) ?? firstOf(days, today);
  const date = selected?.localDate;
  const [dirty, setDirty] = useState(false);
  useUnsavedWarning(
    dirty,
    useCallback(() => setDirty(false), []),
  );
  const [unit, setUnit] = useUnit();
  const follow = useFollowDay(date);

  if (!selected || !date) return null;
  const { phase } = selected;
  const phaseDays = days.filter((item) => item.phase === phase);
  const shown = new Set(phaseDays.map(({ localDate }) => localDate));

  function open(next?: string) {
    if (!next || next === date || (dirty && !confirmLeave())) return;
    setDirty(false);
    const isOther = plan.state === "APPROVED" && plans.draft;
    showPlanner({ ...(isOther && { plan: "approved" }), day: next });
  }
  function openSetup() {
    if (dirty && !confirmLeave()) return;
    showPlanner({ view: "setup" });
    window.scrollTo(0, 0);
  }

  return (
    <div className={shared.page}>
      <PlanHeader plan={plan} days={phaseDays} today={today} />
      <PlanStatus plan={plan} plans={plans} date={date} dirty={dirty} onSetup={openSetup} />
      <Suggestions plan={plan} plans={plans} />
      <PhaseBar
        phases={phaseSchema.options.filter((option) => days.some((item) => item.phase === option))}
        phase={phase}
        days={phaseDays}
        unit={unit}
        onUnit={setUnit}
        onPhase={(next) =>
          open(
            firstOf(
              days.filter((item) => item.phase === next),
              today,
            )?.localDate,
          )
        }
      />
      <div className={styles.body}>
        <Calendar
          plan={plan}
          days={phaseDays}
          selected={date}
          today={today}
          unit={unit}
          onSelect={(next) => {
            follow();
            open(next);
          }}
        />
        <DayPanel
          key={date}
          plan={plan}
          parts={days.filter(({ localDate }) => localDate === date)}
          today={today}
          hasDraft={!!plans.draft}
          unit={unit}
          next={days.find((item) => item.localDate > date && item.part === 1 && !isEasyDay(item))}
          onDirty={setDirty}
          onSelect={open}
        />
      </div>
      {plan.results.some(({ localDate }) => shown.has(localDate)) && <ResultKey />}
      <Checks plan={plan} onSelect={open} />
      <IntensityWeeks plan={plan} />
      <Paces plan={plan} fitness={plans.fitness} />
      <div className={shared.foot}>
        <p>
          {settings.currentWeekKm} km a week now, {settings.highestWeekKm} km at most
          {settings.crossTraining.daysPerWeek > 0 && `, ${crossText(settings.crossTraining)}`}.
        </p>
      </div>
    </div>
  );
}
