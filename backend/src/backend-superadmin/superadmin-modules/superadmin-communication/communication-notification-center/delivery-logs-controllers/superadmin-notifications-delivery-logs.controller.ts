// RESPONSIBILITY: HTTP boundary of notifications-delivery-logs: serves GET /superadmin/notifications/delivery-logs; verifies the actor via guards and delegates to SuperadminNotificationsDeliveryLogsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminNotificationsDeliveryLogsController -> SuperadminNotificationsDeliveryLogsService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminNotificationsDeliveryLogsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-mappers/superadmin-notifications-delivery-logs-rag.mapper.js';
import { SuperadminNotificationsDeliveryLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-services/superadmin-notifications-delivery-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - notifications-delivery-logs')
@Controller(['superadmin/notifications/delivery-logs', 'api/v1/superadmin/notifications/delivery-logs'])
export class SuperadminNotificationsDeliveryLogsController {
  constructor(private readonly service: SuperadminNotificationsDeliveryLogsService) {}

  @ApiOperation({ summary: 'GET notifications-delivery-logs (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification delivery logs retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('channel') channel?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('format') format?: string,
  ) {
    const res = await this.service.list(resolveVerifiedSuperadminActor(req), channel, {
      ...(status ? { status } : {}),
      ...(page ? { page } : {}),
      ...(limit ? { limit } : {}),
    });
    if (format === 'rag') {
      return SuperadminNotificationsDeliveryLogsRagMapper.toRagDocument(
        res.items as unknown as readonly Record<string, unknown>[],
      );
    }
    return res;
  }
}
