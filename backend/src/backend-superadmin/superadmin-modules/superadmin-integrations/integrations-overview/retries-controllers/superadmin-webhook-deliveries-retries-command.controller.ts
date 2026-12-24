// RESPONSIBILITY: HTTP boundary of webhook-deliveries-retries: serves POST /superadmin/webhook-deliveries/retries/:deliveryId, POST /superadmin/webhook-deliveries/retries/:deliveryId/retry; verifies the actor via guards and delegates to SuperadminWebhookDeliveriesRetriesService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminWebhookDeliveriesRetriesCommandController -> SuperadminWebhookDeliveriesRetriesService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, HttpStatus, Param, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminWebhookDeliveriesRetriesService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-services/superadmin-webhook-deliveries-retries.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - webhook-deliveries-retries')
@Controller(['superadmin/webhook-deliveries/retries', 'api/v1/superadmin/webhook-deliveries/retries', 'superadmin/integrations/webhooks/retries', 'api/v1/superadmin/integrations/webhooks/retries'])
export class SuperadminWebhookDeliveriesRetriesCommandController {
  constructor(private readonly service: SuperadminWebhookDeliveriesRetriesService) {}

  @ApiOperation({ summary: 'POST webhook-deliveries-retries (:deliveryId)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Webhook delivery retry scheduled.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Webhook delivery not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Delivery already delivered.' })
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

  @ApiOperation({ summary: 'POST webhook-deliveries-retries (:deliveryId/retry)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Webhook delivery retry scheduled.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Webhook delivery not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Delivery already delivered.' })
  @Post(':deliveryId/retry')
  retryAlias(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('deliveryId') deliveryId: string) {
    return this.retry(req, deliveryId);
  }
}
