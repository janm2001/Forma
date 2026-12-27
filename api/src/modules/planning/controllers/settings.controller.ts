import { type SettingsEdit, settingsEditSchema } from "@forma/contracts";
import { Body, Controller, Get, Header, Inject, Put } from "@nestjs/common";
import { Action } from "../../../common/action.guard";
import { ZodPipe } from "../../../common/zod.pipe";
import { SettingsService } from "../services/settings.service";

@Controller("planning/settings")
export class SettingsController {
  constructor(@Inject(SettingsService) private readonly settings: SettingsService) {}

  @Get()
  @Action("refresh")
  @Header("Cache-Control", "no-store")
  current() {
    return this.settings.read();
  }

  @Put()
  @Action("edit")
  save(@Body(new ZodPipe(settingsEditSchema)) edit: SettingsEdit) {
    return this.settings.save(edit);
  }
}
