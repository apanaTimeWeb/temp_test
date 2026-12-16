// RESPONSIBILITY: Application service for subscriptions-active-subscribers (bulk whatsapp dispatch): validates, filters eligible subscribers, and delegates transactional dispatch persistence.
// FLOW: CommandController -> SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService -> ActiveSubscribersWhatsAppDispatchPort -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';

import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import { SuperadminActiveSubscribersBulkWhatsappDispatchSchema } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-dto/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.js';
import {
  SuperadminActiveSubscribersInternalException,
  SuperadminActiveSubscribersValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.js';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-authorization.service.js';

import type {
  ActiveSubscribersReadStoragePort,
  ActiveSubscribersWhatsAppDispatchPort,
  SuperadminActiveSubscribersActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

@Injectable()
export class SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService {
  constructor(
    private readonly auth: SuperadminSubscriptionsActiveSubscribersAuthorizationService,
    private readonly repository: ActiveSubscribersReadStoragePort,
    @Optional() private readonly whatsappPort?: ActiveSubscribersWhatsAppDispatchPort,
  ) {}

  async execute(
    actor: SuperadminActiveSubscribersActorContext,
    rawInput: unknown,
  ): Promise<{
    readonly batchId: string;
    readonly dispatchedCount: number;
    readonly skippedCount: number;
    readonly eligibleIds: readonly string[];
  }> {
    this.auth.assertAuthorized(
      actor,
      SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS.DISPATCH_WHATSAPP,
    );

    const parsed = SuperadminActiveSubscribersBulkWhatsappDispatchSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminActiveSubscribersValidationException(parsed.error.message);
    }

    if (!this.whatsappPort) {
      throw new SuperadminActiveSubscribersInternalException(
        'SUBSCRIPTIONS.ACTIVE_SUBSCRIBERS.WHATSAPP_PORT_UNAVAILABLE',
      );
    }

    const candidates = await this.repository.findByIdsAsync(parsed.data.subscriberIds);
    const eligible = candidates.filter((item) => {
      const hasPhone = typeof item.phone === 'string' && item.phone.trim().length > 0;
      if (!hasPhone) return false;
      if (parsed.data.includeOverdueOnly && item.status !== 'Overdue') return false;
      return true;
    });

    const eligibleIds = eligible.map((item) => item.id);
    if (eligibleIds.length === 0) {
      return {
        batchId: `noop-${actor.requestId}`,
        dispatchedCount: 0,
        skippedCount: parsed.data.subscriberIds.length,
        eligibleIds: [],
      };
    }

    const result = await this.whatsappPort.sendBulk({
      subscriberIds: eligibleIds,
      templateKey: parsed.data.templateKey,
      message: parsed.data.message,
      requestId: actor.requestId,
      auditMeta: {
        actorId: actor.actorId,
        roleId: actor.roleId,
        requestId: actor.requestId,
        ipAddress: actor.ipAddress,
      },
    });

    return {
      batchId: result.batchId,
      dispatchedCount: result.dispatchedCount,
      skippedCount: parsed.data.subscriberIds.length - eligibleIds.length,
      eligibleIds,
    };
  }
}
