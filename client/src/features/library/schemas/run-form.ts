import { activityEditSchema } from "@forma/contracts";
import { z } from "zod";

/** What can be edited on a run. Empty notes count as none. */
export const runFormSchema = activityEditSchema.omit({ revision: true }).extend({
  notes: z
    .string()
    .trim()
    .max(4000)
    .transform((text) => text || null),
});
export type RunFormValues = z.input<typeof runFormSchema>;
