import {
  answerFitnessSchema,
  approvePlanSchema,
  editDaySchema,
  editTimesSchema,
  planSettingsSchema,
  swapDaysSchema,
} from "@forma/contracts";
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Headers,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from "@nestjs/common";
import { PlansService } from "./plans.service";
import { allow, read } from "./requests";

@Controller("planning/plans")
export class PlansController {
  constructor(@Inject(PlansService) private readonly plans: PlansService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  current(@Headers("x-forma-action") action?: string) {
    allow(action, "refresh");
    return this.plans.current();
  }

  @Post("draft")
  @HttpCode(200)
  build(@Body() body: unknown, @Headers("x-forma-action") action?: string) {
    allow(action, "edit");
    return this.plans.build(read(planSettingsSchema, body));
  }

  /** Uses suggested race times, or puts the question off. */
  @Post("fitness")
  @HttpCode(200)
  answerFitness(@Body() body: unknown, @Headers("x-forma-action") action?: string) {
    allow(action, "edit");
    return this.plans.answerFitness(read(answerFitnessSchema, body));
  }

  /** Opens a draft with an easier coming week. */
  @Post(":id/ease")
  @HttpCode(200)
  ease(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Headers("x-forma-action") action?: string,
  ) {
    allow(action, "edit");
    return this.plans.ease(id, read(approvePlanSchema, body).revision);
  }

  @Put(":id/days")
  editDay(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Headers("x-forma-action") action?: string,
  ) {
    allow(action, "edit");
    return this.plans.editDay(id, read(editDaySchema, body));
  }

  @Post(":id/swap")
  @HttpCode(200)
  swap(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Headers("x-forma-action") action?: string,
  ) {
    allow(action, "edit");
    return this.plans.swap(id, read(swapDaysSchema, body));
  }

  @Put(":id/times")
  editTimes(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Headers("x-forma-action") action?: string,
  ) {
    allow(action, "edit");
    return this.plans.editTimes(id, read(editTimesSchema, body));
  }

  @Post(":id/approve")
  @HttpCode(200)
  approve(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Headers("x-forma-action") action?: string,
  ) {
    allow(action, "approve");
    return this.plans.approve(id, read(approvePlanSchema, body).revision);
  }

  /** Copies the approved plan into a draft, where it can change. */
  @Post(":id/adjust")
  @HttpCode(200)
  adjust(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Headers("x-forma-action") action?: string,
  ) {
    allow(action, "edit");
    return this.plans.adjust(id, read(approvePlanSchema, body).revision);
  }

  @Delete(":id")
  discard(@Param("id", ParseUUIDPipe) id: string, @Headers("x-forma-action") action?: string) {
    allow(action, "edit");
    return this.plans.discard(id);
  }
}
