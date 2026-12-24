'use client';
// RESPONSIBILITY: Display 4 key overview metrics for notification dispatches, success rate, failures, and automated triggers with Cyber-Luxury styling.
// FLOW: Overview -> OverviewKpis -> display.

import { AlertCircle, CheckCircle2, Radio, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { NotificationUsageAnalytics } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';

interface OverviewKpisProps {
  usage?: NotificationUsageAnalytics | null;
  failedCount: number;
}

export function SuperadminCommunicationNotificationCenterOverviewKpis({
  usage,
  failedCount,
}: OverviewKpisProps) {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Monthly Dispatched */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            {t('KPI_DISPATCHED')}
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-info-bg border-border text-info-text">
            <Radio size={18} strokeWidth={2.3} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-black tracking-tight tabular-nums text-info-text">
            {(usage?.totalDispatched ?? 0).toLocaleString()}
          </p>
          <span className="inline-flex items-center text-xs font-semibold text-info-text bg-info-bg border border-border px-2.5 py-0.5 rounded-full">
            {t('KPI_CHANNELS_BADGE')}
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-success-text bg-success-bg border-border">
            <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
            {t('KPI_PERIOD_LIVE', { period: usage?.period ?? t('KPI_CURRENT_CYCLE') })}
          </span>
        </div>
      </div>

      {/* 2. Delivery Success Rate */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-success-text">
            {t('KPI_DELIVERY_RATE')}
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-success-bg border-border text-success-text">
            <CheckCircle2 size={18} strokeWidth={2.3} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-black tracking-tight tabular-nums text-success-text">
            {usage?.overallDeliveryRate ?? 0}%
          </p>
          {(() => {
            const dispatched = usage?.totalDispatched ?? 0;
            const rate = usage?.overallDeliveryRate ?? 0;
            const isHealthy = dispatched > 0 && rate >= 95;
            const isDegraded = dispatched > 0 && rate < 95;
            const cls = isHealthy
              ? 'text-success-text bg-success-bg'
              : isDegraded
                ? 'text-warning-text bg-warning-bg'
                : 'text-text-secondary bg-surface';
            const label = isHealthy
              ? t('KPI_SLA_BADGE')
              : isDegraded
                ? t('KPI_NEEDS_ATTENTION')
                : t('KPI_SLA_NO_DATA');
            return (
              <span className={`inline-flex items-center text-xs font-semibold border border-border px-2.5 py-0.5 rounded-full ${cls}`}>
                {label}
              </span>
            );
          })()}
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-success-text bg-success-bg border-border tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
            {t('KPI_DELIVERED_SUB', { count: (usage?.totalDelivered ?? 0).toLocaleString() })}
          </span>
        </div>
      </div>

      {/* 3. Failures & Bounces */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-danger-text">
            {t('KPI_FAILURES')}
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-danger-bg border-border text-danger-text">
            <AlertCircle size={18} strokeWidth={2.3} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-black tracking-tight tabular-nums text-danger-text">
            {failedCount}
          </p>
          <span
            className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full border border-border ${
              failedCount > 0
                ? 'bg-danger-bg text-danger-text'
                : 'bg-success-bg text-success-text'
            }`}
          >
            {failedCount > 0 ? t('KPI_NEEDS_ATTENTION') : t('KPI_ZERO_ERRORS')}
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-danger-text bg-danger-bg border-border">
            <span className={`w-1.5 h-1.5 rounded-full ${failedCount > 0 ? 'bg-danger motion-safe:animate-pulse' : 'bg-success'}`} aria-hidden="true" />
            {t('KPI_RETRY_ENABLED')}
          </span>
        </div>
      </div>

      {/* 4. Automated Triggers */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-text">
            {t('KPI_POLICIES')}
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-purple-bg border-border text-purple-text">
            <Zap size={18} strokeWidth={2.3} aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-black tracking-tight tabular-nums text-purple-text">
            {usage?.activeAutomatedTriggersCount ?? 0}
          </p>
          <span className="inline-flex items-center text-xs font-semibold text-purple-text bg-purple-bg border border-border px-2.5 py-0.5 rounded-full">
            {t('KPI_ALL_ACTIVE')}
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-purple-text bg-purple-bg border-border">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
            {t('KPI_TRIGGERS_SUB')}
          </span>
        </div>
      </div>
    </div>
  );
}
