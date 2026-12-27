import type { WorkoutForm } from "../../hooks/use-workout-form";
import shared from "../workouts.module.css";
import styles from "./editor.module.css";

/** Says which part of the text can't be read, or why there is no preview. */
export function PreviewStatus({
  preview: { data, pending, retry },
}: {
  preview: WorkoutForm["preview"];
}) {
  const issues = data?.warnings.filter(({ code }) => code !== "missingPace") ?? [];
  return (
    <div role="status" className={`${shared.hint} ${styles.notice}`}>
      {!pending && issues.map((issue) => <p key={issue.position}>{issue.message}</p>)}
      {!pending && !data && (
        <>
          Forma API unavailable. Your draft is still here.{" "}
          <button onClick={() => void retry()} type="button">
            Retry
          </button>
        </>
      )}
      {!data && pending && "Updating preview…"}
    </div>
  );
}
