import {
  type PlannedRace,
  type PlannedRaceEntry,
  type Plans,
  plannedRaceSchema,
} from "@forma/contracts";
import { useRef, useState } from "react";
import { raceLabels } from "@/features/principles";
import { confirmLeave, useUnsavedWarning } from "@/shared/unsaved";
import { buildDraft } from "./actions";
import { addDays, formatTime, readTime, weekday } from "./format";
import styles from "./planner.module.css";
import { usePlanChange } from "./queries";
import { readTimes, TimeField, TimesFields, timeTexts } from "./times-fields";

type Race = PlannedRaceEntry & { id: number };
const kmText = (km?: number) => (km ? String(km) : "");
const readKm = (text: string) => (/^\d{2,3}$/.test(text.trim()) ? Number(text) : undefined);

function RaceFields({ race, onChange }: { race: Race; onChange: (race: Race) => void }) {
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
      <label className={styles.field}>
        Distance
        <select
          value={race.race}
          onChange={(event) => onChange({ ...race, race: event.target.value as PlannedRace })}
        >
          {plannedRaceSchema.options.map((option) => (
            <option key={option} value={option}>
              {raceLabels[option]}
            </option>
          ))}
        </select>
      </label>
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

/** Asks for everything a plan needs. A new draft keeps past days and days that were changed. */
export function SetupForm({ plans, onDone }: { plans: Plans; onDone: () => void }) {
  const current = plans.draft ?? plans.approved;
  const settings = current?.settings;
  const isOver = settings?.races.every(({ localDate }) => localDate < plans.localDate);
  const nextRace = useRef(settings?.races.length ?? 0);
  const [races, setRaces] = useState<Race[]>(() => {
    const goal: Race = { id: -1, name: "", race: "10k", localDate: "", priority: "A" };
    if (!settings || isOver) return [goal];
    const all = settings.races.map((race, id) => ({ ...race, id }));
    return all.sort((a, b) => a.priority.localeCompare(b.priority));
  });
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

  const goal = races.find(({ priority }) => priority === "A");
  const others = races.filter((race) => race !== goal);
  const change = (next: Race) => setRaces(races.map((race) => (race.id === next.id ? next : race)));

  function build() {
    const goalTimeS = readTime(goalTime);
    const [currentWeekKm, highestWeekKm] = [readKm(now), readKm(highest)];
    if (!goalTimeS) return setProblem("Enter the goal time of your A race.");
    if (!currentWeekKm || !highestWeekKm)
      return setProblem("Enter your km a week now and the most you want to run.");
    setProblem(undefined);
    run(
      () =>
        buildDraft({
          races: races.map(({ id: _, ...race }) => race),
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

  if (!goal) return null;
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
          <RaceFields race={goal} onChange={change} />
          <TimeField label="Goal time" value={goalTime} required onChange={setGoalTime} />
        </div>
      </fieldset>
      <fieldset>
        <legend>B and C races</legend>
        <p>A B race gets two easy days before it and an easier week. A C race gets one easy day.</p>
        {others.map((race) => (
          <div key={race.id} className={styles.fields}>
            <RaceFields race={race} onChange={change} />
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
                setRaces(races.filter((item) => item !== race));
              }}
            >
              Remove
            </button>
          </div>
        ))}
        {races.length < 12 && (
          <button
            type="button"
            onClick={() => {
              setDirty(true);
              const id = nextRace.current++;
              setRaces([...races, { id, name: "", race: "5k", localDate: "", priority: "B" }]);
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
