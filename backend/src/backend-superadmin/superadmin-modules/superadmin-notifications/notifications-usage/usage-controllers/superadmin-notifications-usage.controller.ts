import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminNotificationsUsageService } from '../usage-services/superadmin-notifications-usage.service.ts';

@Controller('superadmin/notifications/usage')
export class SuperadminNotificationsUsageController {
  constructor(private readonly service: SuperadminNotificationsUsageService) {}

  @Get()
  getUsage(@Headers() headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.notifications.usage.view'];
    return this.service.getUsage({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
