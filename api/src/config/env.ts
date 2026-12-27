import { config } from "dotenv";
import { z } from "zod";

config({ quiet: true });

export const env = z
  .object({
    DATABASE_URL: z.union([z.literal(""), z.url({ protocol: /^postgres(ql)?$/ })]).optional(),
    GARMIN_API_KEY: z.string().trim().optional(),
    INTERVALS_API_KEY: z.string().trim().optional(),
  })
  .parse(process.env);
