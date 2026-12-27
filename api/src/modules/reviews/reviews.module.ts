import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { BlocksController } from "./controllers/blocks.controller";
import { BlocksService } from "./services/blocks.service";

@Module({
  imports: [DatabaseModule],
  providers: [BlocksService],
  controllers: [BlocksController],
})
export class ReviewsModule {}
