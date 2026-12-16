'use client';

import React from 'react';
import { Shield, Smartphone, Laptop } from 'lucide-react';
import {
  SuperadminLibrariesProfileConfigurationCard as Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCard';
import type { LibraryProfileSessionSummary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema';

interface SuperadminLibrariesProfileDevicesCardProps {
  mfaEnabled?: boolean;
  mfaMethod?: string | null;
  activeSessions?: ReadonlyArray<LibraryProfileSessionSummary>;
  isLoading?: boolean;
}

export default function SuperadminLibrariesProfileDevicesCard({
  mfaEnabled,
  mfaMethod,
  activeSessions = [],
  isLoading = false,
}: SuperadminLibrariesProfileDevicesCardProps) {
  const mfaBadgeText = isLoading
    ? 'Checking'
    : mfaEnabled
      ? 'Enrolled'
      : mfaEnabled === false
        ? 'Not Enrolled'
        : 'Protected';

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-bg border border-border text-success-text shrink-0">
              <Shield size={18} />
            </div>
            <div>
              <CardTitle>Two-Factor Authentication & Devices</CardTitle>
              <CardDescription>Multi-factor authentication status and active database session records.</CardDescription>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text">
            <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
            {mfaBadgeText}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start gap-3.5 p-4 rounded-xl border border-border bg-surface">
            <div className="p-2.5 rounded-lg bg-primary-subtle text-primary-text shrink-0 mt-0.5">
              <Smartphone size={18} />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-text-primary">
                {mfaEnabled ? `Authenticator (${mfaMethod || 'TOTP'})` : 'Multi-Factor Enrollment'}
              </h4>
              <p className="text-xs text-text-secondary">
                {isLoading
                  ? 'Loading MFA enrollment state from identity records...'
                  : mfaEnabled
                    ? `Active ${mfaMethod || 'TOTP'} verification enrolled for superadmin step-up authentication.`
                    : 'No active MFA factor record found in user_mfa_enrollments for this account.'}
              </p>
              <span className="inline-block mt-1 text-xs font-medium text-success-text bg-success-bg px-2 py-0.5 rounded border border-border">
                {mfaEnabled ? 'Primary 2FA Method' : 'Enrollment Recommended'}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3.5 p-4 rounded-xl border border-border bg-surface">
            <div className="p-2.5 rounded-lg bg-primary-subtle text-primary-text shrink-0 mt-0.5">
              <Laptop size={18} />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <h4 className="text-sm font-semibold text-text-primary">
                Active Sessions ({activeSessions.length})
              </h4>
              {isLoading ? (
                <p className="text-xs text-text-secondary">Loading active session telemetry...</p>
              ) : activeSessions.length > 0 ? (
                <ul className="space-y-1.5 pt-1">
                  {activeSessions.map((session) => (
                    <li key={session.id} className="text-xs text-text-secondary truncate">
                      <span className="font-medium text-text-primary">{session.device}</span>
                      {session.browser ? ` • ${session.browser}` : ''}
                      {session.ipAddress ? ` • ${session.ipAddress}` : ''}
                      {session.location ? ` (${session.location})` : ''}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-text-secondary">
                  Authenticated via verified JWT bearer session. No persistent session rows recorded yet.
                </p>
              )}
              <span className="inline-block mt-1 text-xs font-medium text-primary-text bg-primary-subtle px-2 py-0.5 rounded border border-border">
                {activeSessions.length > 0 ? 'Synced from Database' : 'JWT Bearer Session'}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
