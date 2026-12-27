import { z } from "zod";

export const healthSchema = z.object({
  status: z.literal("ok"),
  intervalsConfigured: z.boolean(),
  garminConfigured: z.boolean(),
});
export type Health = z.infer<typeof healthSchema>;
