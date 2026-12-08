// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, Headers, Post, Query, UseGuards, UseInterceptors } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import {
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS,
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import { SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.js';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.js';
import type { SuperadminActiveSubscribersActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX)
export class SuperadminSubscriptionsActiveSubscribersQueryQueryController {
  constructor(
    private readonly queryService: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService,
    private readonly bulkWhatsappService: SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService,
  ) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: Record<string, unknown>,
  
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.queryService.execute(this.extractActor(headers), query)).then((res) => ({ format: 'rag', data: res }));
    }
    return this.queryService.execute(this.extractActor(headers), query);
  }

  private extractActor(
    headers: Record<string, string | undefined>,
  ): SuperadminActiveSubscribersActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS.VIEW,
          SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS.DISPATCH_WHATSAPP,
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      sessionId: headers['x-session-id'] ?? 'session-default',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
      requestId: headers['x-request-id'] ?? 'req-default',
    };
  }
}

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX)
export class SuperadminSubscriptionsActiveSubscribersQueryCommandController {
  constructor(
    private readonly queryService: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService,
    private readonly bulkWhatsappService: SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService,
  ) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @Post('whatsapp-dispatch')
  dispatchWhatsapp(
    @Headers() headers: Record<string, string | undefined>,
    @Body() body: unknown,
  ) {
    return this.bulkWhatsappService.execute(this.extractActor(headers), body);
  }

  private extractActor(
    headers: Record<string, string | undefined>,
  ): SuperadminActiveSubscribersActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS.VIEW,
          SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS.DISPATCH_WHATSAPP,
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      sessionId: headers['x-session-id'] ?? 'session-default',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
      requestId: headers['x-request-id'] ?? 'req-default',
    };
  }
}
