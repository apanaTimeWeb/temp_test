// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Headers, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS,
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewSubscriptionActionService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-action.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-create.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-update.service.js';
import type { SuperadminActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX)
export class SuperadminSubscriptionsOverviewCommandController {
  constructor(
    private readonly createService: SuperadminSubscriptionsOverviewSubscriptionCreateService,
    private readonly updateService: SuperadminSubscriptionsOverviewSubscriptionUpdateService,
    private readonly actionService: SuperadminSubscriptionsOverviewSubscriptionActionService,
  ) {}

  @Post()
  create(
    @Headers() headers: Record<string, string | undefined>,
    @Body() body: unknown,
  ) {
    return this.createService.execute(
      this.extractActor(headers),
      body,
      headers['x-idempotency-key'],
    );
  }

  @Patch(':subscriptionId')
  update(
    @Headers() headers: Record<string, string | undefined>,
    @Param('subscriptionId') subscriptionId: string,
    @Body() body: unknown,
  ) {
    return this.updateService.execute(
      this.extractActor(headers),
      subscriptionId,
      body,
      headers['x-idempotency-key'],
    );
  }

  @Post('actions')
  applyAction(
    @Headers() headers: Record<string, string | undefined>,
    @Body() body: unknown,
  ) {
    return this.actionService.execute(
      this.extractActor(headers),
      body,
      headers['x-idempotency-key'],
    );
  }

  private extractActor(headers: Record<string, string | undefined>): SuperadminActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.CREATE,
          SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.UPDATE,
          SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.ACTION,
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
