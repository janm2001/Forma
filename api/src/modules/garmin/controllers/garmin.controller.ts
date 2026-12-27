import { type ImportRequest, importRequestSchema } from "@forma/contracts";
import { Body, Controller, Get, Header, HttpCode, Inject, Post } from "@nestjs/common";
import { Action } from "../../../common/action.guard";
import { ZodPipe } from "../../../common/zod.pipe";
import { GarminService } from "../services/garmin.service";
import { GarminImport } from "../services/import.service";

const importRequest = new ZodPipe(importRequestSchema, {
  code: "invalidImport",
  message: "Choose which runs to import.",
});

@Controller("garmin")
export class GarminController {
  constructor(
    @Inject(GarminService) private readonly garmin: GarminService,
    @Inject(GarminImport) private readonly importer: GarminImport,
  ) {}

  @Post("check")
  @Action("check")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  check() {
    return this.garmin.check();
  }

  @Post("import")
  @Action("import")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  import(@Body(importRequest) request: ImportRequest) {
    return this.importer.start(request);
  }

  @Get("import")
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  status() {
    return this.importer.status;
  }

  @Post("import/stop")
  @Action("stop")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  stop() {
    return this.importer.stop();
  }
}
