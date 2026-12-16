'use client';

import { CheckCircle, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersFormatters';
import type { ActiveSubscribersSummaryDto } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/schemas/SuperadminSubscriptionsActiveSubscribersSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';

export interface SuperadminSubscriptionsActiveSubscribersKpisProps {
  subs: readonly SuperadminSubscriptionRecord[];
  summary?: ActiveSubscribersSummaryDto;
  locale: string;
}

export function SuperadminSubscriptionsActiveSubscribersKpis({
  subs,
  summary,
  locale,
}: SuperadminSubscriptionsActiveSubscribersKpisProps) {
  const totalCount = summary?.totalSubscribers ?? subs.length;
  const totalMrr = summary?.totalMrr ?? subs.reduce((acc, row) => acc + (typeof row.mrr === 'number' ? row.mrr : 0), 0);
  const paidCount = summary?.paidCount ?? subs.filter((row) => row.status === 'Paid').length;
  const dueCount = summary?.dueSoonCount ?? subs.filter((row) => row.status === 'Due Soon').length;
  const overdueCount = summary?.overdueCount ?? subs.filter((row) => row.status === 'Overdue').length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* KPI 1 */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-success-text">Active Pipeline MRR</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-success bg-success-bg text-success-text">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">
          {formatSuperadminSubscriptionsMajorPreviewCurrency(totalMrr, 'INR', locale)}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text border border-success">
            Recurring Active
          </span>
          <span className="text-xs text-text-secondary">100% Verified</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-82 bg-success" />
        </div>
      </div>

      {/* KPI 2 */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-text">Paid Subscribers</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
            <CheckCircle className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">
          {paidCount}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-text border border-border">
            {Math.round((paidCount / Math.max(1, totalCount)) * 100)}% Current
          </span>
          <span className="text-xs text-text-secondary">Healthy</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-75 bg-primary" />
        </div>
      </div>

      {/* KPI 3 */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-warning-text">Due Soon</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-warning bg-warning-bg text-warning-text">
            <Clock className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">
          {dueCount}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-warning-bg px-2 py-0.5 text-xs font-medium text-warning-text border border-warning">
            Payment Pending
          </span>
          <span className="text-xs text-text-secondary">7 Days</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-30 bg-warning" />
        </div>
      </div>

      {/* KPI 4 */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-danger-text">Overdue / Suspended</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-danger bg-danger-bg text-danger-text">
            <AlertCircle className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">
          {overdueCount}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger-text border border-danger">
            Action Required
          </span>
          <span className="text-xs text-text-secondary">Grace Expired</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-15 bg-danger" />
        </div>
      </div>
    </div>
  );
}
export default SuperadminSubscriptionsActiveSubscribersKpis;
