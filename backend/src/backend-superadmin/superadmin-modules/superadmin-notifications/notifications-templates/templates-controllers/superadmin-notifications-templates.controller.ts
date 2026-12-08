import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { SuperadminNotificationsTemplatesService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-templates/templates-services/superadmin-notifications-templates.service.js';

@Controller('superadmin/notifications/templates')
export class SuperadminNotificationsTemplatesQueryController {
  constructor(private readonly service: SuperadminNotificationsTemplatesService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.notifications.templates.view',
          'superadmin.notifications.templates.update',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/notifications/templates')
export class SuperadminNotificationsTemplatesCommandController {
  constructor(private readonly service: SuperadminNotificationsTemplatesService) {}

  @Put()
  upsert(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.upsert(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.notifications.templates.view',
          'superadmin.notifications.templates.update',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
