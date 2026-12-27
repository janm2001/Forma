import { z } from "zod";
import { timesSchema, timeText } from "@/features/settings";

export const newTimesSchema = z.object({ times: timesSchema });
export const timesFormSchema = newTimesSchema.extend({ goalTime: timeText(180) });
