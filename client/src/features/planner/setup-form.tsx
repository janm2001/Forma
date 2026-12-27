import {
  type GoalRace,
  type OtherRace,
  type PlannedRace,
  type Plans,
  plannedRaceSchema,
} from "@forma/contracts";
import { type ReactNode, useRef, useState } from "react";
import { raceLabels } from "@/features/principles";
import { confirmLeave, useUnsavedWarning } from "@/shared/unsaved";
import { buildDraft } from "./actions";
import { addDays, formatTime, lengthText, readLength, readTime, weekday } from "./format";
import styles from "./planner.module.css";
import { usePlanChange } from "./queries";
import { readTimes, TimeField, TimesFields, timeTexts } from "./times-fields";

/** A B or C race while it is typed. The length can be anything, such as 800 m or 1 h. */
interface Other extends Omit<OtherRace, "length"> {
  id: number;
  length: string;
}
const suggestions = [
  "400 m",
  "800 m",
  "1500 m",
  "Mile",
  "3K",
  "5K",
  "10K",
  "10 miles",
  "1 h",
  "Half",
  "Marathon",
];
const kmText = (km?: number) => (km ? String(km) : "");
const readKm = (text: string) => (/^\d{2,3}$/.test(text.trim()) ? Number(text) : undefined);

function RaceFields<R extends { name: string; localDate: string }>({
  race,
  onChange,
  children,
}: {
  race: R;
  onChange: (race: R) => void;
  children: ReactNode;
}) {
  return (
    <>
      <label className={styles.field}>
        Name
        <input
          value={race.name}
          required
          maxLength={60}
          onChange={(event) => onChange({ ...race, name: event.target.value })}
        />
      </label>
      {children}
      <label className={styles.field}>
        Date
        <input
          type="date"
          value={race.localDate}
          required
          onChange={(event) => onChange({ ...race, localDate: event.target.value })}
        />
      </label>
    </>
  );
}

function LengthField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const invalid = !!value.trim() && !readLength(value);
  return (
    <label className={styles.field}>
      Distance or time
      <input
        value={value}
        required
        list="race-lengths"
        placeholder="800 m or 1 h"
        autoComplete="off"
        maxLength={20}
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.value)}
      />
      {invalid && (
        <small className={styles.warning}>Add a unit, such as 800 m, 10 km, 10 miles or 1 h.</small>
      )}
    </label>
  );
}

