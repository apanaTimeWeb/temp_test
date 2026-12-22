// RESPONSIBILITY: HTTP boundary of notifications-overview-dispatch: serves GET /superadmin/notifications/overview-dispatch; verifies the actor via guards and delegates to SuperadminNotificationsOverviewDispatchService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminNotificationsOverviewDispatchQueryController -> SuperadminNotificationsOverviewDispatchService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminNotificationsOverviewDispatchRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-mappers/superadmin-notifications-overview-dispatch-rag.mapper.js';
import { SuperadminNotificationsOverviewDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-services/superadmin-notifications-overview-dispatch.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - notifications-overview-dispatch')
@Controller(['superadmin/notifications/overview-dispatch', 'api/v1/superadmin/notifications/overview-dispatch', 'superadmin/communication/notifications', 'api/v1/superadmin/communication/notifications'])
export class SuperadminNotificationsOverviewDispatchQueryController {
  constructor(private readonly service: SuperadminNotificationsOverviewDispatchService) {}

  @ApiOperation({ summary: 'GET notifications-overview-dispatch (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification dispatches retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
    @Query('category') category?: string,
    @Query('channel') channel?: string,
    @Query('status') status?: string,
    @Query('targetScope') targetScope?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedPage = page !== undefined && /^\d+$/.test(page.trim()) ? Number(page.trim()) : undefined;
    const parsedLimit = limit !== undefined && /^\d+$/.test(limit.trim()) ? Number(limit.trim()) : undefined;
    const res = await this.service.list(this.extractActor(req), {
      ...(category ? { category } : {}),
      ...(channel ? { channel } : {}),
      ...(status ? { status } : {}),
      ...(targetScope ? { targetScope } : {}),
      ...(search ? { search } : {}),
      ...(parsedPage !== undefined ? { page: parsedPage } : {}),
      ...(parsedLimit !== undefined ? { limit: parsedLimit } : {}),
    });
    if (format === 'rag') {
      return SuperadminNotificationsOverviewDispatchRagMapper.toRagDocument(res.items);
    }
    return res;
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
