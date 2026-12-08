// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, Headers, Put, Query, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminNotificationsTemplatesService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-templates/templates-services/superadmin-notifications-templates.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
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
