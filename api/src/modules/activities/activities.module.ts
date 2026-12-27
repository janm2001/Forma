import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { ActivitiesController } from "./controllers/activities.controller";
import { ActivitiesService } from "./services/activities.service";

@Module({
  imports: [DatabaseModule],
  providers: [ActivitiesService],
  controllers: [ActivitiesController],
})
export class ActivitiesModule {}
