import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { IntervalsModule } from "../intervals/intervals.module";
import { GarminController } from "./controllers/garmin.controller";
import { GarminService } from "./services/garmin.service";
import { GarminImport } from "./services/import.service";

@Module({
  imports: [DatabaseModule, IntervalsModule],
  providers: [GarminService, GarminImport],
  controllers: [GarminController],
})
export class GarminModule {}
