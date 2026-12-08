import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { SuperadminSettingsLibraryConfigurationService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-services/superadmin-settings-library-configuration.service.js';

@Controller('superadmin/settings/library-configuration')
export class SuperadminSettingsLibraryConfigurationController {
  constructor(private readonly service: SuperadminSettingsLibraryConfigurationService) {}

  @Get()
  getDefaults(@Headers() headers: Record<string, string | undefined>) {
    return this.service.getDefaults(this.extractActor(headers));
  }

  @Put()
  updateDefaults(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.updateDefaults(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.settings.library_config.view',
          'superadmin.settings.library_config.update',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
