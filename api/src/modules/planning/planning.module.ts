import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { PlansController } from "./controllers/plans.controller";
import { PrinciplesController } from "./controllers/principles.controller";
import { SettingsController } from "./controllers/settings.controller";
import { PlansService } from "./services/plans.service";
import { PrinciplesService } from "./services/principles.service";
import { SettingsService } from "./services/settings.service";

@Module({
  imports: [DatabaseModule],
  providers: [PrinciplesService, PlansService, SettingsService],
  controllers: [PrinciplesController, PlansController, SettingsController],
})
export class PlanningModule {}
