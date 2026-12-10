// RESPONSIBILITY: Pure mapping for subscriptions-active-subscribers (response); no I/O, no framework state (Rule 89).
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService -> SuperadminSubscriptionsActiveSubscribersResponseMapper -> mapped output

import { Injectable } from '@nestjs/common';

import { computeActiveSubscribersKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-domain/superadmin-subscriptions-active-subscribers-read-model.domain.js';

import type { SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-dto/superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.js';
import type { SuperadminActiveSubscriberRecord } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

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
