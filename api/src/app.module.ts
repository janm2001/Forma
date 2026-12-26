import { ActivitiesModule } from "./modules/activities/activities.module";
import { GarminModule } from "./modules/garmin/garmin.module";
import { WorkoutsModule } from "./modules/workouts/workouts.module";
import { Module } from "@nestjs/common";
import { HealthController } from "./modules/health/health.controller";
import { IntervalsModule } from "./modules/intervals/intervals.module";

@Module({
  imports: [ActivitiesModule, GarminModule, IntervalsModule, WorkoutsModule],
  controllers: [HealthController],
})
export class AppModule {}
