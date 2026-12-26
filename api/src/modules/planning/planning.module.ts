import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { PrinciplesController } from "./principles.controller";
import { PrinciplesService } from "./principles.service";

@Module({
  imports: [DatabaseModule],
  providers: [PrinciplesService],
  controllers: [PrinciplesController],
})
export class PlanningModule {}
