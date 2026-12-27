import { editDaySchema, swapDaysSchema } from "@forma/contracts";
import { z } from "zod";

export const dayFormSchema = editDaySchema.pick({ text: true, kind: true }).extend({
  // A changed easy day becomes one run, unless the athlete wants two.
  keepEvening: z.boolean(),
});
export const swapFormSchema = swapDaysSchema.pick({ to: true });
