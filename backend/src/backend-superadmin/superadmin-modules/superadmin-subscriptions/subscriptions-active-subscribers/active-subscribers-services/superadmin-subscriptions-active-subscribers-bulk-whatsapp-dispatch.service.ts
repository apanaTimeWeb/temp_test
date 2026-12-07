import { Injectable, Optional } from '@nestjs/common';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_PERMISSIONS } from '../active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.ts';
import { SuperadminActiveSubscribersBulkWhatsappDispatchSchema } from '../active-subscribers-dto/superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.ts';
import { SuperadminActiveSubscribersValidationException } from '../active-subscribers-exceptions/superadmin-subscriptions-active-subscribers-exceptions.ts';
import { SuperadminSubscriptionsActiveSubscribersReadRepository } from '../active-subscribers-repositories/superadmin-subscriptions-active-subscribers-read.repository.ts';
import type { SuperadminActiveSubscribersActorContext } from '../active-subscribers-types/superadmin-subscriptions-active-subscribers-types.ts';
import {
  createActiveSubscribersCoreStubs,
  type ActiveSubscribersWhatsAppDispatchPort,
} from '../contracts/core-contracts.stub.ts';
import { SuperadminSubscriptionsActiveSubscribersAuthorizationService } from './superadmin-subscriptions-active-subscribers-authorization.service.ts';

@Injectable()
export class SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService {
  private readonly stubs = createActiveSubscribersCoreStubs();

  constructor(
    private readonly auth: SuperadminSubscriptionsActiveSubscribersAuthorizationService,
    private readonly repository: SuperadminSubscriptionsActiveSubscribersReadRepository,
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

    const candidates = this.repository.findByIds(parsed.data.subscriberIds);
    const eligible = candidates.filter((item) => {
      const hasPhone = typeof item.phone === 'string' && item.phone.trim().length > 0;
      if (!hasPhone) return false;
      if (parsed.data.includeOverdueOnly && item.status !== 'Overdue') return false;
      return true;
    });

    const eligibleIds = eligible.map((item) => item.id);
    const port = this.whatsappPort ?? this.stubs.whatsapp;
    const result = await port.sendBulk({
      subscriberIds: eligibleIds,
      templateKey: parsed.data.templateKey,
      message: parsed.data.message,
      requestId: actor.requestId,
    });

    return {
      batchId: result.batchId,
      dispatchedCount: result.dispatchedCount,
      skippedCount: parsed.data.subscriberIds.length - eligibleIds.length,
      eligibleIds,
    };
  }
}
