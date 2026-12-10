// RESPONSIBILITY: Pure mapping for subscriptions-overview (response); no I/O, no framework state (Rule 89).
// FLOW: SuperadminSubscriptionsOverviewSubscriptionActionService | SuperadminSubscriptionsOverviewSubscriptionCreateService | SuperadminSubscriptionsOverviewSubscriptionListQueryService | SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService | +1 more -> SuperadminSubscriptionsOverviewResponseMapper -> mapped output

import { Injectable } from '@nestjs/common';

import { computeSubscriptionsKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-domain/superadmin-subscriptions-overview-read-model.domain.js';

import type { SuperadminSubscriptionsOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-command-response.dto.js';
import type { SuperadminSubscriptionsOverviewSubscriptionListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-list-response.dto.js';
import type { SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-summary-response.dto.js';
import type { SuperadminSubscriptionViewRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-types/superadmin-subscriptions-overview-types.js';

@Injectable()
export class SuperadminSubscriptionsOverviewResponseMapper {
  toListResponse(input: {
    items: readonly SuperadminSubscriptionViewRecord[];
    total: number;
    page: number;
    limit: number;
    allItemsForSummary?: readonly SuperadminSubscriptionViewRecord[];
  }): SuperadminSubscriptionsOverviewSubscriptionListResponseDto {
    const summarySource = input.allItemsForSummary ?? input.items;
    return {
      items: input.items,
      total: input.total,
      page: input.page,
      limit: input.limit,
      summary: computeSubscriptionsKpiSummary(summarySource),
      generatedAt: new Date().toISOString(),
    };
  }

  toSummaryResponse(
    records: readonly SuperadminSubscriptionViewRecord[],
  ): SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto {
    return {
      summary: computeSubscriptionsKpiSummary(records),
      generatedAt: new Date().toISOString(),
    };
  }

  toCommandResponse(input: {
    operation: string;
    subscription: SuperadminSubscriptionViewRecord;
    idempotencyKey?: string | null;
    eventType: string;
  }): SuperadminSubscriptionsOverviewCommandResponseDto {
    return {
      success: true,
      operation: input.operation,
      subscription: input.subscription,
      idempotencyKey: input.idempotencyKey ?? null,
      eventType: input.eventType,
      occurredAt: new Date().toISOString(),
    };
  }
}
