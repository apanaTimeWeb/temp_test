// RESPONSIBILITY: HTTP command boundary for subscriptions-active-subscribers (whatsapp-dispatch).
// FLOW: HTTP POST -> SuperadminSubscriptionsActiveSubscribersQueryCommandController -> BulkWhatsappDispatchService -> PostgreSQL

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - subscriptions-active-subscribers')
@Controller([
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX}`,
])
export class SuperadminSubscriptionsActiveSubscribersQueryCommandController {
  constructor(
    private readonly bulkWhatsappService: SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService,
  ) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST subscriptions-active-subscribers (whatsapp-dispatch)' })
  @ApiResponse({ status: 201, description: 'Bulk WhatsApp dispatch executed.' })
  @ApiResponse({ status: 400, description: 'Invalid dispatch payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 500, description: 'Persistence error.' })
  @Post('whatsapp-dispatch')
  dispatchWhatsapp(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Body() body: unknown,
  ) {
    return this.bulkWhatsappService.execute(this.extractActor(req), body);
  }
}
