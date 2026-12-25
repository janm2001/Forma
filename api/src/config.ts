import { config } from "dotenv";
import { z } from "zod";

config({ quiet: true });

export const env = z
  .object({
    INTERVALS_API_KEY: z.string().trim().optional(),
  })
  .parse(process.env);
