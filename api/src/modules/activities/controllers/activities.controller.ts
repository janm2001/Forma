import {
  type ActivityEdit,
  activityEditSchema,
  type IntentRequest,
  intentRequestSchema,
  type LibraryRange,
  libraryRangeSchema,
  type RatingEdit,
  type RunsQuery,
  ratingEditSchema,
  runsQuerySchema,
} from "@forma/contracts";
import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { z } from "zod";
import { Action } from "../../../common/action.guard";
import { ZodPipe } from "../../../common/zod.pipe";
import { ActivitiesService } from "../services/activities.service";

const valid = <T extends z.ZodType>(schema: T) =>
  new ZodPipe(schema, {
    code: "invalidActivity",
    message: "Check the run details and try again.",
  });

@Controller("activities")
export class ActivitiesController {
  constructor(@Inject(ActivitiesService) private readonly activities: ActivitiesService) {}

  @Get()
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  library(
    @Query("range", valid(libraryRangeSchema.default("recent"))) range: LibraryRange,
    @Query("variation", valid(z.string().max(2000).optional())) variation?: string,
  ) {
    return this.activities.library(range, variation);
  }

  @Get("runs")
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  runs(@Query(valid(runsQuerySchema)) query: RunsQuery) {
    return this.activities.runs(query);
  }

  @Get("races")
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  races() {
    return this.activities.races();
  }

  @Post("intent")
  @Action("edit")
  @HttpCode(200)
  setIntent(@Body(valid(intentRequestSchema)) request: IntentRequest) {
    return this.activities.setIntent(request);
  }

  @Get(":id")
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  detail(@Param("id", ParseUUIDPipe) id: string) {
    return this.activities.detail(id);
  }

  @Put(":id/rating")
  @Action("edit")
  rate(@Param("id", ParseUUIDPipe) id: string, @Body(valid(ratingEditSchema)) edit: RatingEdit) {
    return this.activities.rate(id, edit);
  }

  @Put(":id")
  @Action("edit")
  save(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(valid(activityEditSchema)) edit: ActivityEdit,
  ) {
    return this.activities.save(id, edit);
  }
}
