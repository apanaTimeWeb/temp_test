'use client';

import { Building2,KeyRound,MonitorSmartphone,ShieldAlert,ShieldCheck,User } from 'lucide-react';
import type { ManagerActiveSession, ManagerProfileInfo, ManagerTwoFactorConfig } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';

interface ManagerSettingsSecurityHeaderProps {
  profile: ManagerProfileInfo;
  twoFactor: ManagerTwoFactorConfig;
  activeSessions: ManagerActiveSession[];
}

export function ManagerSettingsSecurityHeader({
  profile,
  twoFactor,
  activeSessions,
}: ManagerSettingsSecurityHeaderProps) {
  return (
    <div className="mgr-sec-hero-surface rounded-xl border p-4 sm:p-5 shadow-lg relative overflow-hidden">
      <div className="absolute -top-16 -right-16 w-48 h-48 bg-primary-subtle rounded-full blur-2xl pointer-events-none" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-primary-subtle border border-primary text-text-primary flex items-center justify-center shrink-0 shadow-md">
            <User size={22} />
          </div>

          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-text-primary">
                {profile.name || 'Manager'}
              </h1>
              <span className="rounded-full bg-primary-subtle border border-primary px-2.5 py-0.5 text-micro font-semibold text-text-primary">
                {profile.role}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
              <span className="inline-flex items-center gap-1 text-text-primary">
                <Building2 className="h-3.5 w-3.5 text-text-primary" />
                {profile.branchName}
                <span className="rounded bg-primary-subtle px-1.5 py-0.2 font-mono text-micro text-text-primary">
                  {profile.branchCode}
                </span>
              </span>
              <span>•</span>
              <span className="font-mono text-micro text-text-secondary">{profile.email}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
              twoFactor.enabled
                ? 'border-success bg-success-bg text-success'
                : 'border-warning bg-warning-bg text-warning'
            }`}
          >
            {twoFactor.enabled ? (
              <ShieldCheck className="h-3.5 w-3.5 text-success" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5 text-warning" />
            )}
            <span>{twoFactor.enabled ? '2FA Active' : '2FA Off'}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-medium text-text-primary">
            <MonitorSmartphone className="h-3.5 w-3.5 text-text-primary" />
            <span>{activeSessions.length} Devices Online</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-medium text-text-secondary">
            <KeyRound className="h-3.5 w-3.5 text-text-secondary" />
            <span>Pass changed {profile.lastPasswordChanged || '—'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
