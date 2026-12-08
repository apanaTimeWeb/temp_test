// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Headers, Param, Query, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS,
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewSubscriptionHistoryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-history.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-list-query.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-summary-query.service.js';
import type { SuperadminActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX)
export class SuperadminSubscriptionsOverviewQueryController {
  constructor(
    private readonly listQueryService: SuperadminSubscriptionsOverviewSubscriptionListQueryService,
    private readonly summaryQueryService: SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService,
    private readonly historyService: SuperadminSubscriptionsOverviewSubscriptionHistoryService,
  ) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: Record<string, unknown>,
  
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.listQueryService.execute(this.extractActor(headers), query)).then((res) => ({ format: 'rag', data: res }));
    }
    return this.listQueryService.execute(this.extractActor(headers), query);
  }

  @Get('summary')
  summary(@Headers() headers: Record<string, string | undefined>) {
    return this.summaryQueryService.execute(this.extractActor(headers));
  }

  @Get(':subscriptionId')
  detail(
    @Headers() headers: Record<string, string | undefined>,
    @Param('subscriptionId') subscriptionId: string,
  ) {
    return this.listQueryService.findDetail(this.extractActor(headers), subscriptionId);
  }

  @Get(':subscriptionId/history')
  history(
    @Headers() headers: Record<string, string | undefined>,
    @Param('subscriptionId') subscriptionId: string,
    @Query('limit') limit?: string,
  ) {
    return this.historyService.execute(this.extractActor(headers), {
      subscriptionId,
      limit: limit ? Number(limit) : 25,
    });
  }

  private extractActor(headers: Record<string, string | undefined>): SuperadminActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.VIEW,
          SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.DETAIL,
          SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.HISTORY,
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      sessionId: headers['x-session-id'] ?? 'session-default',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
      requestId: headers['x-request-id'] ?? 'req-default',
      ipAddress: headers['x-forwarded-for'] ?? null,
    };
  }
}
