import { type PrincipleEdit, principleEditSchema, principleKeySchema } from "@forma/contracts";
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  Param,
  Post,
  Put,
} from "@nestjs/common";
import { Action } from "../../../common/action.guard";
import { ZodPipe } from "../../../common/zod.pipe";
import { PlansService } from "../services/plans.service";
import { PrinciplesService } from "../services/principles.service";

@Controller("planning/principles")
export class PrinciplesController {
  constructor(
    @Inject(PrinciplesService) private readonly principles: PrinciplesService,
    @Inject(PlansService) private readonly plans: PlansService,
  ) {}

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

  @Post(":key/effect")
  @Action("preview")
  @HttpCode(200)
  effect(
    @Param("key", new ZodPipe(principleKeySchema)) key: string,
    @Body(new ZodPipe(principleEditSchema)) edit: PrincipleEdit,
  ) {
    return this.plans.principleEffect(key, edit);
  }

  @Delete(":key")
  @Action("edit")
  remove(@Param("key", new ZodPipe(principleKeySchema)) key: string) {
    return this.principles.remove(key);
  }
}
