// RESPONSIBILITY: HTTP boundary of notifications-overview-dispatch: serves POST /superadmin/notifications/overview-dispatch, POST /superadmin/notifications/overview-dispatch/dispatch, POST /superadmin/notifications/overview-dispatch/:id/retry; verifies the actor via guards and delegates to SuperadminNotificationsOverviewDispatchService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminNotificationsOverviewDispatchCommandController -> SuperadminNotificationsOverviewDispatchService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpStatus, Param, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminNotificationsOverviewDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-services/superadmin-notifications-overview-dispatch.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - notifications-overview-dispatch')
@Controller(['superadmin/notifications/overview-dispatch', 'api/v1/superadmin/notifications/overview-dispatch', 'superadmin/communication/notifications', 'api/v1/superadmin/communication/notifications'])
export class SuperadminNotificationsOverviewDispatchCommandController {
  constructor(private readonly service: SuperadminNotificationsOverviewDispatchService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST notifications-overview-dispatch (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Notification dispatched successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid notification dispatch payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Post()
  dispatch(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.dispatch(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST notifications-overview-dispatch (dispatch)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Notification dispatched successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid notification dispatch payload.' })
  @Post('dispatch')
  dispatchAlias(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.dispatch(req, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST notifications-overview-dispatch (:id/retry)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification dispatch retried successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid dispatch id.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification dispatch not found.' })
  @Post(':id/retry')
  retryDispatch(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return this.service.retry(this.extractActor(req), id);
  }
}