/** Asks for everything a plan needs. A new draft keeps past days and days that were changed. */
export function SetupForm({ plans, onDone }: { plans: Plans; onDone: () => void }) {
  const current = plans.draft ?? plans.approved;
  const settings = current?.settings;
  const isOver = settings?.races.every(({ localDate }) => localDate < plans.localDate);
  const nextRace = useRef(settings?.races.length ?? 0);
  const [goal, setGoal] = useState<GoalRace>(() => {
    const known = settings?.races.find((race): race is GoalRace => race.priority === "A");
    return !known || isOver ? { name: "", race: "10k", localDate: "", priority: "A" } : known;
  });
  const [others, setOthers] = useState<Other[]>(() =>
    (isOver ? [] : (settings?.races ?? []))
      .flatMap((race, id) =>
        race.priority === "A" ? [] : { ...race, id, length: lengthText(race.length) },
      )
      .sort((a, b) => a.priority.localeCompare(b.priority)),
  );
  const [goalTime, setGoalTime] = useState(
    settings && !isOver ? formatTime(settings.goalTimeS) : "",
  );
  const [times, setTimes] = useState(() => timeTexts(settings?.timesS));
  const { recent, localDate: today } = plans;
  const [now, setNow] = useState(kmText(settings?.currentWeekKm ?? recent?.averageWeekKm));
  const [highest, setHighest] = useState(kmText(settings?.highestWeekKm ?? recent?.highestWeekKm));
  // Plans start on a Monday, unless the athlete chooses another day.
  const [startsOn, setStartsOn] = useState(
    settings && !isOver ? settings.startsOn : addDays(today, (7 - weekday(today)) % 7),
  );
  const [dirty, setDirty] = useState(false);
  const [problem, setProblem] = useState<string>();
  const { pending, error, run } = usePlanChange();
  const [discard] = useState(() => () => setDirty(false));
  useUnsavedWarning(dirty, discard);

  const change = (next: Other) =>
    setOthers(others.map((race) => (race.id === next.id ? next : race)));

  function build() {
    const goalTimeS = readTime(goalTime);
    const [currentWeekKm, highestWeekKm] = [readKm(now), readKm(highest)];
    if (!goalTimeS) return setProblem("Enter the goal time of your A race.");
    if (!currentWeekKm || !highestWeekKm)
      return setProblem("Enter your km a week now and the most you want to run.");
    const races = others.flatMap(({ id: _, length: text, ...race }) => {
      const length = readLength(text);
      return length ? { ...race, length } : [];
    });
    if (races.length < others.length)
      return setProblem("Enter the distance or time of every race.");
    setProblem(undefined);
    run(
      () =>
        buildDraft({
          races: [goal, ...races],
          goalTimeS,
          timesS: readTimes(times),
          currentWeekKm,
          highestWeekKm,
          startsOn,
        }),
      () => {
        setDirty(false);
        onDone();
      },
    );
  }

  const message = problem ?? error;
  return (
    <form
      className={styles.setup}
      aria-label="Build a plan"
      onChange={() => setDirty(true)}
      onSubmit={(event) => {
        event.preventDefault();
        const marked = event.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]');
        if (marked) return marked.focus();
        if (!pending) build();
      }}
    >
      <h2>{current ? "Change your plan" : "Build a plan"}</h2>
      <fieldset>
        <legend>A race</legend>
        <p>The race everything is planned for.</p>
        <div className={styles.fields}>
          <RaceFields race={goal} onChange={setGoal}>
            <label className={styles.field}>
              Distance
              <select
                value={goal.race}
                onChange={(event) => setGoal({ ...goal, race: event.target.value as PlannedRace })}
              >
                {plannedRaceSchema.options.map((option) => (
                  <option key={option} value={option}>
                    {raceLabels[option]}
                  </option>
                ))}
              </select>
            </label>
          </RaceFields>
          <TimeField label="Goal time" value={goalTime} required onChange={setGoalTime} />
        </div>
      </fieldset>
      <fieldset>
        <legend>B and C races</legend>
        <p>
          Any distance or time counts, from 400 m to a one hour race. A B race gets two easy days
          before it and an easier week. A C race gets one easy day.
        </p>
        <datalist id="race-lengths">
          {suggestions.map((length) => (
            <option key={length} value={length} />
          ))}
        </datalist>
        {others.map((race) => (
          <div key={race.id} className={styles.fields}>
            <RaceFields race={race} onChange={change}>
              <LengthField value={race.length} onChange={(length) => change({ ...race, length })} />
            </RaceFields>
            <label className={styles.field}>
              Importance
              <select
                value={race.priority}
                onChange={(event) =>
                  change({ ...race, priority: event.target.value === "B" ? "B" : "C" })
                }
              >
                <option value="B">B race</option>
                <option value="C">C race</option>
              </select>
            </label>
            <button
              type="button"
              className={styles.quiet}
              aria-label={`Remove ${race.name || "race"}`}
              onClick={() => {
                setDirty(true);
                setOthers(others.filter((item) => item !== race));
              }}
            >
              Remove
            </button>
          </div>
        ))}
        {others.length < 11 && (
          <button
            type="button"
            onClick={() => {
              setDirty(true);
              const id = nextRace.current++;
              setOthers([...others, { id, name: "", length: "", localDate: "", priority: "B" }]);
            }}
          >
            + Add race
          </button>
        )}
      </fieldset>
      <fieldset>
        <legend>Times you can run now</legend>
        <p>One time is enough. Forma fills in the others and sets your training paces from them.</p>
        <div className={styles.fields}>
          <TimesFields times={times} onChange={setTimes} />
        </div>
      </fieldset>
      <fieldset>
        <legend>Your weeks</legend>
        {recent && (
          <p>
            Your imported runs show {recent.averageWeekKm} km a week in the last 4 weeks and{" "}
            {recent.highestWeekKm} km in your highest week of the last 12.
          </p>
        )}
        <div className={styles.fields}>
          <label className={styles.field}>
            Km a week now
            <input
              inputMode="numeric"
              autoComplete="off"
              required
              value={now}
              aria-invalid={!!now.trim() && !readKm(now)}
              onChange={(event) => setNow(event.target.value)}
            />
          </label>
          <label className={styles.field}>
            Most km a week
            <input
              inputMode="numeric"
              autoComplete="off"
              required
              value={highest}
              aria-invalid={!!highest.trim() && !readKm(highest)}
              onChange={(event) => setHighest(event.target.value)}
            />
          </label>
          <label className={styles.field}>
            First day
            <input
              type="date"
              required
              value={startsOn}
              onChange={(event) => setStartsOn(event.target.value)}
            />
          </label>
        </div>
      </fieldset>
      <div className={styles.foot}>
        <div role="status">
          {message ? (
            <p className={styles.warning}>{message}</p>
          ) : (
            <p>
              {pending
                ? "Building your plan…"
                : current
                  ? "You get a new draft. Past days and days you changed stay as they are."
                  : "You get a draft. Nothing counts until you approve it."}
            </p>
          )}
        </div>
        <button type="submit" disabled={pending}>
          Build plan ↗
        </button>
        {current && (
          <button
            type="button"
            className={styles.quiet}
            disabled={pending}
            onClick={() => {
              if (dirty && !confirmLeave()) return;
              setDirty(false);
              onDone();
            }}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
