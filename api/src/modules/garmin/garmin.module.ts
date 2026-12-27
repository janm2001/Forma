import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { IntervalsModule } from "../intervals/intervals.module";
import { GarminController } from "./garmin.controller";
import { GarminService } from "./garmin.service";
import { GarminImport } from "./import.service";

@Module({
  imports: [DatabaseModule, IntervalsModule],
  providers: [GarminService, GarminImport],
  controllers: [GarminController],
})
export class GarminModule {}
