'use client';

import type {
  ManagerSecurityAlertItem,
  ManagerSecurityPolicyInfo,
} from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { displayValue } from '@/lib/display_value';
import { AlertTriangle, Clock, Globe, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerSettingsSecurityPolicyAlertsCardProps {
  policy: ManagerSecurityPolicyInfo | null;
  recentAlerts: ManagerSecurityAlertItem[];
}

function getAlertToneClasses(severity?: string): string {
  const upper = (severity ?? '').trim().toUpperCase();
  if (upper === 'CRITICAL' || upper === 'HIGH') {
    return 'border-danger bg-danger-bg text-danger-text';
  }
  if (upper === 'MEDIUM' || upper === 'WARN' || upper === 'WARNING') {
    return 'border-warning bg-warning-bg text-warning-text';
  }
  return 'border-info bg-info-bg text-info-text';
}

/** Read-only card surfacing organization security policy limits and recent security fraud alerts. */
export function ManagerSettingsSecurityPolicyAlertsCard({
  policy,
  recentAlerts,
}: ManagerSettingsSecurityPolicyAlertsCardProps) {
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const allowlist = policy?.ipAllowlist ?? [];

  return (
    <section
      data-testid="manager_settings_security-policy-alerts-card"
      aria-labelledby="manager-security-policy-alerts-heading"
      className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-text-primary shrink-0" aria-hidden="true" />
          <h2 id="manager-security-policy-alerts-heading" className="text-sm font-bold text-text-primary">
            {tUi('org_policy_alerts_heading')}
          </h2>
        </div>
        <span className="text-xs text-text-secondary">{tUi('org_policy_readonly_badge')}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
            <Clock size={13} aria-hidden="true" />
            <span>{tUi('policy_session_timeout_label')}</span>
          </div>
          <p data-testid="manager_settings_security-policy-timeout" className="text-sm font-bold text-text-primary">
            {policy ? tUi('policy_minutes_value', { minutes: policy.sessionTimeoutMinutes }) : '—'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
            <AlertTriangle size={13} aria-hidden="true" />
            <span>{tUi('policy_max_failed_label')}</span>
          </div>
          <p data-testid="manager_settings_security-policy-max-failed" className="text-sm font-bold text-text-primary">
            {policy ? tUi('policy_attempts_value', { count: policy.maxFailedAttempts }) : '—'}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
            <Globe size={13} aria-hidden="true" />
            <span>{tUi('policy_ip_allowlist_label')}</span>
          </div>
          <p data-testid="manager_settings_security-policy-allowlist" className="text-xs font-semibold text-text-primary break-words">
            {!policy ? '—' : allowlist.length === 0 ? tUi('policy_ip_allowlist_any') : allowlist.join(', ')}
          </p>
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
            <ShieldAlert size={13} aria-hidden="true" />
            <span>{tUi('recent_alerts_heading')}</span>
          </h3>
          <span className="text-xs font-semibold text-text-secondary">
            {tUi('recent_alerts_count', { count: recentAlerts.length })}
          </span>
        </div>

        {recentAlerts.length === 0 ? (
          <div
            data-testid="manager_settings_security-recent-alerts-empty"
            className="rounded-xl border border-dashed border-border bg-surface p-3 text-xs text-text-secondary"
          >
            {tUi('recent_alerts_empty')}
          </div>
        ) : (
          <ul data-testid="manager_settings_security-recent-alerts-list" className="space-y-2">
            {recentAlerts.map((alert) => {
              const toneCls = getAlertToneClasses(alert.severity);
              return (
                <li
                  key={alert.id}
                  className="rounded-xl border border-border bg-surface p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border ${toneCls}`}>
                        {displayValue(alert.severity ?? 'INFO')}
                      </span>
                      <span className="text-xs font-bold text-text-primary truncate">
                        {displayValue(alert.actionTitle ?? alert.entityType)}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary truncate">
                      {tUi('recent_alert_meta', {
                        target: displayValue(alert.targetEntity),
                        actor: displayValue(alert.managerName),
                        ip: displayValue(alert.ipAddress),
                      })}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-text-secondary shrink-0">
                    {displayValue(alert.createdAt)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
