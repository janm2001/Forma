import { type CatalogQuery, catalogQuerySchema } from "@forma/contracts";
import { Controller, Get, Header, Inject, Query } from "@nestjs/common";
import { Action } from "../../../common/action.guard";
import { ZodPipe } from "../../../common/zod.pipe";
import { CatalogService } from "../services/catalog.service";

@Controller("planning/catalog")
export class CatalogController {
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  @Get()
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  read(@Query(new ZodPipe(catalogQuerySchema)) query: CatalogQuery) {
    return this.catalog.read(query);
  }
}
