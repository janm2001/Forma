import { suggestName } from "./naming";
import { intervalsText } from "./intervals-text";
import type {
  Duration,
  PaceKey,
  PreviewRequest,
  Target,
  WorkoutPreview,
  WorkoutStep,
} from "@forma/contracts";

function duration(amount: string, unit = "min"): Duration | null {
  const value = Number(amount);
  const time = /^(min|s)/i.test(unit);
  const scaled = value * (/^min/i.test(unit) ? 60 : /^km/i.test(unit) ? 1000 : 1);
  const rounded = Math.round(scaled);
  if (rounded < 1 || rounded > 1_000_000 || Math.abs(scaled - rounded) > 1e-8) return null;
  return time ? { durationS: rounded } : { distanceM: rounded };
}

function resolveTarget(text: string, start: number, request: PreviewRequest): Target {
  const offsets = { start, end: start + text.length };
  text = text.slice(1).trimStart();
  if (text.includes(":")) {
    const [min, sec] = text.split(/[:/]/);
    return { ...offsets, key: "fixed", paceSPerKm: Number(min) * 60 + Number(sec) };
  }
  const name = text.toLowerCase().replace(/\s*pace$/, "");
  if (name.startsWith("z")) {
    // Zone ceilings are percentages of threshold speed. Higher speed means fewer s/km.
    const index = Number(name.slice(1)) - 1;
    const zones = request.zones;
    const boundary = (i: number) => {
      const percent = zones?.upperPercent[i];
      if (!zones || !percent) return undefined;
      const seconds = Math.round((zones.thresholdSPerKm * 100) / percent);
      return seconds > 0 && seconds <= 5999 ? seconds : undefined;
    };
    const slowLimitSPerKm = boundary(index - 1);
    const paceSPerKm = index && !slowLimitSPerKm ? null : (boundary(index) ?? null);
    return { ...offsets, key: `z${index + 1}`, paceSPerKm, slowLimitSPerKm };
  }
  const key = (name.startsWith("half") || name === "hm" ? "half" : name) as PaceKey;
  return { ...offsets, key, paceSPerKm: request.pacesSPerKm?.[key] ?? null };
}

// Consume complete clauses only. The original string supplies offsets even for curly quotes and ×.
function parseStep(
  text: string,
  offset: number,
  request: PreviewRequest,
): WorkoutStep | { unknownAt: number } | null {
  const simple = /^(\d+(?:\.\d+)?)\s*(min|km|m|s)?\s*(wu|warm[ -]?up|cd|cool[ -]?down|easy)$/i.exec(
    text,
  );
  if (simple?.[1] && simple[3]) {
    const role = /^w/i.test(simple[3]) ? "warmup" : /^c/i.test(simple[3]) ? "cooldown" : "easy";
    if (role === "easy" && !simple[2]) return null;
    const length = duration(simple[1], simple[2]);
    return length && { position: offset, role, duration: length, inferredMinutes: !simple[2] };
  }

  const repeat = /^(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(min|km|m|s)/i.exec(text);
  if (!repeat?.[2]) return null;
  const count = Number(repeat[1]);
  const length = duration(repeat[2], repeat[3]);
  if (!length || count < 1 || count > 100) return null;

  let rest = text.slice(repeat[0].length).trimStart();
  const pace =
    /^@\s*((?:[1-9]\d?:[0-5]\d\s*\/km)|(?:5k|10k|half(?:[ -]?marathon)?|hm|marathon|threshold|z[1-9]\d?)(?:\s+pace)?)(?=$|\s|['‘’])/i.exec(
      rest,
    );
  let target: Target | null = null;
  if (pace) {
    target = resolveTarget(pace[0], offset + text.length - rest.length, request);
    rest = rest.slice(pace[0].length).trimStart();
  }
  const group: WorkoutStep = {
    role: "repeat",
    position: offset,
    count,
    work: { role: "work", duration: length, target },
    recovery: null,
    recoverAfterLast: false,
  };
  if (!rest) return group;
  const on = /^on(?:\s*\/\s*|\s+)/i.exec(rest);
  if (on) rest = rest.slice(on[0].length);
  const recovery =
    /^(?:['‘’@]\s*)?(\d+(?:\.\d+)?)\s*(min|km|m|s)\s*(jog|recovery|r|off|float(?:\s*@\s*([1-9]\d?):([0-5]\d)\s*\/km)?)(\s+after\s+(?:the\s+)?last)?$/i.exec(
      rest,
    );
  if (!recovery?.[1] || !recovery[3] || !!on !== /^off$/i.test(recovery[3]))
    return { unknownAt: text.length - rest.length };
  const gap = duration(recovery[1], recovery[2]);
  if (!gap || (count === 1 && !recovery[6])) return null;
  group.recovery = {
    role: "recovery",
    duration: gap,
    kind: on
      ? "off"
      : /^j/i.test(recovery[3])
        ? "jog"
        : /^f/i.test(recovery[3])
          ? "float"
          : "recovery",
    paceSPerKm: recovery[4] ? Number(recovery[4]) * 60 + Number(recovery[5]) : undefined,
  };
  group.recoverAfterLast = !!recovery[6];
  return group;
}

function sum(steps: WorkoutStep[]): WorkoutPreview["totals"] {
  const empty = () => ({ durationS: 0, distanceM: 0 });
  const result = {
    work: empty(),
    recovery: empty(),
    warmup: empty(),
    cooldown: empty(),
    reps: 0,
    recoveries: 0,
  };
  function add(total: ReturnType<typeof empty>, length: Duration, count = 1) {
    if ("durationS" in length) total.durationS += length.durationS * count;
    else total.distanceM += length.distanceM * count;
  }
  for (const step of steps) {
    if (step.role !== "repeat") {
      add(result[step.role === "easy" ? "work" : step.role], step.duration);
      continue;
    }
    result.reps += step.count;
    add(result.work, step.work.duration, step.count);
    if (step.recovery) {
      const gaps = step.count - (step.recoverAfterLast ? 0 : 1);
      add(result.recovery, step.recovery.duration, gaps);
      result.recoveries += gaps;
    }
  }
  return result;
}

export function preview(request: PreviewRequest): WorkoutPreview {
  const { rawText } = request;
  const steps: WorkoutStep[] = [];
  const warnings: WorkoutPreview["warnings"] = [];
  for (const match of rawText.matchAll(/[^,\n]+/g)) {
    const text = match[0].trim();
    if (!text) continue;
    const position = match.index + match[0].indexOf(text);
    const step = parseStep(text, position, request);
    if (!step || "unknownAt" in step) {
      const start = step?.unknownAt ?? 0;
      warnings.push({
        code: "unknown",
        position: position + start,
        message: `Check “${text.slice(start)}” at character ${position + start + 1}.`,
      });
      continue;
    }
    steps.push(step);
    const target = step.role === "repeat" && step.work.target;
    if (target && target.paceSPerKm === null) {
      warnings.push({
        code: "missingPace",
        position: target.start,
        message: `Set a pace for ${rawText.slice(target.start, target.end)}.`,
      });
    }
  }
  if (!steps.length && !warnings.length)
    warnings.push({ code: "empty", position: 0, message: "Enter a workout to preview the steps." });
  return {
    rawText,
    suggestedName: suggestName(steps),
    intervalsText: warnings.length ? null : intervalsText(steps),
    definition: { version: 1, steps },
    totals: sum(steps),
    warnings,
  };
}
