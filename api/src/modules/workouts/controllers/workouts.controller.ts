import {
  type IntervalsSnapshot,
  type PreviewRequest,
  previewRequestSchema,
  previewSchema,
  type Receipt,
  type ReviewRequest,
  type ReviewResult,
  reviewRequestSchema,
  type SendRequest,
  sendRequestSchema,
  type WorkoutPreview,
} from "@forma/contracts";
import { Body, Controller, Header, HttpCode, Inject, Post } from "@nestjs/common";
import { Action } from "../../../common/action.guard";
import { ZodPipe } from "../../../common/zod.pipe";
import { preview } from "../language/preview";
import { WorkoutReview } from "../services/review.service";

const approval = new ZodPipe(sendRequestSchema, {
  code: "invalidApproval",
  message: "Review and approve this workout first.",
});
const reviewRequest = new ZodPipe(reviewRequestSchema, {
  code: "invalidReview",
  message: "Check the workout and date.",
});
const previewRequest = new ZodPipe(previewRequestSchema, {
  code: "invalidPreview",
  message: "Check the workout text and pace settings.",
});

@Controller("workouts")
export class WorkoutsController {
  constructor(@Inject(WorkoutReview) private readonly review: WorkoutReview) {}

  @Post("today")
  @Action("refresh")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  today(): Promise<IntervalsSnapshot> {
    return this.review.today();
  }

  @Post("send")
  @Action("send")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  send(@Body(approval) request: SendRequest): Promise<Receipt> {
    return this.review.send(request);
  }

  @Post("review")
  @Action("review")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  check(@Body(reviewRequest) request: ReviewRequest): Promise<ReviewResult> {
    return this.review.check(request);
  }

  // Only reads text, so any page of Forma can ask without an action.
  @Post("preview")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  preview(@Body(previewRequest) request: PreviewRequest): WorkoutPreview {
    return previewSchema.parse(preview(request));
  }
}
