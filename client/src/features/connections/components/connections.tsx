"use client";

import type { Health } from "@forma/contracts";
import { Connection } from "./connection";
import styles from "./connections.module.css";
import { GarminConnection } from "./garmin-connection";
import { IntervalsConnection } from "./intervals-connection";

export function Connections({ health }: { health: Health | null }) {
  return (
    <div className={styles.list}>
      <IntervalsConnection health={health} />
      <GarminConnection health={health} />
      <Connection
        name="Forma API"
        purpose="Runs on this computer and keeps your keys."
        state={health ? "ok" : "problem"}
        status={health ? "Running" : "Not running"}
        help={
          <p>
            Start both apps with <code>npm run dev</code>, then reload this page.
          </p>
        }
      />
    </div>
  );
}
