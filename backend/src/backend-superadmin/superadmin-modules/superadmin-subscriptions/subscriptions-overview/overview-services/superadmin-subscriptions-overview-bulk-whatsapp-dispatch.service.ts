// RESPONSIBILITY: Validates, deduplicates, filters eligible subscription recipients (strictly excluding Trial/Cancelled/Expired/Suspended when includeOverdueOnly), and persists metadata dispatch batch.
// FLOW: CommandController -> SuperadminSubscriptionsOverviewBulkWhatsappDispatchService -> WhatsappRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  SUPERADMIN_SUBSCRIPTIONS_OVERDUE_STATUSES,
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminOverviewBulkWhatsappDispatchSchema } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-bulk-whatsapp-dispatch-request.dto.js';
import { SuperadminSubscriptionsOverviewValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import { formatSafeValidationCode } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.helpers.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';

import type {
  OverviewWhatsappDispatchStoragePort,
  SuperadminActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

const OVERDUE_SET = new Set<string>(SUPERADMIN_SUBSCRIPTIONS_OVERDUE_STATUSES);

@Injectable()
export class SuperadminSubscriptionsOverviewBulkWhatsappDispatchService {
  constructor(
    private readonly auth: SuperadminSubscriptionsOverviewAuthorizationService,
    private readonly whatsappRepo: OverviewWhatsappDispatchStoragePort,
  ) {}

  async execute(
    actor: SuperadminActorContext,
    rawInput: unknown,
  ): Promise<{
    readonly batchId: string;
    readonly dispatchedCount: number;
    readonly skippedCount: number;
    readonly eligibleIds: readonly string[];
    readonly deliveryMode: 'METADATA_BATCH_MANUAL_WA_LINK';
  }> {
    this.auth.assertAuthorized(
      actor,
      SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.WHATSAPP_DISPATCH,
    );

    const parsed = SuperadminOverviewBulkWhatsappDispatchSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSubscriptionsOverviewValidationException(
        formatSafeValidationCode('SUBSCRIPTIONS.OVERVIEW.INVALID_WHATSAPP_DISPATCH', parsed.error.issues),
      );
    }

    const uniqueIds = Array.from(new Set(parsed.data.subscriberIds));
    const candidates = await this.whatsappRepo.findByIdsAsync(uniqueIds);
    const seen = new Set<string>();
    const eligible = candidates.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      const hasPhone = typeof item.phone === 'string' && item.phone.trim().length > 0;
      if (!hasPhone) return false;
      if (parsed.data.includeOverdueOnly && !OVERDUE_SET.has(item.status)) return false;
      return true;
    });

    const eligibleIds = eligible.map((item) => item.id);
    if (eligibleIds.length === 0) {
      return {
        batchId: `noop-${actor.requestId}`,
        dispatchedCount: 0,
        skippedCount: uniqueIds.length,
        eligibleIds: [],
        deliveryMode: 'METADATA_BATCH_MANUAL_WA_LINK',
      };
    }

    const persisted = await this.whatsappRepo.recordWhatsappBatchAsync({
      subscriberIds: eligibleIds,
      templateKey: parsed.data.templateKey,
      message: parsed.data.message,
      includeOverdueOnly: parsed.data.includeOverdueOnly,
      actor,
    });

    return {
      batchId: persisted.batchId,
      dispatchedCount: persisted.dispatchedCount,
      skippedCount: uniqueIds.length - eligibleIds.length,
      eligibleIds,
      deliveryMode: 'METADATA_BATCH_MANUAL_WA_LINK',
    };
  }
}
