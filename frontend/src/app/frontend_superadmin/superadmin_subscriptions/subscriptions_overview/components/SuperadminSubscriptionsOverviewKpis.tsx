'use client';

import { TrendingUp, CheckCircle, Clock, AlertTriangle, ShieldCheck } from 'lucide-react';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewFormatters';
import type { SubscriptionOverviewSummaryDto } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';

interface SuperadminSubscriptionsOverviewKpisProps {
  subscribers: SuperadminSubscriptionRecord[];
  summary?: SubscriptionOverviewSummaryDto;
  locale: string;
}

export default function SuperadminSubscriptionsOverviewKpis({
  subscribers,
  summary,
  locale,
}: SuperadminSubscriptionsOverviewKpisProps) {
  const totalCount = summary?.totalSubscriptions ?? subscribers.length;
  const totalMrr = summary?.totalMrr ?? subscribers.reduce((acc, row) => acc + (typeof row.mrr === 'number' ? row.mrr : 0), 0);
  const activeCount = summary?.activeCount ?? subscribers.filter((r) => r.status === 'Active' || r.status === 'Paid').length;
  const graceCount =
    summary !== undefined
      ? summary.gracePeriodCount + summary.pastDueCount + summary.trialCount
      : subscribers.filter((r) => r.status === 'Grace Period' || r.status === 'Due Soon' || r.status === 'Past Due').length;
  const suspendedCount =
    summary !== undefined
      ? summary.suspendedCount + summary.cancelledOrExpiredCount
      : subscribers.filter((r) => r.status === 'Suspended' || r.status === 'Cancelled' || r.status === 'Expired').length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* KPI 1: Total MRR */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-success-text">Total Monthly MRR</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">
          {formatSuperadminSubscriptionsMajorPreviewCurrency(totalMrr, 'INR', locale)}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text border border-border">
            Active Billing
          </span>
          <span className="text-xs text-text-secondary">Recurring SaaS</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-88 bg-success" />
        </div>
      </div>

      {/* KPI 2: Active Good Standing */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-text">Active Paid Tenants</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
            <CheckCircle className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{activeCount}</div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-text border border-border">
            {Math.round((activeCount / Math.max(1, totalCount)) * 100)}% Good Standing
          </span>
          <span className="text-xs text-text-secondary">Operational</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-75 bg-primary" />
        </div>
      </div>

      {/* KPI 3: Grace Period / Due Soon */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-warning-text">Grace Period / Due</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-warning-bg text-warning-text">
            <Clock className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{graceCount}</div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-warning-bg px-2 py-0.5 text-xs font-medium text-warning-text border border-border">
            7-Day Safety Buffer
          </span>
          <span className="text-xs text-text-secondary">No Data Loss</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-40 bg-warning" />
        </div>
      </div>

      {/* KPI 4: Restricted / Suspended */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-danger-text">Restricted / Suspended</span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-danger-bg text-danger-text">
            <AlertTriangle className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 text-2xl sm:text-3xl font-black text-text-primary">{suspendedCount}</div>
        <div className="mt-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-md bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger-text border border-border">
            <ShieldCheck size={11} className="text-success-text inline" /> Read-Only Retained
          </span>
          <span className="text-xs text-text-secondary">Export Allowed</span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface">
          <div className="h-full sa-w-25 bg-danger" />
        </div>
      </div>
    </div>
  );
}
