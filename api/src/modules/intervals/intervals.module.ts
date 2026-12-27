import { Module } from "@nestjs/common";
import { IntervalsController } from "./controllers/intervals.controller";
import { IntervalsService } from "./services/intervals.service";

@Module({
  controllers: [IntervalsController],
  providers: [IntervalsService],
  exports: [IntervalsService],
})
export class IntervalsModule {}
