"use client";

import type { Health } from "@forma/contracts";
import { useMutation } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { request } from "@/shared/request";
import { errors, useSync } from "@/shared/sync";
import styles from "./connections.module.css";

type State = "ok" | "problem" | "unknown";

function Item({
  name,
  purpose,
  state,
  status,
  help,
  children,
}: {
  name: string;
  purpose: string;
  state: State;
  status: string;
  // Only shown while something needs fixing.
  help?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className={styles.item} aria-label={name}>
      <div>
        <div className={styles.name}>
          <h2>{name}</h2>
          <span className={styles.status} data-state={state} role="status">
            {status}
          </span>
        </div>
        <p>{purpose}</p>
      </div>
      {children}
      {state === "problem" && help && <div className={styles.help}>{help}</div>}
    </section>
  );
}

function KeySteps({ name, href, setting }: { name: string; href: string; setting: string }) {
  return (
    <ol>
      <li>
        Get your personal key from{" "}
        <a href={href} target="_blank" rel="noreferrer">
          {name} ↗
        </a>
      </li>
      <li>
        Set <code>{setting}</code> in <code>api/.env</code>. If there is no such file, copy{" "}
        <code>api/.env.example</code>.
      </li>
      <li>Restart Forma.</li>
    </ol>
  );
}

function Intervals({ health }: { health: Health | null }) {
  const { today, refresh } = useSync();
  const problem = !health ? "offline" : today.error?.status;
  const needsKey = problem === "missing" || problem === "rejected";
  return (
    <Item
      name="Intervals.icu"
      purpose="Gets the workouts you send. Reads your activities, notes and fitness."
      state={problem ? "problem" : today.data ? "ok" : "unknown"}
      status={
        today.isFetching
          ? "Checking…"
          : problem
            ? errors[problem]
            : today.data
              ? `Connected as ${today.data.athlete}`
              : "Not checked"
      }
      help={
        needsKey && (
          <KeySteps
            name="Intervals.icu settings"
            href="https://intervals.icu/settings"
            setting="INTERVALS_API_KEY"
          />
        )
      }
    >
      <button type="button" onClick={() => void refresh()} disabled={today.isFetching}>
        Check
      </button>
    </Item>
  );
}

function Garmin({ health }: { health: Health | null }) {
  const check = useMutation<{ connected: true }>({
    mutationFn: () => request("/api/garmin/check", "check", { method: "POST" }),
  });
  const configured = health?.garminConfigured;
  const problem = !health ? errors.offline : !configured ? "No key yet" : check.error?.message;
  return (
    <Item
      name="Garmin Connect"
      purpose="Imports your runs with their laps. Forma never writes to Garmin."
      state={problem ? "problem" : check.isSuccess ? "ok" : "unknown"}
      status={
        check.isPending ? "Checking…" : (problem ?? (check.isSuccess ? "Connected" : "Not checked"))
      }
      help={
        health && (
          <KeySteps
            name="the Garmin Personal API"
            href="https://developer.garmin.com/gc-developer-program/personal/personal-faq/"
            setting="GARMIN_API_KEY"
          />
        )
      }
    >
      <button
        type="button"
        onClick={() => check.mutate()}
        disabled={check.isPending || !configured}
      >
        Check
      </button>
    </Item>
  );
}

export function Connections({ health }: { health: Health | null }) {
  return (
    <div className={styles.list}>
      <Intervals health={health} />
      <Garmin health={health} />
      <Item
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
