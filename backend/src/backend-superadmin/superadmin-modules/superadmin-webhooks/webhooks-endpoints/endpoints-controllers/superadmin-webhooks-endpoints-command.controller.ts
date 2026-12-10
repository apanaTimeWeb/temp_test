// RESPONSIBILITY: HTTP boundary of webhooks-endpoints: serves POST /superadmin/webhooks/endpoints, PUT /superadmin/webhooks/endpoints/:id, PATCH /superadmin/webhooks/endpoints/:id, POST /superadmin/webhooks/endpoints/:id/ping; verifies the actor via guards and delegates to SuperadminWebhooksEndpointsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminWebhooksEndpointsCommandController -> SuperadminWebhooksEndpointsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminWebhooksEndpointsService } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-services/superadmin-webhooks-endpoints.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - webhooks-endpoints')
@Controller(['superadmin/webhooks/endpoints', 'api/v1/superadmin/webhooks/endpoints', 'superadmin/integrations/webhooks', 'api/v1/superadmin/integrations/webhooks'])
export class SuperadminWebhooksEndpointsCommandController {
  constructor(private readonly service: SuperadminWebhooksEndpointsService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST webhooks-endpoints (root)' })
  @Post()
  register(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.register(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT webhooks-endpoints (:id)' })
  @Put(':id')
  updateWebhook(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    void id;
    return this.register(req, body);
  }

  @ApiOperation({ summary: 'PATCH webhooks-endpoints (:id)' })
  @Patch(':id')
  patchWebhook(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    return this.updateWebhook(req, id, body);
  }

  @ApiOperation({ summary: 'DELETE webhooks-endpoints (:id)' })
  @Delete(':id')
  deleteWebhook(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return this.service.remove(this.extractActor(req), id);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST webhooks-endpoints (:id/ping)' })
  @Post(':id/ping')
  pingWebhook(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return this.service.pingWebhook(this.extractActor(req), id);
  }
}
