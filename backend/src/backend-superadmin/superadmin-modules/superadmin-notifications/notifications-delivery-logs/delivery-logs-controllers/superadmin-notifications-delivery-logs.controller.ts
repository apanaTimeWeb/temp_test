// RESPONSIBILITY: HTTP boundary of notifications-delivery-logs: serves GET /superadmin/notifications/delivery-logs; verifies the actor via guards and delegates to SuperadminNotificationsDeliveryLogsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminNotificationsDeliveryLogsController -> SuperadminNotificationsDeliveryLogsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminNotificationsDeliveryLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-delivery-logs/delivery-logs-services/superadmin-notifications-delivery-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - notifications-delivery-logs')
@Controller(['superadmin/notifications/delivery-logs', 'api/v1/superadmin/notifications/delivery-logs'])
export class SuperadminNotificationsDeliveryLogsController {
  constructor(private readonly service: SuperadminNotificationsDeliveryLogsService) {}

  @ApiOperation({ summary: 'GET notifications-delivery-logs (root)' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('channel') channel?: string,
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.list(
      resolveVerifiedSuperadminActor(req),
      channel,
    );
  }
}
