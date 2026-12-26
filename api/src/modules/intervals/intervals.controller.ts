import type { Connection, IntervalsSnapshot } from "@forma/contracts";
import {
  Controller,
  Inject,
  ForbiddenException,
  Header,
  Get,
  Headers,
  HttpCode,
  Post,
} from "@nestjs/common";
import { IntervalsService } from "./intervals.service";

@Controller("intervals")
export class IntervalsController {
  constructor(@Inject(IntervalsService) private readonly intervals: IntervalsService) {}

  @Get("overview")
  @Header("Cache-Control", "no-store")
  overview(@Headers("x-forma-action") action: string | undefined) {
    if (action !== "refresh") throw new ForbiddenException();
    return this.intervals.overview();
  }

  @Get("fitness")
  @Header("Cache-Control", "no-store")
  fitness(@Headers("x-forma-action") action: string | undefined) {
    if (action !== "refresh") throw new ForbiddenException();
    return this.intervals.fitness();
  }

  @Post("check")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  check(@Headers("x-forma-action") action: string | undefined): Promise<Connection> {
    // Prevent ordinary cross-site form posts from triggering provider requests.
    if (action !== "check") throw new ForbiddenException();
    return this.intervals.check();
  }

  @Post("refresh")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  refresh(@Headers("x-forma-action") action: string | undefined): Promise<IntervalsSnapshot> {
    if (action !== "refresh") throw new ForbiddenException();
    return this.intervals.refresh();
  }
}
