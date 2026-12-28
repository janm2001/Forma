import type { Plan } from "@forma/contracts";
import { z } from "zod";
import { addDays } from "../utils/dates";

export const sickFormSchema = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine(({ from, to }) => from <= to, {
    path: ["to"],
    error: "The last sick day can’t be before the first.",
  });

/** Starts from an illness that isn't over, or else from today. */
export function sickFormValues({ settings: { sick } }: Plan, today: string) {
  const open = sick.find(({ from, to }) => from <= today && to >= addDays(today, -1));
  return { from: open?.from ?? today, to: open?.to ?? today };
}
