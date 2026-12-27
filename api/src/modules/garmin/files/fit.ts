import { unzipSync } from "fflate";
import { z } from "zod";
import type { SourceLap } from "../../activities/laps/interpret";

const maxBytes = 32 * 1024 * 1024;
const label = z.union([z.string(), z.number()]).nullish();
const quantity = z.number().nonnegative().nullish();
const lapSchema = z.object({
  totalDistance: quantity,
  totalTimerTime: quantity,
  avgHeartRate: quantity,
  intensity: label,
  lapTrigger: label,
  wktStepIndex: z.number().int().nonnegative().nullish(),
});
const stepSchema = z.object({
  durationType: label,
  durationTime: quantity,
  durationDistance: quantity,
  durationValue: quantity,
  repeatSteps: z.number().int().positive().nullish(),
});
type Step = z.infer<typeof stepSchema>;

// A repeat step points back at its first child. Nested repeats multiply.
function prescribed(steps: Step[], index: number | null | undefined) {
  const step = index == null ? undefined : steps[index];
  if (index == null || !step) return null;
  let count = 1;
  let repeatIndex: number | null = null;
  steps.forEach((repeat, i) => {
    if (repeat.durationType !== "repeatUntilStepsCmplt" || !repeat.repeatSteps) return;
    if (i <= index || (repeat.durationValue ?? i) > index) return;
    count *= repeat.repeatSteps;
    repeatIndex = i;
  });
  return {
    stepIndex: index,
    repeatIndex,
    plannedCount: repeatIndex === null ? null : count,
    plannedDistanceM: step.durationType === "distance" ? (step.durationDistance ?? null) : null,
    plannedDurationS: step.durationType === "time" ? (step.durationTime ?? null) : null,
  };
}

export type DecodedActivity = Awaited<ReturnType<typeof decodeActivity>>;

export async function decodeActivity(original: Uint8Array) {
  let fit = original;
  if (original[0] === 0x50 && original[1] === 0x4b) {
    const files = unzipSync(original, {
      filter: (file) => /\.fit$/i.test(file.name) && file.originalSize <= maxBytes,
    });
    const [only, ...others] = Object.values(files);
    if (!only || others.length) throw new Error("Ambiguous activity files");
    fit = only;
  }
  const { Decoder, Stream } = await import("@garmin/fitsdk");
  const decoder = new Decoder(Stream.fromByteArray(fit));
  if (!decoder.isFIT() || !decoder.checkIntegrity()) throw new Error("Invalid FIT");
  const { messages, errors } = decoder.read();
  if (errors.length) throw new Error("Incomplete FIT");
  const laps = z.array(lapSchema).parse(messages.lapMesgs ?? []);
  const steps = z
    .array(stepSchema)
    .catch([])
    .parse(messages.workoutStepMesgs ?? []);
  const workoutName = z.string().nullish().catch(null).parse(messages.workoutMesgs?.[0]?.wktName);
  // Garmin stores the athlete's 1–10 rating as 10–100. Zero means no rating.
  const rating = z
    .number()
    .nullish()
    .catch(null)
    .parse((messages.sessionMesgs?.[0] as { workoutRpe?: unknown } | undefined)?.workoutRpe);
  const rpe = rating ? Math.round(rating / 10) : 0;
  return {
    workoutName: workoutName ?? null,
    rpe: rpe >= 1 && rpe <= 10 ? rpe : null,
    laps: laps.map(
      (lap, sequence): SourceLap => ({
        sequence,
        distanceM: lap.totalDistance ?? null,
        timerS: lap.totalTimerTime ?? null,
        // A zero is Garmin's placeholder for a missing heart rate.
        avgHrBpm: lap.avgHeartRate || null,
        intensity: lap.intensity == null ? null : String(lap.intensity),
        trigger: lap.lapTrigger == null ? null : String(lap.lapTrigger),
        stepIndex: null,
        repeatIndex: null,
        plannedCount: null,
        plannedDistanceM: null,
        plannedDurationS: null,
        ...prescribed(steps, lap.wktStepIndex),
      }),
    ),
  };
}
