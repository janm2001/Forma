import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { IntervalsModule } from "../intervals/intervals.module";
import { WorkoutsController } from "./controllers/workouts.controller";
import { WorkoutReview } from "./services/review.service";
import { SessionStore } from "./services/session-store.service";

@Module({
  imports: [DatabaseModule, IntervalsModule],
  providers: [SessionStore, WorkoutReview],
  controllers: [WorkoutsController],
})
export class WorkoutsModule {}
