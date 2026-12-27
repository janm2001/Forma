import { expandSteps, type Duration, type WorkoutStep } from "@forma/contracts";

function lengthText(duration: Duration) {
  if ("distanceM" in duration) return `${duration.distanceM / 1000}km`;
  return duration.durationS % 60 === 0 ? `${duration.durationS / 60}m` : `${duration.durationS}s`;
}

const paceText = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}/km Pace`;

// Expand the final rep explicitly so Intervals.icu never adds a trailing recovery.
export function intervalsText(steps: WorkoutStep[]) {
  return expandSteps(steps)
    .map(({ step }) => {
      const length = lengthText(step.duration);
      switch (step.role) {
        case "warmup":
          return `- ${length} intensity=warmup`;
        case "cooldown":
          return `- ${length} intensity=cooldown`;
        case "easy":
          return `- Easy ${length}`;
        case "recovery": {
          const label = { jog: "Jog", float: "Float", recovery: "Recovery", off: "Recovery" };
          const pace = step.paceSPerKm ? ` ${paceText(step.paceSPerKm)}` : "";
          return `- ${label[step.kind]} ${length}${pace} intensity=recovery`;
        }
        case "work": {
          const { target } = step;
          if (!target) return `- ${length}`;
          if (!target.paceSPerKm) throw new Error("Unresolved target");
          if (target.key.startsWith("z")) return `- ${length} ${target.key.toUpperCase()} Pace`;
          return `- ${length} ${paceText(target.paceSPerKm)}`;
        }
      }
      throw new Error("Unsupported workout step");
    })
    .join("\n");
}
