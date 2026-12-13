// RESPONSIBILITY: HTTP boundary of webhook-deliveries-retries: serves POST /superadmin/webhook-deliveries/retries/:deliveryId, POST /superadmin/webhook-deliveries/retries/:deliveryId/retry; verifies the actor via guards and delegates to SuperadminWebhookDeliveriesRetriesService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminWebhookDeliveriesRetriesCommandController -> SuperadminWebhookDeliveriesRetriesService -> response envelope

import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Param, Post, Req, UseGuards, UseInterceptors } from '@nestjs/common';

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
export class SuperadminWebhookDeliveriesRetriesCommandController {
  constructor(private readonly service: SuperadminWebhookDeliveriesRetriesService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST webhook-deliveries-retries (:deliveryId)' })
  @ApiResponse({ status: 201, description: 'Webhook delivery retry scheduled.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Webhook delivery not found.' })
  @ApiResponse({ status: 409, description: 'Delivery already delivered.' })
  @Post(':deliveryId')
  retry(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('deliveryId') deliveryId: string,
  ) {
    return this.service.retry(this.extractActor(req), deliveryId);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST webhook-deliveries-retries (:deliveryId/retry)' })
  @ApiResponse({ status: 201, description: 'Webhook delivery retry scheduled.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Webhook delivery not found.' })
  @ApiResponse({ status: 409, description: 'Delivery already delivered.' })
  @Post(':deliveryId/retry')
  retryAlias(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('deliveryId') deliveryId: string) {
    return this.retry(req, deliveryId);
  }
}
