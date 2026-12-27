import type { Plans } from "@forma/contracts";
import { useSettings } from "@/features/settings";
import styles from "../planner.module.css";
import { SetupForm } from "./setup-form";

/** Waits for the weeks and race times from Settings. Without them, the form starts from the last plan. */
export function Setup({ plans, onDone }: { plans: Plans; onDone: () => void }) {
  const { data, isPending } = useSettings();
  if (isPending) return <p className={styles.empty}>Loading your settings…</p>;
  return <SetupForm plans={plans} saved={data?.values} onDone={onDone} />;
}
