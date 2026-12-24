// RESPONSIBILITY: HTTP boundary of webhooks-endpoints: serves POST /superadmin/webhooks/endpoints, PUT /superadmin/webhooks/endpoints/:id, PATCH /superadmin/webhooks/endpoints/:id, DELETE /superadmin/webhooks/endpoints/:id, POST /superadmin/webhooks/endpoints/:id/ping; verifies the actor via guards and delegates to SuperadminWebhooksEndpointsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminWebhooksEndpointsCommandController -> SuperadminWebhooksEndpointsService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, HttpStatus, Param, Patch, Post, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminWebhooksEndpointsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-services/superadmin-webhooks-endpoints.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - webhooks-endpoints')
@Controller(['superadmin/webhooks/endpoints', 'api/v1/superadmin/webhooks/endpoints', 'superadmin/integrations/webhooks', 'api/v1/superadmin/integrations/webhooks'])
export class SuperadminWebhooksEndpointsCommandController {
  constructor(private readonly service: SuperadminWebhooksEndpointsService) {}

  @ApiOperation({ summary: 'POST webhooks-endpoints (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Webhook endpoint registered.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed or unsafe URL.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Post()
  register(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.register(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT webhooks-endpoints (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Webhook endpoint updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed or unsafe URL.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Webhook endpoint not found.' })
  @Put(':id')
  updateWebhook(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    return this.service.update(this.extractActor(req), id, body);
  }

  @ApiOperation({ summary: 'PATCH webhooks-endpoints (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Webhook endpoint patched.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed or unsafe URL.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Webhook endpoint not found.' })
  @Patch(':id')
  patchWebhook(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    return this.service.update(this.extractActor(req), id, body);
  }

  @ApiOperation({ summary: 'DELETE webhooks-endpoints (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Webhook endpoint soft-deleted.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Webhook endpoint not found.' })
  @Delete(':id')
  deleteWebhook(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return this.service.remove(this.extractActor(req), id);
  }

  @ApiOperation({ summary: 'POST webhooks-endpoints (:id/ping)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Webhook endpoint pinged.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Webhook endpoint not found.' })
  @Post(':id/ping')
  pingWebhook(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return this.service.pingWebhook(this.extractActor(req), id);
  }
}
