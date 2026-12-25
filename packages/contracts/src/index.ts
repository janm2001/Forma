import { z } from "zod";

export const healthSchema = z.object({
  status: z.literal("ok"),
  intervalsConfigured: z.boolean(),
});

export const connectionSchema = z.object({
  status: z.enum(["missing", "connected", "rejected", "limited", "unavailable"]),
});

export type Health = z.infer<typeof healthSchema>;
export type Connection = z.infer<typeof connectionSchema>;
