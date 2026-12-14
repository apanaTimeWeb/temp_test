// RESPONSIBILITY: HTTP boundary of subscriptions-overview: serves GET /superadmin/subscriptions/overview, GET /superadmin/subscriptions/overview/summary, GET /superadmin/subscriptions/overview/:subscriptionId, GET /superadmin/subscriptions/overview/:subscriptionId/history; verifies the actor via guards and delegates to SuperadminSubscriptionsOverviewSubscriptionListQueryService, SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService, SuperadminSubscriptionsOverviewSubscriptionHistoryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSubscriptionsOverviewQueryController -> SuperadminSubscriptionsOverviewSubscriptionListQueryService | SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService | SuperadminSubscriptionsOverviewSubscriptionHistoryService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Param, Query, Req, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import {
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS,
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-history.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-list-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.js';

import type { SuperadminActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - subscriptions-overview')
@Controller([SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX, `api/v1/${SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX}`])
export class SuperadminSubscriptionsOverviewQueryController {
  constructor(
    private readonly listQueryService: SuperadminSubscriptionsOverviewSubscriptionListQueryService,
    private readonly summaryQueryService: SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService,
    private readonly historyService: SuperadminSubscriptionsOverviewSubscriptionHistoryService,
  ) {}

  @ApiOperation({ summary: 'GET subscriptions-overview (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: 200, description: 'Subscriptions listed.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: Record<string, unknown>,
  
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.listQueryService.execute(this.extractActor(req), query)).then((res) => ({ format: 'rag', data: res }));
    }
    return this.listQueryService.execute(this.extractActor(req), query);
  }

  @ApiOperation({ summary: 'GET subscriptions-overview (summary)' })
  @ApiResponse({ status: 200, description: 'Subscription summary retrieved.' })
  @Get('summary')
  summary(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.summaryQueryService.execute(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET subscriptions-overview (plans)' })
  @ApiResponse({ status: 200, description: 'Available SaaS plans for subscription creation.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get('plans')
  plans(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.listQueryService.listPlans(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET subscriptions-overview (:subscriptionId)' })
  @ApiResponse({ status: 200, description: 'Subscription detail retrieved.' })
  @ApiResponse({ status: 404, description: 'Subscription not found.' })
  @Get(':subscriptionId')
  detail(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('subscriptionId') subscriptionId: string,
  ) {
    return this.listQueryService.findDetail(this.extractActor(req), subscriptionId);
  }

  @ApiOperation({ summary: 'GET subscriptions-overview (:subscriptionId/history)' })
  @ApiResponse({ status: 200, description: 'Subscription history retrieved.' })
  @ApiResponse({ status: 404, description: 'Subscription not found.' })
  @Get(':subscriptionId/history')
  history(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('subscriptionId') subscriptionId: string,
    @Query('limit') limit?: string,
  ) {
    return this.historyService.execute(this.extractActor(req), {
      subscriptionId,
      limit: limit ? Number(limit) : 25,
    });
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
