import { Injectable } from '@nestjs/common';
import { computeSubscriptionsKpiSummary } from '../overview-domain/superadmin-subscriptions-overview-read-model.domain.ts';
import type { SuperadminSubscriptionsOverviewCommandResponseDto } from '../overview-dto/superadmin-subscriptions-overview-command-response.dto.ts';
import type { SuperadminSubscriptionsOverviewSubscriptionListResponseDto } from '../overview-dto/superadmin-subscriptions-overview-subscription-list-response.dto.ts';
import type { SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto } from '../overview-dto/superadmin-subscriptions-overview-subscription-summary-response.dto.ts';
import type { SuperadminSubscriptionViewRecord } from '../overview-types/superadmin-subscriptions-overview-types.ts';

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
