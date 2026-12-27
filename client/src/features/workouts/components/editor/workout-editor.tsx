"use client";

// The styles that several areas share load first, so an area can change them.
import "../workouts.module.css";

import type { SavedRun } from "@forma/contracts";
import { useEffect, useState } from "react";
import { useSync } from "@/shared/hooks/use-sync";
import { WorkoutForm } from "./workout-form";

/** Starts from a text, or from a workout that was saved today. */
export function WorkoutEditor({
  sessionId,
  initialText,
  initialName,
}: {
  sessionId?: string;
  initialText?: string;
  initialName?: string;
}) {
  const { today } = useSync();
  // Only initialize from the requested saved session once. Refetches must never reset edits.
  const [saved, setSaved] = useState<SavedRun>();
  const found = today.data?.sessions?.find(({ id }) => id === sessionId);
  useEffect(() => {
    if (found) setSaved((current) => current ?? found);
  }, [found]);
  if (sessionId && !saved)
    return (
      <p>
        {today.error?.message ??
          (today.isPending || found
            ? "Loading workout…"
            : "This session is unavailable for today.")}
      </p>
    );
  return <WorkoutForm saved={saved} initialText={initialText} initialName={initialName} />;
}
