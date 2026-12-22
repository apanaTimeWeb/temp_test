// RESPONSIBILITY: Application service for subscriptions-overview (subscription history); owns no SQL (Rule 7).
// FLOW: QueryController | Orchestrator -> HistoryService -> OverviewQueryStoragePort -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-constants/superadmin-subscriptions-overview-constants.js';
import { SuperadminSubscriptionsOverviewHistoryRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-history-request.dto.js';
import {
  SuperadminSubscriptionsOverviewNotFoundException,
  SuperadminSubscriptionsOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';
import { SuperadminSubscriptionsOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-services/superadmin-subscriptions-overview-authorization.service.js';
import { formatSafeValidationCode } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-search.helpers.js';

import type {
  OverviewQueryStoragePort,
  SuperadminActorContext,
  SuperadminSubscriptionHistoryEntry,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionHistoryService {
  constructor(
    private readonly auth: SuperadminSubscriptionsOverviewAuthorizationService,
    private readonly repository: OverviewQueryStoragePort,
  ) {}

  async execute(
    actor: SuperadminActorContext,
    rawInput: unknown,
  ): Promise<{
    readonly subscriptionId: string;
    readonly items: readonly SuperadminSubscriptionHistoryEntry[];
  }> {
    this.auth.assertAuthorized(actor, SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS.HISTORY);
    const parsed = SuperadminSubscriptionsOverviewHistoryRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSubscriptionsOverviewValidationException(
        formatSafeValidationCode('SUBSCRIPTIONS.OVERVIEW.INVALID_HISTORY_QUERY', parsed.error.issues),
      );
    }

    const existing = await this.repository.findById(parsed.data.subscriptionId);
    if (!existing) {
      throw new SuperadminSubscriptionsOverviewNotFoundException(parsed.data.subscriptionId);
    }

    const items = await this.repository.listHistory(
      parsed.data.subscriptionId,
      parsed.data.limit,
    );
    return {
      subscriptionId: parsed.data.subscriptionId,
      items,
    };
  }
}
