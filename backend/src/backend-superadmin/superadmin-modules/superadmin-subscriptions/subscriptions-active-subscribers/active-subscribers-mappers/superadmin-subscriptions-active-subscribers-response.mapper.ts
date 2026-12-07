import { Injectable } from '@nestjs/common';
import { computeActiveSubscribersKpiSummary } from '../active-subscribers-domain/superadmin-subscriptions-active-subscribers-read-model.domain.ts';
import type { SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto } from '../active-subscribers-dto/superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.ts';
import type { SuperadminActiveSubscriberRecord } from '../active-subscribers-types/superadmin-subscriptions-active-subscribers-types.ts';

@Injectable()
export class SuperadminSubscriptionsActiveSubscribersResponseMapper {
  toResponse(input: {
    items: readonly SuperadminActiveSubscriberRecord[];
    total: number;
    page: number;
    limit: number;
    allItemsForSummary?: readonly SuperadminActiveSubscriberRecord[];
  }): SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto {
    const summarySource = input.allItemsForSummary ?? input.items;
    return {
      items: input.items,
      total: input.total,
      page: input.page,
      limit: input.limit,
      summary: computeActiveSubscribersKpiSummary(summarySource),
      generatedAt: new Date().toISOString(),
    };
  }
}
