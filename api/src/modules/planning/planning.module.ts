import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { PlansController } from "./plans.controller";
import { PlansService } from "./plans.service";
import { PrinciplesController } from "./principles.controller";
import { PrinciplesService } from "./principles.service";

@Module({
  imports: [DatabaseModule],
  providers: [PrinciplesService, PlansService],
  controllers: [PrinciplesController, PlansController],
})
export class PlanningModule {}
