import type { Health } from "@forma/contracts";
import { Controller, Get, Header } from "@nestjs/common";
import { env } from "../../config/env";

@Controller("health")
export class HealthController {
  @Get()
  @Header("Cache-Control", "no-store")
  read(): Health {
    return {
      status: "ok",
      intervalsConfigured: Boolean(env.INTERVALS_API_KEY),
      garminConfigured: Boolean(env.GARMIN_API_KEY),
    };
  }
}
