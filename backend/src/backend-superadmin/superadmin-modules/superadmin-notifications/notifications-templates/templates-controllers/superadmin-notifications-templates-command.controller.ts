// RESPONSIBILITY: HTTP boundary of notifications-templates: serves PUT /superadmin/notifications/templates, PUT /superadmin/notifications/templates/:id, PATCH /superadmin/notifications/templates/:id; verifies the actor via guards and delegates to SuperadminNotificationsTemplatesService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminNotificationsTemplatesCommandController -> SuperadminNotificationsTemplatesService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {Body, Controller, Get, Param, Patch, Put, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminNotificationsTemplatesService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-templates/templates-services/superadmin-notifications-templates.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - notifications-templates')
@Controller(['superadmin/notifications/templates', 'api/v1/superadmin/notifications/templates', 'superadmin/communication/templates', 'api/v1/superadmin/communication/templates'])
@UseInterceptors(SuperadminIdempotencyInterceptor)
export class SuperadminNotificationsTemplatesCommandController {
  constructor(private readonly service: SuperadminNotificationsTemplatesService) {}

  @ApiOperation({ summary: 'PUT notifications-templates (root)' })
  @Put()
  upsert(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.upsert(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT notifications-templates (:id)' })
  @Put(':id')
  upsertById(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    const payload = body && typeof body === 'object' ? { ...(body as Record<string, unknown>), id } : { id };
    return this.upsert(req, payload);
  }

  @ApiOperation({ summary: 'PATCH notifications-templates (:id)' })
  @Patch(':id')
  patchById(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    return this.upsertById(req, id, body);
  }
}
