import { Body, Controller, Get, Headers, Post, Query } from '@nestjs/common';
import {
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS,
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX,
} from '../active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.ts';
import { SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService } from '../active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.ts';
import { SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService } from '../active-subscribers-services/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch.service.ts';
import type { SuperadminActiveSubscribersActorContext } from '../active-subscribers-types/superadmin-subscriptions-active-subscribers-types.ts';

@Controller(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX)
export class SuperadminSubscriptionsActiveSubscribersQueryController {
  constructor(
    private readonly queryService: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService,
    private readonly bulkWhatsappService: SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService,
  ) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: Record<string, unknown>,
  ) {
    return this.queryService.execute(this.extractActor(headers), query);
  }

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
