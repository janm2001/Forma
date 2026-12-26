import {
  type IntervalsSnapshot,
  type Receipt,
  sendRequestSchema,
  reviewRequestSchema,
  type ReviewResult,
  previewRequestSchema,
  previewSchema,
  type WorkoutPreview,
} from "@forma/contracts";
import {
  BadRequestException,
  Inject,
  ForbiddenException,
  Headers,
  Body,
  Controller,
  Header,
  HttpCode,
  Post,
} from "@nestjs/common";
import { WorkoutReview } from "./review";
import { preview } from "./preview";

@Controller("workouts")
export class WorkoutsController {
  constructor(@Inject(WorkoutReview) private readonly review: WorkoutReview) {}

  @Post("today")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  today(@Headers("x-forma-action") action: string | undefined): Promise<IntervalsSnapshot> {
    if (action !== "refresh") throw new ForbiddenException();
    return this.review.today();
  }

  @Post("send")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  send(
    @Body() body: unknown,
    @Headers("x-forma-action") action: string | undefined,
  ): Promise<Receipt> {
    if (action !== "send") throw new ForbiddenException();
    const input = sendRequestSchema.safeParse(body);
    if (!input.success)
      throw new BadRequestException({
        code: "invalidApproval",
        message: "Review and approve this workout first.",
      });
    return this.review.send(input.data);
  }

  @Post("review")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  check(
    @Body() body: unknown,
    @Headers("x-forma-action") action: string | undefined,
  ): Promise<ReviewResult> {
    if (action !== "review") throw new ForbiddenException();
    const input = reviewRequestSchema.safeParse(body);
    if (!input.success)
      throw new BadRequestException({
        code: "invalidReview",
        message: "Check the workout and date.",
      });
    return this.review.check(input.data);
  }

  @Post("preview")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  preview(@Body() body: unknown): WorkoutPreview {
    const input = previewRequestSchema.safeParse(body);
    if (!input.success) {
      throw new BadRequestException({
        code: "invalidPreview",
        message: "Check the workout text and pace settings.",
      });
    }
    return previewSchema.parse(preview(input.data));
  }
}
