// RESPONSIBILITY: HTTP command controller for subscriptions-overview.
// FLOW: HTTP POST/PATCH -> SuperadminSubscriptionsOverviewCommandController -> Create/Update/Action Services -> PostgreSQL

import {
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewBulkWhatsappDispatchRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-bulk-whatsapp-dispatch-request.dto.js';
import { SuperadminSubscriptionsOverviewSubscriptionActionRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-action-request.dto.js';
import { SuperadminSubscriptionsOverviewSubscriptionCreateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-create-request.dto.js';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-update-request.dto.js';
import { SuperadminSubscriptionsOverviewBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-bulk-whatsapp-dispatch.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionActionService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-action.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-create.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-update.service.js';

type OverviewReq = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | undefined>;
  ip?: string;
};

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - subscriptions-overview')
@Controller([
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX}`,
])
export class SuperadminSubscriptionsOverviewCommandController {
  constructor(
    private readonly createService: SuperadminSubscriptionsOverviewSubscriptionCreateService,
    private readonly updateService: SuperadminSubscriptionsOverviewSubscriptionUpdateService,
    private readonly actionService: SuperadminSubscriptionsOverviewSubscriptionActionService,
    private readonly bulkWhatsappService: SuperadminSubscriptionsOverviewBulkWhatsappDispatchService,
  ) {}

  private extractActor(req: OverviewReq) {
    return resolveVerifiedSuperadminActor(req);
  }

  private readIdempotencyKey(req: OverviewReq): string | undefined {
    return req.headers?.['idempotency-key'] ?? req.headers?.['x-idempotency-key'];
  }

  @ApiOperation({ summary: 'Create a SaaS subscription record' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiBody({ type: SuperadminSubscriptionsOverviewSubscriptionCreateRequestDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Subscription created.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate record conflict.' })
  @Post()
  create(@Req() req: OverviewReq, @Body() body: unknown) {
    return this.createService.execute(this.extractActor(req), body, this.readIdempotencyKey(req));
  }

  @ApiOperation({ summary: 'Update a SaaS subscription with optimistic revision guard' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiParam({ name: 'subscriptionId', type: String })
  @ApiBody({ type: SuperadminSubscriptionsOverviewSubscriptionUpdateRequestDto })
  @ApiResponse({ status: HttpStatus.OK, description: 'Subscription updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Subscription not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Revision conflict.' })
  @Patch(':subscriptionId')
  update(
    @Req() req: OverviewReq,
    @Param('subscriptionId') subscriptionId: string,
    @Body() body: unknown,
  ) {
    return this.updateService.execute(
      this.extractActor(req),
      subscriptionId,
      body,
      this.readIdempotencyKey(req),
    );
  }

  @ApiOperation({ summary: 'Apply lifecycle status/plan action to a subscription' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiBody({ type: SuperadminSubscriptionsOverviewSubscriptionActionRequestDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Subscription lifecycle action applied.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid action payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Subscription not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Revision conflict.' })
  @Post('actions')
  applyAction(@Req() req: OverviewReq, @Body() body: unknown) {
    return this.actionService.execute(this.extractActor(req), body, this.readIdempotencyKey(req));
  }

  @ApiOperation({ summary: 'Record bulk WhatsApp metadata batch for eligible subscriptions' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiBody({ type: SuperadminSubscriptionsOverviewBulkWhatsappDispatchRequestDto })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Bulk WhatsApp metadata batch recorded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid dispatch payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate batch conflict.' })
  @Post('whatsapp-dispatch')
  dispatchWhatsapp(@Req() req: OverviewReq, @Body() body: unknown) {
    return this.bulkWhatsappService.execute(this.extractActor(req), body);
  }
}
