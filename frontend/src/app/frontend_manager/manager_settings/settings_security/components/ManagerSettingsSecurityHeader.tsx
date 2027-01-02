'use client';

import type { ManagerActiveSession, ManagerProfileInfo, ManagerTwoFactorConfig } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { Building2, KeyRound, MonitorSmartphone, ShieldAlert, ShieldCheck, User } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerSettingsSecurityHeaderProps {
  profile: ManagerProfileInfo;
  twoFactor: ManagerTwoFactorConfig;
  orgMfaRequired?: boolean;
  activeSessions: ManagerActiveSession[];
  activeSessionsTotal?: number;
}

/** Hero security summary card using h2 so the page retains a single h1 landmark. */
export function ManagerSettingsSecurityHeader({
  profile,
  twoFactor,
  orgMfaRequired = false,
  activeSessions,
  activeSessionsTotal,
}: ManagerSettingsSecurityHeaderProps) {
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const displaySessionsCount =
    activeSessionsTotal !== undefined && activeSessionsTotal > activeSessions.length
      ? activeSessionsTotal
      : activeSessions.length;

  return (
    <div data-testid="manager_settings_security-header" className="mgr-sec-hero-surface rounded-xl border p-4 sm:p-5 shadow-lg relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-primary-subtle border border-primary text-text-primary flex items-center justify-center shrink-0 shadow-md">
            <User size={22} />
          </div>

          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-text-primary truncate">
                {profile.name || '—'}
              </h2>
              <span className="rounded-full bg-primary-subtle border border-primary px-2.5 py-0.5 text-xs font-semibold text-text-primary">
                {profile.role || '—'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
              <span className="inline-flex items-center gap-1 text-text-primary">
                <Building2 className="h-3.5 w-3.5 text-text-primary" />
                {profile.branchName || '—'}
                {profile.branchCode ? (
                  <span className="rounded bg-primary-subtle px-1.5 py-0.5 font-mono text-xs text-text-primary">
                    {profile.branchCode}
                  </span>
                ) : null}
              </span>
              {profile.email ? (
                <>
                  <span className="hidden sm:inline" aria-hidden="true">•</span>
                  <span className="font-mono text-xs text-text-secondary break-all sm:break-normal">{profile.email}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${twoFactor.enabled ? 'border-success bg-success-bg text-success-text' : 'border-warning bg-warning-bg text-warning-text'}`}>
            {twoFactor.enabled ? <ShieldCheck className="h-3.5 w-3.5 text-success-text" /> : <ShieldAlert className="h-3.5 w-3.5 text-warning-text" />}
            <span>{twoFactor.enabled ? tUi('badge_2fa_active') : tUi('badge_2fa_off')}</span>
          </div>

          {orgMfaRequired ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-info bg-info-bg px-2.5 py-1.5 text-xs font-semibold text-info-text">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{tUi('org_mfa_policy_required')}</span>
            </div>
          ) : null}

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-medium text-text-primary">
            <MonitorSmartphone className="h-3.5 w-3.5 text-text-primary" />
            <span>{displaySessionsCount} {displaySessionsCount === 1 ? tUi('session_count_badge_one') : tUi('sessions_count_badge')}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-medium text-text-secondary">
            <KeyRound className="h-3.5 w-3.5 text-text-secondary" />
            <span>{tUi('last_password_change')}: {profile.lastPasswordChanged || '—'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
