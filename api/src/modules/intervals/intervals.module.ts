import { Module } from "@nestjs/common";
import { IntervalsController } from "./intervals.controller";
import { IntervalsService } from "./intervals.service";

@Module({
  controllers: [IntervalsController],
  providers: [IntervalsService],
  exports: [IntervalsService],
})
export class IntervalsModule {}
