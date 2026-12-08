import { Controller, Get, Headers, Query } from '@nestjs/common';
import { SuperadminNotificationsDeliveryLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-delivery-logs/delivery-logs-services/superadmin-notifications-delivery-logs.service.js';

@Controller('superadmin/notifications/delivery-logs')
export class SuperadminNotificationsDeliveryLogsController {
  constructor(private readonly service: SuperadminNotificationsDeliveryLogsService) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query('channel') channel?: string,
  ) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.notifications.delivery_logs.view'];
    return this.service.list(
      {
        actorId: headers['x-actor-id'] ?? 'superadmin-system',
        roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
        permissions,
      },
      channel,
    );
  }
}
