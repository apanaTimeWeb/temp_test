// RESPONSIBILITY: HTTP query controller for subscriptions-overview.
// FLOW: HTTP GET -> SuperadminSubscriptionsOverviewQueryController -> List/Summary/History Services -> PostgreSQL

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Param, Query, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-history.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-list-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - subscriptions-overview')
@Controller([
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX}`,
])
export class SuperadminSubscriptionsOverviewQueryController {
  constructor(
    private readonly listQueryService: SuperadminSubscriptionsOverviewSubscriptionListQueryService,
    private readonly summaryQueryService: SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService,
    private readonly historyService: SuperadminSubscriptionsOverviewSubscriptionHistoryService,
  ) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET subscriptions-overview (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: 200, description: 'Subscriptions listed.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query() query: Record<string, unknown>,
    @Query('format') format?: string,
  ) {
    if (format === 'rag') {
      return this.listQueryService
        .execute(this.extractActor(req), { ...query, format: 'rag' })
        .then((res) => ({ format: 'rag', data: res }));
    }
    return this.listQueryService.execute(this.extractActor(req), query);
  }

  @ApiOperation({ summary: 'GET subscriptions-overview (summary)' })
  @ApiResponse({ status: 200, description: 'Subscription summary retrieved.' })
  @Get('summary')
  summary(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
  ) {
    return this.summaryQueryService.execute(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET subscriptions-overview (plans)' })
  @ApiResponse({ status: 200, description: 'Available SaaS plans for subscription creation.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get('plans')
  plans(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
  ) {
    return this.listQueryService.listPlans(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET subscriptions-overview (promotions/validate)' })
  @ApiResponse({ status: 200, description: 'SaaS promotion code validated.' })
  @ApiResponse({ status: 400, description: 'Promo code inactive, expired, or exhausted.' })
  @ApiResponse({ status: 404, description: 'Promo code not found.' })
  @Get('promotions/validate')
  validatePromotion(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query('code') code?: string,
    @Query('amount') amount?: string,
  ) {
    return this.listQueryService.validatePromotion(
      this.extractActor(req),
      code ?? '',
      amount !== undefined ? Number(amount) : undefined,
    );
  }

  @ApiOperation({ summary: 'GET subscriptions-overview (:subscriptionId)' })
  @ApiResponse({ status: 200, description: 'Subscription detail retrieved.' })
  @ApiResponse({ status: 404, description: 'Subscription not found.' })
  @Get(':subscriptionId')
  detail(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Param('subscriptionId') subscriptionId: string,
  ) {
    return this.listQueryService.findDetail(this.extractActor(req), subscriptionId);
  }

  @ApiOperation({ summary: 'GET subscriptions-overview (:subscriptionId/history)' })
  @ApiResponse({ status: 200, description: 'Subscription history retrieved.' })
  @ApiResponse({ status: 404, description: 'Subscription not found.' })
  @Get(':subscriptionId/history')
  history(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Param('subscriptionId') subscriptionId: string,
    @Query('limit') limit?: string,
  ) {
    return this.historyService.execute(this.extractActor(req), {
      subscriptionId,
      limit: limit ? Number(limit) : 25,
    });
  }
}
