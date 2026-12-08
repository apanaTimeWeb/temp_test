import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { SuperadminSettingsBrandingService } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-services/superadmin-settings-branding.service.js';

@Controller('superadmin/settings/branding')
export class SuperadminSettingsBrandingQueryController {
  constructor(private readonly service: SuperadminSettingsBrandingService) {}

  @Get()
  getBranding(@Headers() headers: Record<string, string | undefined>) {
    return this.service.getBranding(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.settings.branding.view', 'superadmin.settings.branding.update'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/settings/branding')
export class SuperadminSettingsBrandingCommandController {
  constructor(private readonly service: SuperadminSettingsBrandingService) {}

  @Put()
  updateBranding(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.updateBranding(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.settings.branding.view', 'superadmin.settings.branding.update'];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
