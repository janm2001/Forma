"use client";

import type { Health } from "@forma/contracts";
import Link from "next/link";
import styles from "./library.module.css";
import { useGarminCheck } from "./queries";

export function GarminCheck({ health }: { health: Health | null }) {
  const check = useGarminCheck();
  const configured = health?.garminConfigured;
  return (
    <div className={styles.provider}>
      <div>
        <h2>Garmin Connect</h2>
        <p aria-live="polite">
          {check.isPending
            ? "Checking Garmin access…"
            : (check.error?.message ??
              (check.isSuccess
                ? "Account access verified. Forma only reads your runs."
                : !health
                  ? "Can’t reach the local API. Restart Forma and retry."
                  : configured
                    ? "Key configured. Check access to your account."
                    : "Add GARMIN_API_KEY to api/.env and restart Forma."))}
        </p>
        {check.isSuccess && <Link href="/workouts">Import runs in Workouts ↗</Link>}
      </div>
      <button
        type="button"
        onClick={() => check.mutate()}
        disabled={check.isPending || !configured}
      >
        {check.isPending ? "Checking…" : check.isSuccess ? "Check again" : "Check connection"}{" "}
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
