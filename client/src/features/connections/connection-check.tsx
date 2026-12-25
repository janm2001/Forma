"use client";

import type { Health } from "@forma/contracts";
import { useActionState } from "react";
import { checkIntervals } from "./api";
import styles from "./connection-check.module.css";

const messages = {
  setup: "Add your personal key to enable a read-only check.",
  missing: "No key found. Set INTERVALS_API_KEY in api/.env and restart Forma.",
  ready: "Key configured. Check access to your athlete profile.",
  offline: "Can’t reach the local API. Restart Forma and retry.",
  connected: "Profile access verified. No workouts have been sent.",
  rejected: "Access denied. Check your key and account permissions.",
  limited: "Intervals.icu is limiting requests. Try again later.",
  unavailable: "Couldn’t verify access. Check your network and try again.",
};

export function ConnectionCheck({ health }: { health: Health | null }) {
  const [result, check, pending] = useActionState(checkIntervals, null);
  const state = result ?? (!health ? "offline" : health.intervalsConfigured ? "ready" : "setup");
  return (
    <div className={styles.provider}>
      <div className={styles.row}>
        <div>
          <h2>Intervals.icu</h2>
          <p aria-live="polite">{pending ? "Checking profile access…" : messages[state]}</p>
        </div>
        <form action={check}>
          <button type="submit" disabled={pending}>
            {pending ? "Checking…" : state === "connected" ? "Check again" : "Check connection"}{" "}
            <span aria-hidden="true">→</span>
          </button>
        </form>
      </div>
      <details open={state === "setup" || state === "missing" || state === "rejected"}>
        <summary>How to connect</summary>
        <ol>
          <li>
            Find your personal key in{" "}
            <a href="https://intervals.icu/settings" target="_blank" rel="noreferrer">
              Intervals.icu settings ↗
            </a>{" "}
            under Developer Settings.
          </li>
          <li>
            Copy <code>api/.env.example</code> to <code>api/.env</code> if needed. Set{" "}
            <code>INTERVALS_API_KEY</code> in that file.
          </li>
          <li>
            Restart Forma and select <b>Check connection</b>.
          </li>
        </ol>
      </details>
    </div>
  );
}
