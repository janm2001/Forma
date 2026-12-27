import type { SavedRun, SessionRef, Target } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useSync } from "@/shared/hooks/use-sync";
import { type WorkoutFormValues, workoutFormSchema } from "../schemas/workout-form";
import { formatPace, readPace } from "../utils/format";
import { replacePaces, targetsOf } from "../utils/targets";
import { usePreview } from "./use-preview";

const empty: WorkoutFormValues = { name: null, rawText: "", paces: {}, fixedPaces: {} };
const valuesOf = ({ name, workout }: SavedRun): WorkoutFormValues => ({
  name,
  rawText: workout.rawText,
  paces: Object.fromEntries(
    Object.entries(workout.pacesSPerKm ?? {}).map(([key, value]) => [key, formatPace(value)]),
  ),
  fixedPaces: {},
});
const refOf = ({ id, revision }: SavedRun): SessionRef => ({ id, revision });

/** The workout while it is written, with a preview that follows the text. */
export function useWorkoutForm(saved: SavedRun | undefined, start: Partial<WorkoutFormValues>) {
  const form = useForm<WorkoutFormValues>({
    resolver: zodResolver(workoutFormSchema),
    mode: "onChange",
    defaultValues: saved ? valuesOf(saved) : { ...empty, ...start },
  });
  const { reset, setFocus, setValue } = form;
  // The saved run that a change applies to.
  const [session, setSession] = useState(saved && refOf(saved));
  const { today } = useSync();
  const { thresholdSPerKm, zoneUpperPercent = [] } = today.data ?? {};

  const { name, rawText, paces, fixedPaces } = form.watch();
  // Threshold pace comes from Intervals.icu until another one is typed.
  const typedPaces = {
    ...paces,
    threshold: paces.threshold ?? (thresholdSPerKm ? formatPace(thresholdSPerKm) : ""),
  };
  const workout = {
    rawText,
    pacesSPerKm: Object.fromEntries(
      // A shown field that nobody typed in has no value.
      Object.entries(typedPaces).map(([key, value = ""]) => [key, readPace(value)]),
    ),
    zones: thresholdSPerKm ? { thresholdSPerKm, upperPercent: zoneUpperPercent } : undefined,
  };
  const preview = usePreview(workout);
  const { data, pending } = preview;
  const targets = targetsOf(data?.definition.steps ?? []);
  const hasFixedPaces = Object.keys(fixedPaces).length > 0;
  const hasWrongPace = Object.values(fixedPaces).some((pace) => !readPace(pace));

  // The text holds the typed paces once the API has read it.
  const isRead = data?.rawText === rawText;
  useEffect(() => {
    if (isRead && hasFixedPaces && !hasWrongPace) setValue("fixedPaces", {});
  }, [isRead, hasFixedPaces, hasWrongPace, setValue]);

  function setText(text: string) {
    setValue("rawText", text);
    setValue("fixedPaces", {});
  }
  /** Changes a pace that is written in the text. */
  function setFixedPace({ start }: Target, pace: string) {
    const next = { ...fixedPaces, [start]: pace };
    setValue("fixedPaces", next, { shouldValidate: true });
    const text = data && replacePaces(data.rawText, targets, next);
    if (text) setValue("rawText", text);
  }
  function load(run: SavedRun) {
    reset(valuesOf(run));
    setSession(refOf(run));
    setFocus("rawText");
  }
  function startNew() {
    reset(empty);
    setSession(undefined);
  }
  const shownName = name ?? data?.suggestedName ?? "";
  return {
    form,
    workout,
    preview,
    targets,
    session,
    setSession,
    typedPaces,
    fixedPaces,
    hasFixedPaces,
    hasWrongPace,
    name: shownName,
    isReady: !!shownName.trim() && !!data?.intervalsText && !pending && !hasWrongPace,
    setText,
    setFixedPace,
    load,
    startNew,
  };
}
export type WorkoutForm = ReturnType<typeof useWorkoutForm>;
