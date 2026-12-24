'use client';
/** Responsibility: Superadmin Dashboard Critical Alerts; surfaces payment failures, expiring subscriptions, failed logins, and background job anomalies. */
import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CreditCard,
  CalendarClock,
  ShieldAlert,
  ServerCrash,
  ArrowUpRight,
  ExternalLink,
  RotateCw,
} from 'lucide-react';
import type { SuperadminDashboardPlatformAlert } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';

interface SuperadminDashboardOverviewCriticalAlertsProps {
  alerts: SuperadminDashboardPlatformAlert[];
}

type AlertFilter = 'all' | 'payment_failure' | 'subscription_expiring' | 'failed_login' | 'job_failure';

export default function SuperadminDashboardOverviewCriticalAlerts({
  alerts,
}: SuperadminDashboardOverviewCriticalAlertsProps) {
  const [activeFilter, setActiveFilter] = useState<AlertFilter>('all');

  const filteredAlerts = alerts.filter((alert) => {
    if (activeFilter === 'all') return true;
    return alert.type === activeFilter;
  });

  const getAlertIcon = (type: SuperadminDashboardPlatformAlert['type']) => {
    switch (type) {
      case 'payment_failure':
        return <CreditCard size={16} className="text-danger-text" />;
      case 'subscription_expiring':
        return <CalendarClock size={16} className="text-warning-text" />;
      case 'failed_login':
        return <ShieldAlert size={16} className="text-danger-text" />;
      case 'job_failure':
        return <ServerCrash size={16} className="text-warning-text" />;
    }
  };

  const getSeverityBadge = (severity: SuperadminDashboardPlatformAlert['severity']) => {
    switch (severity) {
      case 'critical':
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-danger-bg text-danger-text border border-border">
            CRITICAL
          </span>
        );
      case 'high':
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-warning-bg text-warning-text border border-border">
            HIGH
          </span>
        );
      case 'warning':
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-warning-bg text-warning-text border border-border">
            WARNING
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text border border-border">
            INFO
          </span>
        );
    }
  };

  return (
    <section
      aria-label="Platform Alerts & Operational Health"
      className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-card"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-danger-bg border border-border text-danger-text motion-safe:animate-pulse">
            <AlertTriangle size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 flex-wrap">
              <span>Critical Operational Alerts</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-danger-bg text-danger-text border border-border">
                {alerts.length} Action Items
              </span>
            </h3>
            <p className="text-xs text-text-secondary">Payment bounce, subscription expirations, failed logins, and job queues</p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter alerts by type">
          <button
            type="button"
            aria-pressed={activeFilter === 'all'}
            onClick={() => setActiveFilter('all')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all ${
              activeFilter === 'all'
                ? 'bg-danger text-on-danger shadow-sm'
                : 'bg-surface text-text-secondary hover:text-text-primary border border-border'
            }`}
          >
            All ({alerts.length})
          </button>
          <button
            type="button"
            aria-pressed={activeFilter === 'payment_failure'}
            onClick={() => setActiveFilter('payment_failure')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all ${
              activeFilter === 'payment_failure'
                ? 'bg-danger text-on-danger shadow-sm'
                : 'bg-surface text-text-secondary hover:text-text-primary border border-border'
            }`}
          >
            Payment Failures
          </button>
          <button
            type="button"
            aria-pressed={activeFilter === 'subscription_expiring'}
            onClick={() => setActiveFilter('subscription_expiring')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all ${
              activeFilter === 'subscription_expiring'
                ? 'bg-warning text-on-warning shadow-sm'
                : 'bg-surface text-text-secondary hover:text-text-primary border border-border'
            }`}
          >
            Expiring Subscriptions
          </button>
          <button
            type="button"
            aria-pressed={activeFilter === 'failed_login'}
            onClick={() => setActiveFilter('failed_login')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all ${
              activeFilter === 'failed_login'
                ? 'bg-danger text-on-danger shadow-sm'
                : 'bg-surface text-text-secondary hover:text-text-primary border border-border'
            }`}
          >
            Failed Logins
          </button>
          <button
            type="button"
            aria-pressed={activeFilter === 'job_failure'}
            onClick={() => setActiveFilter('job_failure')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all ${
              activeFilter === 'job_failure'
                ? 'bg-warning text-on-warning shadow-sm'
                : 'bg-surface text-text-secondary hover:text-text-primary border border-border'
            }`}
          >
            Job Failures ({alerts.filter((a) => a.type === 'job_failure').length})
          </button>
        </div>
      </div>

      {/* Alert Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mt-4">
        {filteredAlerts.length === 0 ? (
          <div className="md:col-span-2 p-5 rounded-xl border border-border bg-surface text-center text-xs text-text-secondary">
            No critical operational alerts for this selection.
          </div>
        ) : filteredAlerts.map((alert) => (
          <div
            key={alert.id}
            className="group p-4 rounded-xl border border-border bg-surface hover:bg-surface-hover hover:border-border-focus motion-safe:transition-all flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-card border border-border">
                    {getAlertIcon(alert.type)}
                  </div>
                  <h4 className="text-xs font-bold text-text-primary group-hover:text-danger-text motion-safe:transition-colors">
                    {alert.title}
                  </h4>
                </div>
                {getSeverityBadge(alert.severity)}
              </div>

              <p className="text-xs text-text-secondary leading-relaxed pl-8">
                {alert.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border text-xs">
              <div className="flex items-center gap-2 text-text-secondary text-xs">
                {alert.amount && <span className="font-semibold text-danger-text">{alert.amount}</span>}
                {alert.amount && <span>•</span>}
                <span>{alert.timestamp}</span>
              </div>

              {alert.actionHref && (
                <Link
                  href={alert.actionHref}
                  className="inline-flex min-h-11 items-center gap-1 font-bold text-xs text-danger-text hover:text-on-danger bg-danger-bg hover:bg-danger px-3.5 py-2 rounded-lg motion-safe:transition-all"
                >
                  <span>{alert.actionLabel || 'Investigate'}</span>
                  <ArrowUpRight size={13} />
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
