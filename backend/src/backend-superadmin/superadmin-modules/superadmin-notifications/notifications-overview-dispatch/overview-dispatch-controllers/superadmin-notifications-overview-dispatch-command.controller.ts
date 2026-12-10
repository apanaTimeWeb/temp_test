// RESPONSIBILITY: HTTP boundary of notifications-overview-dispatch: serves POST /superadmin/notifications/overview-dispatch, POST /superadmin/notifications/overview-dispatch/dispatch, POST /superadmin/notifications/overview-dispatch/:id/retry; verifies the actor via guards and delegates to SuperadminNotificationsOverviewDispatchService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminNotificationsOverviewDispatchCommandController -> SuperadminNotificationsOverviewDispatchService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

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
export class SuperadminNotificationsOverviewDispatchCommandController {
  constructor(private readonly service: SuperadminNotificationsOverviewDispatchService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST notifications-overview-dispatch (root)' })
  @Post()
  dispatch(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.dispatch(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST notifications-overview-dispatch (dispatch)' })
  @Post('dispatch')
  dispatchAlias(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.dispatch(req, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST notifications-overview-dispatch (:id/retry)' })
  @Post(':id/retry')
  retryDispatch(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    const payload = body && typeof body === 'object' ? { ...(body as Record<string, unknown>), notificationId: id } : { notificationId: id };
    return this.dispatch(req, payload);
  }
}
