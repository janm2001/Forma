import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { PlansController } from "./plans.controller";
import { PlansService } from "./plans.service";
import { PrinciplesController } from "./principles.controller";
import { PrinciplesService } from "./principles.service";
import { SettingsController } from "./settings.controller";
import { SettingsService } from "./settings.service";

@Module({
  imports: [DatabaseModule],
  providers: [PrinciplesService, PlansService, SettingsService],
  controllers: [PrinciplesController, PlansController, SettingsController],
})
export class PlanningModule {}
