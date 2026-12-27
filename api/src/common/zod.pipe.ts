import { BadRequestException, type PipeTransform } from "@nestjs/common";
import type { z } from "zod";

interface Failure {
  code: string;
  message: string;
}

/** Validates input before the controller sees it. Without a failure, our own rules explain it. */
export class ZodPipe<T extends z.ZodType> implements PipeTransform<unknown, z.infer<T>> {
  constructor(
    private readonly schema: T,
    private readonly failure?: Failure,
  ) {}

  transform(input: unknown): z.infer<T> {
    const result = this.schema.safeParse(input);
    if (result.success) return result.data;
    // Only our own rules have a message the athlete can act on.
    const rule = result.error.issues.find(({ code }) => code === "custom");
    throw new BadRequestException(
      this.failure ?? {
        code: "invalidRequest",
        message: rule?.message ?? "Check the values and try again.",
      },
    );
  }
}
