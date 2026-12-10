// RESPONSIBILITY: HTTP boundary of webhook-deliveries-retries: serves GET /superadmin/webhook-deliveries/retries; verifies the actor via guards and delegates to SuperadminWebhookDeliveriesRetriesService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminWebhookDeliveriesRetriesQueryController -> SuperadminWebhookDeliveriesRetriesService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Param, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminWebhookDeliveriesRetriesService } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-services/superadmin-webhook-deliveries-retries.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - webhook-deliveries-retries')
@Controller(['superadmin/webhook-deliveries/retries', 'api/v1/superadmin/webhook-deliveries/retries', 'superadmin/integrations/webhooks/retries', 'api/v1/superadmin/integrations/webhooks/retries'])
export class SuperadminWebhookDeliveriesRetriesQueryController {
  constructor(private readonly service: SuperadminWebhookDeliveriesRetriesService) {}

  @ApiOperation({ summary: 'GET webhook-deliveries-retries (root)' })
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
