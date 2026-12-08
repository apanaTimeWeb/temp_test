import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { SuperadminNotificationsOverviewDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-services/superadmin-notifications-overview-dispatch.service.js';

@Controller('superadmin/notifications/overview-dispatch')
export class SuperadminNotificationsOverviewDispatchQueryController {
  constructor(private readonly service: SuperadminNotificationsOverviewDispatchService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.notifications.dispatch.view',
          'superadmin.notifications.dispatch.create',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller('superadmin/notifications/overview-dispatch')
export class SuperadminNotificationsOverviewDispatchCommandController {
  constructor(private readonly service: SuperadminNotificationsOverviewDispatchService) {}

  @Post()
  dispatch(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.dispatch(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          'superadmin.notifications.dispatch.view',
          'superadmin.notifications.dispatch.create',
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
