// RESPONSIBILITY: Framework-free domain rules/models for subscriptions-active-subscribers (read model).
// FLOW: SuperadminSubscriptionsActiveSubscribersResponseMapper -> superadmin-subscriptions-active-subscribers-read-model.domain.ts

import type {
  SuperadminActiveSubscriberRecord,
  SuperadminActiveSubscribersKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-types/superadmin-subscriptions-active-subscribers-types.js';

export function computeActiveSubscribersKpiSummary(
  records: readonly SuperadminActiveSubscriberRecord[],
): SuperadminActiveSubscribersKpiSummary {
  let paidCount = 0;
  let dueSoonCount = 0;
  let overdueCount = 0;
  let totalMrr = 0;
  let overdueMrr = 0;
  let whatsappReachableCount = 0;

  for (const item of records) {
    const mrr = Number.isFinite(item.mrr) ? item.mrr : 0;
    totalMrr += mrr;

    if (item.status === 'Paid') {
      paidCount += 1;
    } else if (item.status === 'Due Soon') {
      dueSoonCount += 1;
    } else if (item.status === 'Overdue') {
      overdueCount += 1;
      overdueMrr += mrr;
    }

    if (typeof item.phone === 'string' && item.phone.trim().length > 0) {
      whatsappReachableCount += 1;
    }
  }

  return Object.freeze({
    totalSubscribers: records.length,
    paidCount,
    dueSoonCount,
    overdueCount,
    totalMrr: Math.round(totalMrr * 100) / 100,
    overdueMrr: Math.round(overdueMrr * 100) / 100,
    whatsappReachableCount,
  });
}
