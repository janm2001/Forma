import { importRequestSchema } from "@forma/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Headers,
  HttpCode,
  Inject,
  Post,
} from "@nestjs/common";
import { GarminService } from "./garmin.service";
import { GarminImport } from "./import.service";

@Controller("garmin")
export class GarminController {
  constructor(
    @Inject(GarminService) private readonly garmin: GarminService,
    @Inject(GarminImport) private readonly importer: GarminImport,
  ) {}

  @Post("check")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  check(@Headers("x-forma-action") action: string | undefined) {
    if (action !== "check") throw new ForbiddenException();
    return this.garmin.check();
  }

  @Post("import")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  import(@Body() body: unknown, @Headers("x-forma-action") action: string | undefined) {
    if (action !== "import") throw new ForbiddenException();
    const input = importRequestSchema.safeParse(body);
    if (!input.success)
      throw new BadRequestException({
        code: "invalidImport",
        message: "Choose which runs to import.",
      });
    return this.importer.start(input.data.range);
  }

  @Get("import")
  @Header("Cache-Control", "no-store")
  status(@Headers("x-forma-action") action: string | undefined) {
    if (action !== "refresh") throw new ForbiddenException();
    return this.importer.status;
  }

  @Post("import/stop")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  stop(@Headers("x-forma-action") action: string | undefined) {
    if (action !== "stop") throw new ForbiddenException();
    return this.importer.stop();
  }
}
