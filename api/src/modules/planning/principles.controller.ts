import { principleEditSchema, principleKeySchema } from "@forma/contracts";
import { Body, Controller, Delete, Get, Header, Headers, Inject, Param, Put } from "@nestjs/common";
import { PrinciplesService } from "./principles.service";
import { allow, read } from "./requests";

@Controller("planning")
export class PrinciplesController {
  constructor(@Inject(PrinciplesService) private readonly principles: PrinciplesService) {}

  @Get("principles")
  @Header("Cache-Control", "no-store")
  list(@Headers("x-forma-action") action?: string) {
    allow(action, "refresh");
    return this.principles.list();
  }

  @Put("principles/:key")
  save(
    @Param("key") key: string,
    @Body() body: unknown,
    @Headers("x-forma-action") action?: string,
  ) {
    allow(action, "edit");
    return this.principles.save(read(principleKeySchema, key), read(principleEditSchema, body));
  }

  @Delete("principles/:key")
  remove(@Param("key") key: string, @Headers("x-forma-action") action?: string) {
    allow(action, "edit");
    return this.principles.remove(read(principleKeySchema, key));
  }
}
