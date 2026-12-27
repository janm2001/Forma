import { type BlockEdit, blockEditSchema } from "@forma/contracts";
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Inject,
  Param,
  ParseUUIDPipe,
  Put,
} from "@nestjs/common";
import { Action } from "../../../common/action.guard";
import { ZodPipe } from "../../../common/zod.pipe";
import { BlocksService } from "../services/blocks.service";

@Controller("reviews/blocks")
export class BlocksController {
  constructor(@Inject(BlocksService) private readonly blocks: BlocksService) {}

  @Get()
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  read() {
    return this.blocks.read();
  }

  @Put(":id")
  @Action("edit")
  save(
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodPipe(blockEditSchema)) edit: BlockEdit,
  ) {
    return this.blocks.save(id, edit);
  }

  @Delete(":id")
  @Action("edit")
  remove(@Param("id", ParseUUIDPipe) id: string) {
    return this.blocks.remove(id);
  }
}
