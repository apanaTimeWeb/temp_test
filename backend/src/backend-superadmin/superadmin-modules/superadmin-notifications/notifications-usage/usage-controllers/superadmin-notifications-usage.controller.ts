// RESPONSIBILITY: HTTP boundary of notifications-usage: serves GET /superadmin/notifications/usage; verifies the actor via guards and delegates to SuperadminNotificationsUsageService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminNotificationsUsageController -> SuperadminNotificationsUsageService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminNotificationsUsageService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-usage/usage-services/superadmin-notifications-usage.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - notifications-usage')
@Controller(['superadmin/notifications/usage', 'api/v1/superadmin/notifications/usage', 'superadmin/communication/usage', 'api/v1/superadmin/communication/usage', 'superadmin/communication/accounts', 'api/v1/superadmin/communication/accounts'])
export class SuperadminNotificationsUsageController {
  constructor(private readonly service: SuperadminNotificationsUsageService) {}

  @ApiOperation({ summary: 'GET notifications-usage (root)' })
  @Get()
  getUsage(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.getUsage(resolveVerifiedSuperadminActor(req));
  }
}
