import { activityEditSchema, intentRequestSchema, libraryRangeSchema } from "@forma/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Headers,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import type { z } from "zod";
import { ActivitiesService } from "./activities.service";

function allow(action: string | undefined, expected: string) {
  // Prevent ordinary cross-site form posts from changing records.
  if (action !== expected) throw new ForbiddenException();
}
function read<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const input = schema.safeParse(body);
  if (!input.success)
    throw new BadRequestException({
      code: "invalidActivity",
      message: "Check the run details and try again.",
    });
  return input.data;
}

@Controller("activities")
export class ActivitiesController {
  constructor(@Inject(ActivitiesService) private readonly activities: ActivitiesService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  library(@Query("range") range: unknown, @Headers("x-forma-action") action?: string) {
    allow(action, "refresh");
    return this.activities.library(read(libraryRangeSchema, range ?? "recent"));
  }

  @Post("intent")
  @HttpCode(200)
  setIntent(@Body() body: unknown, @Headers("x-forma-action") action?: string) {
    allow(action, "edit");
    return this.activities.setIntent(read(intentRequestSchema, body));
  }

  @Get(":id")
  @Header("Cache-Control", "no-store")
  detail(@Param("id", ParseUUIDPipe) id: string, @Headers("x-forma-action") action?: string) {
    allow(action, "refresh");
    return this.activities.detail(id);
  }

  @Put(":id")
  save(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Headers("x-forma-action") action?: string,
  ) {
    allow(action, "edit");
    return this.activities.save(id, read(activityEditSchema, body));
  }
}
