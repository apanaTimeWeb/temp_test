// RESPONSIBILITY: HTTP boundary of notifications-templates: serves GET /superadmin/notifications/templates; verifies the actor via guards and delegates to SuperadminNotificationsTemplatesService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminNotificationsTemplatesQueryController -> SuperadminNotificationsTemplatesService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminNotificationsTemplatesRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-mappers/superadmin-notifications-templates-rag.mapper.js';
import { SuperadminNotificationsTemplatesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-services/superadmin-notifications-templates.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - notifications-templates')
@Controller(['superadmin/notifications/templates', 'api/v1/superadmin/notifications/templates', 'superadmin/communication/templates', 'api/v1/superadmin/communication/templates'])
export class SuperadminNotificationsTemplatesQueryController {
  constructor(private readonly service: SuperadminNotificationsTemplatesService) {}

  @ApiOperation({ summary: 'GET notifications-templates (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification templates retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
  ) {
    const res = await this.service.list(this.extractActor(req));
    if (format === 'rag') {
      return SuperadminNotificationsTemplatesRagMapper.toRagDocument(res.items);
    }
    return res;
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
