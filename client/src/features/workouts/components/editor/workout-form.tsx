import type { SavedRun } from "@forma/contracts";
import { useSync } from "@/shared/hooks/use-sync";
import { useWorkoutForm } from "../../hooks/use-workout-form";
import { examples } from "../../utils/examples";
import { describePreview } from "../../utils/targets";
import { IntervalsPanel } from "../intervals/intervals-panel";
import { WorkoutChart } from "../preview/workout-chart";
import { WorkoutReview } from "../review/workout-review";
import shared from "../workouts.module.css";
import styles from "./editor.module.css";
import { EditorHeading } from "./editor-heading";
import { InstructionsField } from "./instructions-field";
import { NameField } from "./name-field";
import { PreviewDetails } from "./preview-details";
import { PreviewStatus } from "./preview-status";
import { SavedRuns } from "./saved-runs";

const shortDay = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export function WorkoutForm({
  saved,
  initialText,
  initialName,
}: {
  saved?: SavedRun;
  initialText?: string;
  initialName?: string;
}) {
  const editor = useWorkoutForm(saved, {
    rawText: initialText || examples[0],
    name: initialName ?? null,
  });
  const { name, preview, session, targets } = editor;
  const { data } = preview;
  const { date, today: account, refresh } = useSync();
  const today = date && shortDay.format(new Date(date));
  const sessions =
    account.data && account.data.localDate === date ? (account.data.sessions ?? []) : [];
  return (
    <section className={styles.editor} aria-label="Create workout">
      <EditorHeading today={today} session={session} onNew={editor.startNew} />
      <NameField control={editor.form.control} name={name} />
      <InstructionsField register={editor.form.register} onText={editor.setText} />
      <PreviewStatus preview={preview} />
      {data && data.definition.steps.length > 0 && (
        <>
          <PreviewDetails editor={editor} preview={data} />
          <WorkoutChart steps={data.definition.steps} />
          <div className={shared.actions}>
            <p role="status">{describePreview(data, targets, editor.hasWrongPace)}</p>
            <WorkoutReview
              name={name.trim()}
              data={data}
              date={date}
              today={today}
              session={session}
              onPosted={(receipt) => {
                editor.setSession(receipt.session);
                void refresh();
              }}
              ready={editor.isReady}
              workout={editor.workout}
            />
          </div>
        </>
      )}
      <IntervalsPanel
        result={account.data ?? (account.error ? { status: account.error.status } : null)}
        refresh={refresh}
        pending={account.isFetching}
        date={date}
      />
      {sessions.length > 0 && (
        <SavedRuns runs={sessions} disabled={account.isFetching} onLoad={editor.load} />
      )}
    </section>
  );
}
