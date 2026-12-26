import { Database } from "./database";
import { SessionStore } from "./session-store";
import { WorkoutReview } from "./review";
import { Module } from "@nestjs/common";
import { IntervalsModule } from "../intervals/intervals.module";
import { WorkoutsController } from "./workouts.controller";

@Module({
  imports: [IntervalsModule],
  providers: [Database, SessionStore, WorkoutReview],
  controllers: [WorkoutsController],
})
export class WorkoutsModule {}
