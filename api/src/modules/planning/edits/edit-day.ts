import type { EditDay, Principle } from "@forma/contracts";
import { BadRequestException } from "@nestjs/common";
import type { StoredDay } from "../builder/plan-context";
import {
  crossTitle,
  distanceOf,
  durationOf,
  nameWorkout,
  pacesOf,
  readWorkout,
} from "../paces/paces";
import { planOptions } from "../workouts/options";
import { type EditablePlan, fixedDay, openDay, type PlanEdit } from "./plan-edit";
import { resizedTitle } from "./resized-title";

/** The text without its reps and kilometres. */
const shapeOf = (text: string) => text.replace(/\d+(?=\s*[x×])|\d+(\.\d+)?(?=\s*km\b)/gi, "#");

/** Changes one run. The evening run of an easy or threshold day can be added and removed. */
export function editDay(
  { settings, days }: EditablePlan,
  { localDate, part, kind, text, onlyRun }: Omit<EditDay, "revision">,
  principles: Principle[],
): PlanEdit {
  const same = openDay(days, localDate);
  const [first] = same;
  const isBlock = first?.kind === "block";
  const isEvening = part === 2 && !isBlock;
  const day = same.find((item) => item.part === part) ?? first;
  if (!day || (kind === "block" && !isBlock))
    throw fixedDay("A special block has two workouts. Swap days to move it.");
  if (isEvening && kind !== "easy" && kind !== "rest")
    throw fixedDay("An evening run can only be easy.");
  if (isEvening && first?.kind === "rest")
    throw fixedDay("This is a rest day. Change it to an easy run first.");
  if (onlyRun && (isBlock || isEvening))
    throw fixedDay("Change the first run of the day to make it the only one.");
  const dates = [localDate];
  const others = same.filter((item) => item.part !== part);
  if (isEvening && kind === "rest")
    return { days: others.map((item) => ({ ...item, edited: true })), dates };
  const paces = pacesOf(settings);
  const planned = kind === "rest" ? "" : text;
  const workout = readWorkout(planned, paces);
  const steps = workout?.definition.steps ?? [];
  const problem = workout?.warnings.find(({ code }) => code !== "missingPace");
  if (problem || (kind !== "rest" && !steps.length))
    throw new BadRequestException({
      code: "unreadableWorkout",
      message: `${problem?.message ?? "Enter a workout."} Paces can be @3:20/km, @goal, @threshold, @10k or @95% 10k.`,
    });
  const isCross = kind === "cross";
  const distanceM = isCross ? 0 : distanceOf(steps, paces);
  const next = { text: planned, distanceM, edited: true };
  // Other reps or kilometres leave it the same workout, with the same reason.
  if (
    !isCross &&
    !(onlyRun && others.length) &&
    day.part === part &&
    kind === day.kind &&
    shapeOf(planned) === shapeOf(day.text)
  ) {
    const title = resizedTitle(day, nameWorkout(planned, steps), paces);
    return { days: [...others, { ...day, ...next, title }], dates };
  }
  const option = planOptions(settings, principles).find((item) => item.text === planned);
  const changed: StoredDay = {
    ...day,
    ...next,
    // A block that becomes another workout has one part.
    part: isEvening || kind === "block" ? part : 1,
    kind,
    title:
      kind === "block"
        ? day.title
        : kind === "rest"
          ? "Rest"
          : isCross
            ? crossTitle(settings.crossTraining.sport, durationOf(steps, paces))
            : (option?.title ?? nameWorkout(planned, steps)),
    why: day.part === part ? "You changed this day." : "You added this run.",
    link: null,
    principleKeys: [],
  };
  const keepsOthers = kind === "block" || (!isBlock && kind !== "rest" && !onlyRun);
  return { days: [...(keepsOthers ? others : []), changed], dates };
}
