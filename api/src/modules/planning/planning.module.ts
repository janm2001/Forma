import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { CatalogController } from "./controllers/catalog.controller";
import { PlansController } from "./controllers/plans.controller";
import { PrinciplesController } from "./controllers/principles.controller";
import { SettingsController } from "./controllers/settings.controller";
import { CatalogService } from "./services/catalog.service";
import { PlansService } from "./services/plans.service";
import { PrinciplesService } from "./services/principles.service";
import { SettingsService } from "./services/settings.service";

@Module({
  imports: [DatabaseModule],
  providers: [PrinciplesService, PlansService, SettingsService, CatalogService],
  controllers: [PrinciplesController, PlansController, SettingsController, CatalogController],
})
export class PlanningModule {}
