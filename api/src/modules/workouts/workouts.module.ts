import { DatabaseModule } from "../database/database.module";
import { SessionStore } from "./session-store";
import { WorkoutReview } from "./review";
import { Module } from "@nestjs/common";
import { IntervalsModule } from "../intervals/intervals.module";
import { WorkoutsController } from "./workouts.controller";

@Module({
  imports: [DatabaseModule, IntervalsModule],
  providers: [SessionStore, WorkoutReview],
  controllers: [WorkoutsController],
})
export class WorkoutsModule {}
