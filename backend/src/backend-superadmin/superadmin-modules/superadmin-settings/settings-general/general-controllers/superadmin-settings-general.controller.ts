import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { SuperadminSettingsGeneralService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-services/superadmin-settings-general.service.js';

@Controller('superadmin/settings/general')
export class SuperadminSettingsGeneralController {
  constructor(private readonly service: SuperadminSettingsGeneralService) {}

  @Get()
  getGeneral(@Headers() headers: Record<string, string | undefined>) {
    return this.service.getGeneral(this.extractActor(headers));
  }

  @Put()
  updateGeneral(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.updateGeneral(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.settings.general.view', 'superadmin.settings.general.update'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
