'use client';
// RESPONSIBILITY: Display 4 key overview metrics for notification dispatches, success rate, failures, and automated triggers with Cyber-Luxury styling.
// FLOW: Overview -> OverviewKpis -> display.

import { AlertCircle, CheckCircle2, Radio, Zap } from 'lucide-react';
import type { NotificationUsageAnalytics } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';

interface OverviewKpisProps {
  usage?: NotificationUsageAnalytics | null;
  failedCount: number;
}

export function SuperadminCommunicationNotificationCenterOverviewKpis({
  usage,
  failedCount,
}: OverviewKpisProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Monthly Dispatched */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            Monthly Dispatched
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-info-bg border-border text-info-text">
            <Radio size={18} strokeWidth={2.3} />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-black tracking-tight text-info-text">
            {(usage?.totalDispatched ?? 0).toLocaleString()}
          </p>
          <span className="inline-flex items-center text-xs font-semibold text-info-text bg-info-bg border border-border px-2.5 py-0.5 rounded-full">
            3 Channels
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-success-text bg-success-bg border-border">
            <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" />
            {usage?.period ?? 'Current Cycle'} • Live PG Volume
          </span>
        </div>
      </div>

      {/* 2. Delivery Success Rate */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-success-text">
            Delivery Success Rate
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-success-bg border-border text-success-text">
            <CheckCircle2 size={18} strokeWidth={2.3} />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-black tracking-tight text-success-text">
            {usage?.overallDeliveryRate ?? 0}%
          </p>
          <span className="inline-flex items-center text-xs font-semibold text-success-text bg-success-bg border border-border px-2.5 py-0.5 rounded-full">
            SLA Compliant
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-success-text bg-success-bg border-border">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            {(usage?.totalDelivered ?? 0).toLocaleString()} delivered
          </span>
        </div>
      </div>

      {/* 3. Failures & Bounces */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-danger-text">
            Failures & Bounces
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-danger-bg border-border text-danger-text">
            <AlertCircle size={18} strokeWidth={2.3} />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-black tracking-tight text-danger-text">
            {failedCount}
          </p>
          <span
            className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full border border-border ${
              failedCount > 0
                ? 'bg-danger-bg text-danger-text'
                : 'bg-success-bg text-success-text'
            }`}
          >
            {failedCount > 0 ? 'Needs Attention' : 'Zero Errors'}
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-danger-text bg-danger-bg border-border">
            <span className={`w-1.5 h-1.5 rounded-full ${failedCount > 0 ? 'bg-danger motion-safe:animate-pulse' : 'bg-success'}`} />
            1-Click Retry Enabled
          </span>
        </div>
      </div>

      {/* 4. Automated Triggers */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-text">
            Automated Policies
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 bg-purple-bg border-border text-purple-text">
            <Zap size={18} strokeWidth={2.3} />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-3xl font-black tracking-tight text-purple-text">
            {usage?.activeAutomatedTriggersCount ?? 0}
          </p>
          <span className="inline-flex items-center text-xs font-semibold text-purple-text bg-purple-bg border border-border px-2.5 py-0.5 rounded-full">
            All Active
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-purple-text bg-purple-bg border-border">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            Invites, Renewals & Outages
          </span>
        </div>
      </div>
    </div>
  );
}
