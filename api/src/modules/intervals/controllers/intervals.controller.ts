import type { Connection, IntervalsSnapshot } from "@forma/contracts";
import { Controller, Get, Header, HttpCode, Inject, Post } from "@nestjs/common";
import { Action } from "../../../common/action.guard";
import { IntervalsService } from "../services/intervals.service";

@Controller("intervals")
export class IntervalsController {
  constructor(@Inject(IntervalsService) private readonly intervals: IntervalsService) {}

  @Get("overview")
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  overview() {
    return this.intervals.overview();
  }

  @Get("fitness")
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  fitness() {
    return this.intervals.fitness();
  }

  @Post("check")
  @Action("check")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  check(): Promise<Connection> {
    return this.intervals.check();
  }

  @Post("refresh")
  @Action("refresh")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  refresh(): Promise<IntervalsSnapshot> {
    return this.intervals.refresh();
  }
}
