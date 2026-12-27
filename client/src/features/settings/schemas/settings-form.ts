import type { Settings } from "@forma/contracts";
import { z } from "zod";
import { timesSchema, timesValues } from "./times";
import { weeksSchema, weeksValues } from "./weeks";

export const settingsFormSchema = z.object({ weeks: weeksSchema, times: timesSchema });

export const settingsFormValues = ({ values }: Settings): z.input<typeof settingsFormSchema> => ({
  weeks: weeksValues(values),
  times: timesValues(values?.timesS),
});
