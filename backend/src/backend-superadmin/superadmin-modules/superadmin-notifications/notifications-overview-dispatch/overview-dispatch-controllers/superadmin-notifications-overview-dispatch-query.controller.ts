// RESPONSIBILITY: HTTP boundary of notifications-overview-dispatch: serves GET /superadmin/notifications/overview-dispatch; verifies the actor via guards and delegates to SuperadminNotificationsOverviewDispatchService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminNotificationsOverviewDispatchQueryController -> SuperadminNotificationsOverviewDispatchService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminNotificationsOverviewDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-services/superadmin-notifications-overview-dispatch.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - notifications-overview-dispatch')
@Controller(['superadmin/notifications/overview-dispatch', 'api/v1/superadmin/notifications/overview-dispatch', 'superadmin/communication/notifications', 'api/v1/superadmin/communication/notifications'])
export class SuperadminNotificationsOverviewDispatchQueryController {
  constructor(private readonly service: SuperadminNotificationsOverviewDispatchService) {}

  @ApiOperation({ summary: 'GET notifications-overview-dispatch (root)' })
  @Get()
  list(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.list(this.extractActor(req))).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.list(this.extractActor(req));
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
