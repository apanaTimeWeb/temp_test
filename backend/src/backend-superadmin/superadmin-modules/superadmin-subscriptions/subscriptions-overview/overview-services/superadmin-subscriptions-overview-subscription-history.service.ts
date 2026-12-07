import { Injectable } from '@nestjs/common';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_PERMISSIONS } from '../overview-constants/superadmin-subscriptions-overview-constants.ts';
import { SuperadminSubscriptionsOverviewHistoryRequestSchema } from '../overview-dto/superadmin-subscriptions-overview-subscription-history-request.dto.ts';
import {
  SuperadminSubscriptionsOverviewNotFoundException,
  SuperadminSubscriptionsOverviewValidationException,
} from '../overview-exceptions/superadmin-subscriptions-overview-exceptions.ts';
import { SuperadminSubscriptionsOverviewSearchRepository } from '../overview-repositories/superadmin-subscriptions-overview-search.repository.ts';
import type {
  SuperadminActorContext,
  SuperadminSubscriptionHistoryEntry,
} from '../overview-types/superadmin-subscriptions-overview-types.ts';
import { SuperadminSubscriptionsOverviewAuthorizationService } from './superadmin-subscriptions-overview-authorization.service.ts';

@Injectable()
export class SuperadminSubscriptionsOverviewSubscriptionHistoryService {
  constructor(
    private readonly auth: SuperadminSubscriptionsOverviewAuthorizationService,
    private readonly repository: SuperadminSubscriptionsOverviewSearchRepository,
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
      throw new SuperadminSubscriptionsOverviewValidationException(parsed.error.message);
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
