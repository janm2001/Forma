import { type PrincipleRule, principleEditSchema } from "@forma/contracts";
import type { Control, UseFormReturn } from "react-hook-form";
import { z } from "zod";

type Rule = PrincipleRule | null;

/** What can be edited on a principle. An empty link counts as none. */
export const principleFormSchema = principleEditSchema
  .omit({ active: true, revision: true })
  .extend({
    link: z
      .string()
      .trim()
      .max(500)
      .refine((url) => !url || /^https?:\/\/\S+$/.test(url))
      .transform((url) => url || null),
    // The form always starts from a complete rule.
    rule: principleEditSchema.shape.rule as z.ZodType<Rule, Rule>,
  });
export type PrincipleFormValues = z.input<typeof principleFormSchema>;
type PrincipleFormResult = z.output<typeof principleFormSchema>;
export type PrincipleFormState = UseFormReturn<PrincipleFormValues, unknown, PrincipleFormResult>;
export type PrincipleControl = Control<PrincipleFormValues, unknown, PrincipleFormResult>;
