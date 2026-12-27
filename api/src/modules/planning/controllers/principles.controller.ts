import { type PrincipleEdit, principleEditSchema, principleKeySchema } from "@forma/contracts";
import { Body, Controller, Delete, Get, Header, Inject, Param, Put } from "@nestjs/common";
import { Action } from "../../../common/action.guard";
import { ZodPipe } from "../../../common/zod.pipe";
import { PrinciplesService } from "../services/principles.service";

@Controller("planning/principles")
export class PrinciplesController {
  constructor(@Inject(PrinciplesService) private readonly principles: PrinciplesService) {}

  @Get()
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  list() {
    return this.principles.list();
  }

  @Put(":key")
  @Action("edit")
  save(
    @Param("key", new ZodPipe(principleKeySchema)) key: string,
    @Body(new ZodPipe(principleEditSchema)) edit: PrincipleEdit,
  ) {
    return this.principles.save(key, edit);
  }

  @Delete(":key")
  @Action("edit")
  remove(@Param("key", new ZodPipe(principleKeySchema)) key: string) {
    return this.principles.remove(key);
  }
}
