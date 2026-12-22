// RESPONSIBILITY: HTTP boundary of notifications-templates: serves PUT /superadmin/notifications/templates, PUT /superadmin/notifications/templates/:id, PATCH /superadmin/notifications/templates/:id; verifies the actor via guards and delegates to SuperadminNotificationsTemplatesService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminNotificationsTemplatesCommandController -> SuperadminNotificationsTemplatesService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpStatus, Param, Patch, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminNotificationsTemplatesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-services/superadmin-notifications-templates.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - notifications-templates')
@Controller(['superadmin/notifications/templates', 'api/v1/superadmin/notifications/templates', 'superadmin/communication/templates', 'api/v1/superadmin/communication/templates'])
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
export class SuperadminNotificationsTemplatesCommandController {
  constructor(private readonly service: SuperadminNotificationsTemplatesService) {}

  @ApiOperation({ summary: 'PUT notifications-templates (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification template upserted successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid template payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Put()
  upsert(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.upsert(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT notifications-templates (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification template updated successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid template id or payload.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Path id does not match body id.' })
  @Put(':id')
  upsertById(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.upsertById(this.extractActor(req), id, body);
  }

  @ApiOperation({ summary: 'PATCH notifications-templates (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification template patched successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid template id or payload.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Path id does not match body id.' })
  @Patch(':id')
  patchById(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.upsertById(this.extractActor(req), id, body);
  }
}
