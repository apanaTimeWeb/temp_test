// RESPONSIBILITY: Pure mapping for subscriptions-overview (rag); no I/O, no framework state (Rule 89).
// FLOW: SuperadminSubscriptionsOverviewSubscriptionListQueryService -> SuperadminSubscriptionsOverviewRagMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { SuperadminSubscriptionsOverviewSubscriptionListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-dto/superadmin-subscriptions-overview-subscription-list-response.dto.js';

export interface SuperadminSubscriptionsOverviewRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-subscriptions-overview';
  readonly document: string;
  readonly metadata: {
    readonly total: number;
    readonly page: number;
    readonly limit: number;
    readonly totalMrr: number;
    readonly totalArr: number;
    readonly generatedAt: string;
  };
}

@Injectable()
export class SuperadminSubscriptionsOverviewRagMapper {
  toRagDocument(
    listResponse: SuperadminSubscriptionsOverviewSubscriptionListResponseDto,
  ): SuperadminSubscriptionsOverviewRagDocument {
    const lines: string[] = [
      '# Superadmin Subscriptions Overview',
      `- Total Subscriptions: ${listResponse.summary.totalSubscriptions}`,
      `- Active: ${listResponse.summary.activeCount} | Trial: ${listResponse.summary.trialCount} | Past Due: ${listResponse.summary.pastDueCount} | Grace Period: ${listResponse.summary.gracePeriodCount} | Suspended: ${listResponse.summary.suspendedCount}`,
      `- Total MRR: ${listResponse.summary.totalMrr} | Total ARR: ${listResponse.summary.totalArr}`,
      '',
      '## Records',
    ];

    for (let i = 0; i < listResponse.items.length; i += 1) {
      const item = listResponse.items[i]!;
      lines.push(
        `- [sub-${i + 1}] Plan: ${item.planName} | Cycle: ${item.displayCycle} | Status: ${item.displayStatus} | MRR: ${item.mrr} | AutoRenewal: ${item.autoRenewal}`,
      );
    }

    return {
      format: 'rag',
      module: 'superadmin-subscriptions-overview',
      document: lines.join('\n'),
      metadata: {
        total: listResponse.total,
        page: listResponse.page,
        limit: listResponse.limit,
        totalMrr: listResponse.summary.totalMrr,
        totalArr: listResponse.summary.totalArr,
        generatedAt: listResponse.generatedAt,
      },
    };
  }
}
