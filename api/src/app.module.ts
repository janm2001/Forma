import { Module } from "@nestjs/common";
import { ActivitiesModule } from "./modules/activities/activities.module";
import { GarminModule } from "./modules/garmin/garmin.module";
import { HealthController } from "./modules/health/health.controller";
import { IntervalsModule } from "./modules/intervals/intervals.module";
import { PlanningModule } from "./modules/planning/planning.module";
import { ReviewsModule } from "./modules/reviews/reviews.module";
import { WorkoutsModule } from "./modules/workouts/workouts.module";

@Module({
  imports: [
    ActivitiesModule,
    GarminModule,
    IntervalsModule,
    PlanningModule,
    ReviewsModule,
    WorkoutsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
