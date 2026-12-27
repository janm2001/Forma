import type { DayKind, Plan, PlanDay } from "@forma/contracts";
import { useState } from "react";
import { editDay, swapDays } from "./actions";
import { addDays, amount, dayDate, dayTitle, kindLabels, monday } from "./format";
import styles from "./planner.module.css";
import { usePlanChange } from "./queries";

type EditableKind = Exclude<DayKind, "race">;
interface FormProps {
  plan: Plan;
  day: PlanDay;
  onDirty: (dirty: boolean) => void;
  onClose: () => void;
}

function FormFoot({
  label,
  pending,
  error,
  disabled,
  onClose,
}: {
  label: string;
  pending: boolean;
  error?: string;
  disabled?: boolean;
  onClose: () => void;
}) {
  return (
    <div className={styles.foot}>
      <div role="status">
        {error && <p className={styles.warning}>{error}</p>}
        {pending && <p>Saving…</p>}
      </div>
      <button type="submit" disabled={pending || disabled}>
        {label}
      </button>
      <button type="button" className={styles.quiet} disabled={pending} onClick={onClose}>
        Cancel
      </button>
    </div>
  );
}

/** Changes one workout, by hand or with one from the list. */
export function EditForm({
  plan,
  day,
  evening,
  onDirty,
  onClose,
}: FormProps & {
  // The second run of a day that isn't a special block.
  evening?: PlanDay;
}) {
  const [text, setText] = useState(day.text);
  const [kind, setKind] = useState<EditableKind>(day.kind === "race" ? "easy" : day.kind);
  // A changed easy day becomes one run, unless the athlete wants two.
  const [keepEvening, setKeepEvening] = useState(day.kind !== "easy");
  const { pending, error, run } = usePlanChange();
  const groups = [...new Set(plan.options.map(({ group }) => group))];
  const isPart = day.kind === "block";
  return (
    <form
      className={styles.dayForm}
      onChange={() => onDirty(true)}
      onSubmit={(event) => {
        event.preventDefault();
        const { localDate, part } = day;
        const onlyRun = (evening && kind !== "rest" && !keepEvening) || undefined;
        run(
          () => editDay(plan.id, { revision: plan.revision, localDate, part, kind, text, onlyRun }),
          onClose,
        );
      }}
    >
      <label className={styles.field}>
        Pick a workout
        <select
          value=""
          onChange={(event) => {
            const option = plan.options.find(({ title }) => title === event.target.value);
            if (!option || option.kind === "race") return;
            setText(option.text);
            setKind(option.kind);
          }}
        >
          <option value="" disabled>
            Choose from the list
          </option>
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {plan.options
                .filter((option) => option.group === group)
                .map(({ title }) => (
                  <option key={title}>{title}</option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      {kind !== "rest" && (
        <label className={styles.field}>
          Or write it
          <textarea
            rows={3}
            maxLength={1500}
            spellCheck={false}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <small>
            Paces can be @goal, @threshold, @10k, @95% 10k or @3:20/km. All but the last one change
            with your race times.
          </small>
        </label>
      )}
      <label className={styles.field}>
        Counts as
        <select value={kind} onChange={(event) => setKind(event.target.value as EditableKind)}>
          {(Object.keys(kindLabels) as EditableKind[])
            // A block is two workouts, so another day can only become one by swapping.
            .filter((option) => option !== "block" || isPart)
            .map((option) => (
              <option key={option} value={option}>
                {kindLabels[option]}
              </option>
            ))}
        </select>
        <small>
          {isPart && kind !== "block"
            ? "This replaces both workouts of the special block."
            : kind === "rest"
              ? "This removes every run of the day."
              : kind === "cross"
                ? "Only the time counts, such as 45min easy. The sport comes from your plan."
                : "This decides how many easy days should follow."}
        </small>
      </label>
      {evening && kind !== "rest" && (
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={keepEvening}
            onChange={(event) => setKeepEvening(event.target.checked)}
          />
          Keep the evening run ({amount([evening], "km")})
        </label>
      )}
      <FormFoot
        label="Save workout"
        pending={pending}
        error={error}
        disabled={kind !== "rest" && !text.trim()}
        onClose={onClose}
      />
    </form>
  );
}

/** Swaps this day with one from the same week or a week next to it. */
export function SwapForm({
  plan,
  day,
  today,
  onDirty,
  onClose,
  onSwapped,
}: FormProps & { today: string; onSwapped: (date: string) => void }) {
  const [to, setTo] = useState("");
  const { pending, error, run } = usePlanChange();
  const { localDate } = day;
  const first = addDays(monday(localDate), -7);
  const last = addDays(monday(localDate), 13);
  const choices = plan.days.filter(
    (item) =>
      item.part === 1 &&
      item.kind !== "race" &&
      item.localDate !== localDate &&
      item.localDate >= today &&
      item.localDate >= first &&
      item.localDate <= last,
  );
  return (
    <form
      className={styles.dayForm}
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => swapDays(plan.id, { revision: plan.revision, from: localDate, to }),
          () => {
            onDirty(false);
            onSwapped(to);
          },
        );
      }}
    >
      <label className={styles.field}>
        Swap with
        <select value={to} onChange={(event) => setTo(event.target.value)}>
          <option value="" disabled>
            Choose a day
          </option>
          {choices.map((item) => (
            <option key={item.localDate} value={item.localDate}>
              {dayDate(item.localDate)} ·{" "}
              {dayTitle(plan.days.filter((part) => part.localDate === item.localDate))}
            </option>
          ))}
        </select>
      </label>
      <FormFoot
        label="Swap days"
        pending={pending}
        error={error}
        disabled={!to}
        onClose={onClose}
      />
    </form>
  );
}
