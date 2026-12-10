// RESPONSIBILITY: HTTP boundary of webhooks-endpoints: serves GET /superadmin/webhooks/endpoints; verifies the actor via guards and delegates to SuperadminWebhooksEndpointsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminWebhooksEndpointsQueryController -> SuperadminWebhooksEndpointsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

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
export class SuperadminWebhooksEndpointsQueryController {
  constructor(private readonly service: SuperadminWebhooksEndpointsService) {}

  @ApiOperation({ summary: 'GET webhooks-endpoints (root)' })
  @Get()
  list(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.list(this.extractActor(req))).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.list(this.extractActor(req));
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
