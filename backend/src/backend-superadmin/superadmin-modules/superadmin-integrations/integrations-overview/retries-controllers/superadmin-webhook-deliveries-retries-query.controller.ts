// RESPONSIBILITY: HTTP boundary of webhook-deliveries-retries: serves GET /superadmin/webhook-deliveries/retries; verifies the actor via guards and delegates to SuperadminWebhookDeliveriesRetriesService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminWebhookDeliveriesRetriesQueryController -> SuperadminWebhookDeliveriesRetriesService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminWebhookDeliveriesRetriesService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-services/superadmin-webhook-deliveries-retries.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - webhook-deliveries-retries')
@Controller(['superadmin/webhook-deliveries/retries', 'api/v1/superadmin/webhook-deliveries/retries', 'superadmin/integrations/webhooks/retries', 'api/v1/superadmin/integrations/webhooks/retries'])
export class SuperadminWebhookDeliveriesRetriesQueryController {
  constructor(private readonly service: SuperadminWebhookDeliveriesRetriesService) {}

  @ApiOperation({ summary: 'GET webhook-deliveries-retries (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Webhook delivery records retrieved.' })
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
