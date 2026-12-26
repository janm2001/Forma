import { principleEditSchema, principleKeySchema } from "@forma/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Header,
  Headers,
  Inject,
  Param,
  Put,
} from "@nestjs/common";
import type { z } from "zod";
import { PrinciplesService } from "./principles.service";

function allow(action: string | undefined, expected: string) {
  // Prevent ordinary cross-site form posts from changing records.
  if (action !== expected) throw new ForbiddenException();
}
function read<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new BadRequestException({
      code: "invalidPrinciple",
      message: "Check the values and try again.",
    });
  return result.data;
}

@Controller("planning")
export class PrinciplesController {
  constructor(@Inject(PrinciplesService) private readonly principles: PrinciplesService) {}

  @Get("principles")
  @Header("Cache-Control", "no-store")
  list(@Headers("x-forma-action") action?: string) {
    allow(action, "refresh");
    return this.principles.list();
  }

  @Put("principles/:key")
  save(
    @Param("key") key: string,
    @Body() body: unknown,
    @Headers("x-forma-action") action?: string,
  ) {
    allow(action, "edit");
    return this.principles.save(read(principleKeySchema, key), read(principleEditSchema, body));
  }

  @Delete("principles/:key")
  remove(@Param("key") key: string, @Headers("x-forma-action") action?: string) {
    allow(action, "edit");
    return this.principles.remove(read(principleKeySchema, key));
  }
}
