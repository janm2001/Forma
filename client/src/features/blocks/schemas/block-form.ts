import { type BlockEdit, blockEditSchema } from "@forma/contracts";
import { z } from "zod";
import { formatTime, readTime } from "@/shared/utils/race-time";

/** Typed values of a block. An empty time means that nobody knows it. */
export const blockFormSchema = z.object({
  race: blockEditSchema.shape.race,
  conclusion: blockEditSchema.shape.conclusion,
  name: z.string().trim().min(1, "Give the race a name.").max(120),
  startsOn: z.iso.date("Choose a date."),
  raceOn: z.iso.date("Choose a date."),
  time: z.string().transform((text, context) => {
    if (!text.trim()) return null;
    const timeS = readTime(text);
    if (timeS && timeS >= 90 && timeS <= 14400) return timeS;
    context.addIssue({ code: "custom", message: "Enter a time such as 31:55." });
    return z.NEVER;
  }),
});
export type BlockFormValues = z.input<typeof blockFormSchema>;

export const blockFormValues = ({
  name,
  race,
  startsOn,
  raceOn,
  timeS,
  conclusion,
}: Omit<BlockEdit, "revision" | "activityId">): BlockFormValues => ({
  name,
  race,
  startsOn,
  raceOn,
  time: timeS ? formatTime(timeS) : "",
  conclusion,
});
