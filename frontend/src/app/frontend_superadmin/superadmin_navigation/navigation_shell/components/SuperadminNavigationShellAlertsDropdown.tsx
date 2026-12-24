'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle, AlertTriangle, Zap, RefreshCw } from 'lucide-react';
import { SUPERADMIN_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/config/superadmin_navigation_routes';
import type { NavigationShellAlertPayload } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/schemas/SuperadminNavigationShellSchema';

export type SystemAlert = NavigationShellAlertPayload;

export const DEFAULT_SYSTEM_ALERTS: SystemAlert[] = [];

interface AlertsDropdownProps {
  alerts: SystemAlert[];
  unreadAlertsCount: number;
  isLoading?: boolean;
  errorMessage?: string;
  onRefresh?: () => void;
  onMarkAllRead: () => void;
  onMarkAlertRead: (id: string, link?: string) => void;
  onClose: () => void;
  t: (key: string) => string;
}

export default function SuperadminNavigationShellAlertsDropdown({
  alerts,
  unreadAlertsCount,
  isLoading = false,
  errorMessage = '',
  onRefresh,
  onMarkAllRead,
  onMarkAlertRead,
  onClose,
  t,
}: AlertsDropdownProps) {
  return (
    <div
      id="superadmin-notifications-dropdown"
      role="region"
      aria-label={t('COPY.SAMPLE_SYSTEM_ALERTS_2')}
      className="sa-notif-dropdown"
    >
      {/* Header */}
      <div className="sa-notif-dropdown-header flex items-center justify-between p-3.5 border-b border-border bg-card">
        <div className="flex items-center gap-2">
          <span className="font-bold text-xs uppercase tracking-wider text-text-primary">{t('COPY.PLATFORM_ALERTS')}</span>
          {unreadAlertsCount > 0 ? (
            <span className="rounded-full bg-primary-subtle border border-border px-2 py-0.5 text-xs font-semibold text-primary-text">
              {unreadAlertsCount} {t('COPY.NEW_COUNT_SUFFIX')}
            </span>
          ) : (
            <span className="rounded-full bg-surface border border-border px-2 py-0.5 text-xs font-medium text-text-secondary">
              {t('COPY.ALL_CAUGHT_UP')}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label={t('COPY.REFRESH_NOTIFICATIONS')}
              title={t('COPY.REFRESH_NOTIFICATIONS')}
              className="inline-flex min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 items-center justify-center p-1 rounded text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
              data-testid="superadmin-navigation-header-alerts-refresh"
            >
              <RefreshCw size={12} aria-hidden="true" className={isLoading ? 'motion-safe:animate-spin' : ''} />
            </button>
          )}
          {unreadAlertsCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-text hover:underline motion-safe:transition-colors cursor-pointer"
              data-testid="superadmin-navigation-header-mark-read-9"
            >
              <CheckCircle size={12} aria-hidden="true" />
              {t('COPY.MARK_READ')}
            </button>
          )}
        </div>
      </div>

      {/* Notification Items List */}
      <div className="sa-notif-list max-h-72 overflow-y-auto divide-y divide-border">
        {errorMessage ? (
          <div className="p-4 text-center text-xs text-danger-text" role="alert">
            {errorMessage}
          </div>
        ) : alerts.length === 0 ? (
          <div className="p-6 text-center text-xs text-text-secondary">
            {isLoading ? t('COPY.LOADING_PLATFORM_NOTIFICATIONS') : t('COPY.NO_ACTIVE_NOTIFICATIONS')}
          </div>
        ) : (
          alerts.map((alert) => {
            const Icon = alert.tone === 'success' ? CheckCircle : alert.tone === 'danger' ? AlertTriangle : Zap;
            const toneColors = {
              success: 'text-success-text bg-success-bg border-border',
              danger: 'text-danger-text bg-danger-bg border-border',
              primary: 'text-primary-text bg-primary-subtle border-border',
              warning: 'text-warning-text bg-warning-bg border-border',
            }[alert.tone];

            return (
              <div
                key={alert.id}
                role="button"
                tabIndex={0}
                onClick={() => onMarkAlertRead(alert.id, alert.link)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onMarkAlertRead(alert.id, alert.link);
                  }
                }}
                className={`sa-notif-item p-3.5 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer flex gap-3 text-left ${
                  alert.unread ? 'sa-notif-item--unread bg-primary-subtle' : ''
                }`}
              >
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border mt-0.5 ${toneColors}`}>
                  <Icon size={15} aria-hidden="true" />
                </div>
                <div className="sa-notif-item-content min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <p className={`sa-notif-item-title text-xs font-semibold truncate ${alert.unread ? 'text-text-primary' : 'text-text-secondary'}`}>
                      {alert.title}
                    </p>
                    <span className="sa-notif-item-time text-xs text-text-secondary shrink-0 font-mono">
                      {alert.time}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">
                    {alert.description}
                  </p>
                </div>
                {alert.unread && (
                  <div className="sa-notif-unread-dot self-center">
                    <span className="inline-block h-2 w-2 rounded-full bg-primary motion-safe:animate-pulse" />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="sa-notif-dropdown-footer p-3 border-t border-border bg-surface flex items-center justify-between">
        <Link
          href={SUPERADMIN_NAVIGATION_ROUTES.audit_logs}
          onClick={onClose}
          className="sa-panel-view-all w-full text-center text-xs font-semibold text-primary-text hover:underline py-1 motion-safe:transition-colors"
          data-testid="superadmin-navigation-header-view-logs-10"
        >
          {t('COPY.VIEW_ALL_LOGS')} →
        </Link>
      </div>
    </div>
  );
}
