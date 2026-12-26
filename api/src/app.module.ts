import { WorkoutsModule } from "./modules/workouts/workouts.module";
import { Module } from "@nestjs/common";
import { HealthController } from "./modules/health/health.controller";
import { IntervalsModule } from "./modules/intervals/intervals.module";

@Module({
  imports: [IntervalsModule, WorkoutsModule],
  controllers: [HealthController],
})
export class AppModule {}
