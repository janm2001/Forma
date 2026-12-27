import type { Period } from "@forma/contracts";
import { plannedToday, usePlans } from "@/features/planner";
import { useSync } from "@/shared/hooks/use-sync";
import { SyncNotice } from "../heading/sync-notice";
import styles from "../overview.module.css";
import { Today } from "./today";
import { Week } from "./week";

/** This week, next to the sessions of today. */
export function Agenda({ week }: { week?: Period }) {
  const { date, today } = useSync();
  const { data: plans } = usePlans();
  const { workouts, sessions = [] } = today.data ?? {};
  // A workout from the plan leaves this list once it is sent.
  const sent = sessions?.map(({ workout }) => workout.rawText) ?? [];
  const planned = plans?.localDate === date ? plannedToday(plans) : [];
  return (
    <div className={styles.agenda}>
      <div>{week && <Week week={week} date={date} workouts={workouts} />}</div>
      <div>
        <SyncNotice query={today} />
        <Today
          workouts={workouts}
          planned={planned.filter(({ resolvedText }) => !sent.includes(resolvedText))}
          completed={week?.activities.filter(({ startLocal }) => startLocal.startsWith(date))}
        />
      </div>
    </div>
  );
}
