// RESPONSIBILITY: HTTP boundary of webhooks-endpoints: serves GET /superadmin/webhooks/endpoints; verifies the actor via guards and delegates to SuperadminWebhooksEndpointsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminWebhooksEndpointsQueryController -> SuperadminWebhooksEndpointsService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminWebhooksEndpointsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-services/superadmin-webhooks-endpoints.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - webhooks-endpoints')
@Controller(['superadmin/webhooks/endpoints', 'api/v1/superadmin/webhooks/endpoints', 'superadmin/integrations/webhooks', 'api/v1/superadmin/integrations/webhooks'])
export class SuperadminWebhooksEndpointsQueryController {
  constructor(private readonly service: SuperadminWebhooksEndpointsService) {}

  @ApiOperation({ summary: 'GET webhooks-endpoints (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Webhook endpoints list or RAG document retrieved.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
  ) {
    return this.service.list(this.extractActor(req), format);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
