import {
  Controller,
  ForbiddenException,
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
  import(@Headers("x-forma-action") action: string | undefined) {
    if (action !== "import") throw new ForbiddenException();
    return this.importer.import();
  }
}
