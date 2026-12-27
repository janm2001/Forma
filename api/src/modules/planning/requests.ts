import { BadRequestException, ForbiddenException } from "@nestjs/common";
import type { z } from "zod";

export function allow(action: string | undefined, expected: string) {
  // Prevent ordinary cross-site form posts from changing records.
  if (action !== expected) throw new ForbiddenException();
}

export function read<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  // Only our own rules have a message the athlete can act on.
  const rule = result.error.issues.find(({ code }) => code === "custom");
  throw new BadRequestException({
    code: "invalidRequest",
    message: rule?.message ?? "Check the values and try again.",
  });
}
