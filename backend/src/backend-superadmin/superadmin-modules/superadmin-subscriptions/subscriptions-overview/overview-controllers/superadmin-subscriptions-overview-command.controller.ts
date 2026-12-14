// RESPONSIBILITY: HTTP boundary of subscriptions-overview: serves POST /superadmin/subscriptions/overview, PATCH /superadmin/subscriptions/overview/:subscriptionId, POST /superadmin/subscriptions/overview/actions; verifies the actor via guards and delegates to SuperadminSubscriptionsOverviewSubscriptionCreateService, SuperadminSubscriptionsOverviewSubscriptionUpdateService, SuperadminSubscriptionsOverviewSubscriptionActionService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSubscriptionsOverviewCommandController -> SuperadminSubscriptionsOverviewSubscriptionCreateService | SuperadminSubscriptionsOverviewSubscriptionUpdateService | SuperadminSubscriptionsOverviewSubscriptionActionService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Param, Patch, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import {
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS,
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewSubscriptionActionService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-action.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-create.service.js';
import { SuperadminSubscriptionsOverviewSubscriptionUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-subscription-update.service.js';

import type { SuperadminActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - subscriptions-overview')
@UseInterceptors(SuperadminIdempotencyInterceptor)
@Controller([SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX, `api/v1/${SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTE_PREFIX}`])
export class SuperadminSubscriptionsOverviewCommandController {
  constructor(
    private readonly createService: SuperadminSubscriptionsOverviewSubscriptionCreateService,
    private readonly updateService: SuperadminSubscriptionsOverviewSubscriptionUpdateService,
    private readonly actionService: SuperadminSubscriptionsOverviewSubscriptionActionService,
  ) {}

  @ApiOperation({ summary: 'POST subscriptions-overview (root)' })
  @ApiResponse({ status: 201, description: 'Subscription created.' })
  @ApiResponse({ status: 400, description: 'Invalid payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Post()
  create(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.createService.execute(
      this.extractActor(req),
      body,
      req.headers?.['idempotency-key'] ?? req.headers?.['x-idempotency-key'],
    );
  }

  @ApiOperation({ summary: 'PATCH subscriptions-overview (:subscriptionId)' })
  @ApiResponse({ status: 200, description: 'Subscription updated.' })
  @ApiResponse({ status: 400, description: 'Invalid payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Subscription not found.' })
  @ApiResponse({ status: 409, description: 'Revision conflict.' })
  @Patch(':subscriptionId')
  update(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('subscriptionId') subscriptionId: string,
    @Body() body: unknown,
  ) {
    return this.updateService.execute(
      this.extractActor(req),
      subscriptionId,
      body,
      req.headers?.['idempotency-key'] ?? req.headers?.['x-idempotency-key'],
    );
  }

  @ApiOperation({ summary: 'POST subscriptions-overview (actions)' })
  @ApiResponse({ status: 201, description: 'Subscription lifecycle action applied.' })
  @ApiResponse({ status: 400, description: 'Invalid action payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Subscription not found.' })
  @Post('actions')
  applyAction(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.actionService.execute(
      this.extractActor(req),
      body,
      req.headers?.['idempotency-key'] ?? req.headers?.['x-idempotency-key'],
    );
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
