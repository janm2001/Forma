import type { Library, Variation } from "@forma/contracts";
import Link from "next/link";
import { intentLabels, plural, surfaceLabels } from "../../utils/format";
import { workoutList } from "../../utils/variations";
import shared from "../library.module.css";
import { Classify } from "./classify";
import styles from "./variations.module.css";

export function VariationDetail({
  variation,
  library,
}: {
  variation: Variation;
  library: Library;
}) {
  const { key, label, intent, surface, recovery, lastNote, completions, partials } = variation;
  return (
    <aside className={`${shared.side} ${styles.detail}`} aria-label="Selected workout">
      <p className={`${shared.mono} ${styles.crumb}`}>
        {intent ? intentLabels[intent] : "Needs review"}
        {surface && ` / ${surfaceLabels[surface]}`}
      </p>
      <h2>{label}</h2>
      {intent && <p>{workoutList(variation)}</p>}
      <p>{recovery ? `${recovery} recovery` : "No recorded recovery"}</p>
      <Link className={styles.view} href={{ pathname: "/workouts", query: { variation: key } }}>
        View {plural(completions + partials, "session")} ↗
      </Link>
      {!intent && <Classify key={key} variation={variation} library={library} />}
      <div className={styles.note}>
        <h3 className={shared.mono}>Last note</h3>
        <p>{lastNote ?? "No notes yet. Open a session to add one."}</p>
      </div>
      {partials > 0 && (
        <p>
          {plural(partials, "partial session")} counted separately from{" "}
          {plural(completions, "completion")}.
        </p>
      )}
    </aside>
  );
}
