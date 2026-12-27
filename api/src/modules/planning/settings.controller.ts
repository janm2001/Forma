import { settingsEditSchema } from "@forma/contracts";
import { Body, Controller, Get, Header, Headers, Inject, Put } from "@nestjs/common";
import { allow, read } from "./requests";
import { SettingsService } from "./settings.service";

@Controller("planning/settings")
export class SettingsController {
  constructor(@Inject(SettingsService) private readonly settings: SettingsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  current(@Headers("x-forma-action") action?: string) {
    allow(action, "refresh");
    return this.settings.read();
  }

  @Put()
  save(@Body() body: unknown, @Headers("x-forma-action") action?: string) {
    allow(action, "edit");
    return this.settings.save(read(settingsEditSchema, body));
  }
}
