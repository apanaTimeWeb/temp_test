// RESPONSIBILITY: Pure PII-safe mapping for subscriptions-active-subscribers (rag); no I/O, no framework state (Rule 89).
// FLOW: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService -> SuperadminSubscriptionsActiveSubscribersRagMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-dto/superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.js';

export interface SuperadminSubscriptionsActiveSubscribersRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-subscriptions-active-subscribers';
  readonly document: string;
  readonly metadata: {
    readonly total: number;
    readonly page: number;
    readonly limit: number;
    readonly overdueCount: number;
    readonly overdueMrr: number;
    readonly generatedAt: string;
  };
}

function maskContactForRag(contact?: string): string {
  const trimmed = contact?.trim() ?? '';
  if (!trimmed) return 'N/A';
  const atIndex = trimmed.indexOf('@');
  if (atIndex > 0) {
    const domain = trimmed.slice(atIndex + 1);
    return `${trimmed[0]}***@${domain}`;
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 6) {
    return `***${digits.slice(-4)}`;
  }
  return trimmed.length <= 2 ? '***' : `${trimmed.slice(0, 2)}***`;
}

@Injectable()
export class SuperadminSubscriptionsActiveSubscribersRagMapper {
  toRagDocument(
    response: SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto,
  ): SuperadminSubscriptionsActiveSubscribersRagDocument {
    const lines: string[] = [
      '# Superadmin Active Subscribers Directory',
      `- Total: ${response.summary.totalSubscribers} | Paid: ${response.summary.paidCount} | Due Soon: ${response.summary.dueSoonCount} | Overdue: ${response.summary.overdueCount}`,
      `- Total MRR: ${response.summary.totalMrr} | Overdue MRR: ${response.summary.overdueMrr} | WhatsApp Reachable: ${response.summary.whatsappReachableCount}`,
      '',
      '## Subscribers',
    ];

    for (const item of response.items) {
      const contactPresence = item.phone?.trim() ? 'phone:yes' : 'phone:no';
      lines.push(
        `- [${item.id}] ${item.tenant} | Plan: ${item.plan} (${item.cycle}) | MRR: ${item.mrr} | Payment Status: ${item.status} | Contact: ${maskContactForRag(item.billingContact)} (${contactPresence})`,
      );
    }

    return {
      format: 'rag',
      module: 'superadmin-subscriptions-active-subscribers',
      document: lines.join('\n'),
      metadata: {
        total: response.total,
        page: response.page,
        limit: response.limit,
        overdueCount: response.summary.overdueCount,
        overdueMrr: response.summary.overdueMrr,
        generatedAt: response.generatedAt,
      },
    };
  }
}
