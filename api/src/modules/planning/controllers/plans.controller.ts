import {
  type AnswerFitness,
  type ApprovePlan,
  answerFitnessSchema,
  approvePlanSchema,
  type EditDay,
  type EditTimes,
  editDaySchema,
  editTimesSchema,
  type MarkSick,
  type MissDay,
  markSickSchema,
  missDaySchema,
  type PlanSettings,
  type PutOffGap,
  planSettingsSchema,
  putOffGapSchema,
  type SwapDays,
  swapDaysSchema,
} from "@forma/contracts";
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from "@nestjs/common";
import { Action } from "../../../common/action.guard";
import { ZodPipe } from "../../../common/zod.pipe";
import { PlansService } from "../services/plans.service";

@Controller("planning/plans")
export class PlansController {
  constructor(@Inject(PlansService) private readonly plans: PlansService) {}

  @Get()
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  current() {
    return this.plans.current();
  }

  @Post("draft")
  @Action("edit")
  @HttpCode(200)
  build(@Body(new ZodPipe(planSettingsSchema)) settings: PlanSettings) {
    return this.plans.build(settings);
  }

  /** Uses suggested race times, or puts the question off. */
  @Post("fitness")
  @Action("edit")
  @HttpCode(200)
  answerFitness(@Body(new ZodPipe(answerFitnessSchema)) answer: AnswerFitness) {
    return this.plans.answerFitness(answer);
  }

  /** Puts a question about missing work off. */
  @Post("gap")
  @Action("edit")
  @HttpCode(200)
  putOffGap(@Body(new ZodPipe(putOffGapSchema)) answer: PutOffGap) {
    return this.plans.putOffGap(answer);
  }

  /** Puts the question about missed workouts off. */
  @Post("missed")
  @Action("edit")
  @HttpCode(200)
  putOffMissed() {
    return this.plans.putOffMissed();
  }

  /** Repeats missed workouts in a draft. */
  @Post(":id/missed")
  @Action("edit")
  @HttpCode(200)
  repeatMissed(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodPipe(approvePlanSchema)) { revision }: ApprovePlan,
  ) {
    return this.plans.repeatMissed(id, revision);
  }

  @Post(":id/miss")
  @Action("edit")
  @HttpCode(200)
  miss(@Param("id", ParseUUIDPipe) id: string, @Body(new ZodPipe(missDaySchema)) day: MissDay) {
    return this.plans.miss(id, day);
  }

  @Post(":id/sick")
  @Action("edit")
  @HttpCode(200)
  sick(@Param("id", ParseUUIDPipe) id: string, @Body(new ZodPipe(markSickSchema)) days: MarkSick) {
    return this.plans.sick(id, days);
  }

  /** Opens a draft with the missing work. */
  @Post(":id/gap")
  @Action("edit")
  @HttpCode(200)
  closeGap(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodPipe(approvePlanSchema)) { revision }: ApprovePlan,
  ) {
    return this.plans.closeGap(id, revision);
  }

  /** Opens a draft with an easier coming week. */
  @Post(":id/ease")
  @Action("edit")
  @HttpCode(200)
  ease(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodPipe(approvePlanSchema)) { revision }: ApprovePlan,
  ) {
    return this.plans.ease(id, revision);
  }

  @Put(":id/days")
  @Action("edit")
  editDay(@Param("id", ParseUUIDPipe) id: string, @Body(new ZodPipe(editDaySchema)) edit: EditDay) {
    return this.plans.editDay(id, edit);
  }

  @Post(":id/swap")
  @Action("edit")
  @HttpCode(200)
  swap(@Param("id", ParseUUIDPipe) id: string, @Body(new ZodPipe(swapDaysSchema)) days: SwapDays) {
    return this.plans.swap(id, days);
  }

  @Put(":id/times")
  @Action("edit")
  editTimes(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodPipe(editTimesSchema)) times: EditTimes,
  ) {
    return this.plans.editTimes(id, times);
  }

  @Post(":id/approve")
  @Action("approve")
  @HttpCode(200)
  approve(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodPipe(approvePlanSchema)) { revision }: ApprovePlan,
  ) {
    return this.plans.approve(id, revision);
  }

  /** Copies the approved plan into a draft, where it can change. */
  @Post(":id/adjust")
  @Action("edit")
  @HttpCode(200)
  adjust(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodPipe(approvePlanSchema)) { revision }: ApprovePlan,
  ) {
    return this.plans.adjust(id, revision);
  }

  @Delete(":id")
  @Action("edit")
  discard(@Param("id", ParseUUIDPipe) id: string) {
    return this.plans.discard(id);
  }
}
