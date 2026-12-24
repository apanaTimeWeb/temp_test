'use client';

import React from 'react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { AlertTriangle, ArrowUpRight, Laptop, Shield, Smartphone } from 'lucide-react';
import {
  SuperadminLibrariesProfileConfigurationCard as Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationCard';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_ROUTES } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/config/superadmin_libraries_profile_configuration.url_config';
import { useSuperadminLibrariesProfileConfigurationConfirm } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/hooks/useSuperadminLibrariesProfileConfigurationConfirm';
import type { LibraryProfileSessionSummary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema';

interface SuperadminLibrariesProfileDevicesCardProps {
  tCopy: (key: string, values?: Record<string, string | number>) => string;
  mfaEnabled?: boolean;
  mfaMethod?: string | null;
  activeSessions?: ReadonlyArray<LibraryProfileSessionSummary>;
  activeSessionsTotal?: number;
  isLoading?: boolean;
  revokingSessionId?: string | null;
  onRevokeSession?: (sessionId: string) => void;
}

function formatSessionDevice(device: string, tCopy: (key: string) => string): string {
  return device === 'web-public-auth' ? tCopy('COPY.PROFILE_SESSION_WEB_BROWSER') : device;
}

function formatLastSeen(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : formatDistanceToNow(date, { addSuffix: true });
}

export default function SuperadminLibrariesProfileDevicesCard({
  tCopy,
  mfaEnabled,
  mfaMethod,
  activeSessions = [],
  activeSessionsTotal,
  isLoading = false,
  revokingSessionId = null,
  onRevokeSession,
}: SuperadminLibrariesProfileDevicesCardProps) {
  const confirmAction = useSuperadminLibrariesProfileConfigurationConfirm();
  const methodLabel = mfaMethod || 'TOTP';
  const totalCount = activeSessionsTotal ?? activeSessions.length;
  const urls = SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_ROUTES.SUPERADMIN_SYSTEM_PROFILE_URLS;
  const isMfaActive = !isLoading && mfaEnabled === true;
  const isMfaUnenrolled = !isLoading && mfaEnabled === false;

  const mfaBadgeText = isLoading
    ? tCopy('COPY.PROFILE_DEVICES_CHECKING')
    : mfaEnabled
      ? tCopy('COPY.PROFILE_DEVICES_ENROLLED')
      : mfaEnabled === false
        ? tCopy('COPY.PROFILE_MFA_NOT_ENROLLED')
        : tCopy('COPY.PROFILE_DEVICES_PROTECTED');

  const statusTone = isMfaActive
    ? 'bg-success-bg text-success-text'
    : isMfaUnenrolled
      ? 'bg-warning-bg text-warning-text'
      : 'bg-surface text-text-secondary';

  const handleRevokeClick = async (session: LibraryProfileSessionSummary) => {
    if (!onRevokeSession) return;
    const confirmed = await confirmAction(tCopy('COPY.PROFILE_SESSION_REVOKE_CONFIRM'), {
      title: tCopy('COPY.PROFILE_SESSION_REVOKE_TITLE'),
      confirmLabel: tCopy('COPY.PROFILE_SESSION_REVOKE_BTN'),
      cancelLabel: tCopy('COPY.CONFIRM_DIALOG_CANCEL'),
      destructive: true,
    });
    if (confirmed) onRevokeSession(session.id);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl border border-border shrink-0 ${statusTone}`}>
              {isMfaUnenrolled ? <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" /> : <Shield size={18} strokeWidth={2} aria-hidden="true" />}
            </div>
            <div>
              <CardTitle>{tCopy('COPY.PROFILE_DEVICES_TITLE')}</CardTitle>
              <CardDescription>{tCopy('COPY.PROFILE_DEVICES_DESC')}</CardDescription>
            </div>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-semibold ${statusTone}`}>
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isMfaActive ? 'bg-success motion-safe:animate-pulse' : isMfaUnenrolled ? 'bg-warning' : 'bg-text-secondary'
              }`}
              aria-hidden="true"
            />
            {mfaBadgeText}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start gap-3.5 p-4 rounded-xl border border-border bg-surface">
            <div className={`p-2.5 rounded-lg shrink-0 mt-0.5 ${isMfaUnenrolled ? 'bg-warning-bg text-warning-text' : 'bg-primary-subtle text-primary-text'}`}>
              <Smartphone size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="space-y-1.5 min-w-0 flex-1">
              <h4 className="text-sm font-semibold text-text-primary">
                {mfaEnabled
                  ? tCopy('COPY.PROFILE_DEVICES_MFA_TITLE', { method: methodLabel })
                  : tCopy('COPY.PROFILE_DEVICES_MFA_ENROLL_TITLE')}
              </h4>
              <p className="text-xs text-text-secondary">
                {isLoading
                  ? tCopy('COPY.PROFILE_DEVICES_MFA_LOADING')
                  : mfaEnabled
                    ? tCopy('COPY.PROFILE_DEVICES_MFA_ACTIVE_DESC', { method: methodLabel })
                    : tCopy('COPY.PROFILE_DEVICES_MFA_EMPTY_DESC')}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded border border-border ${isMfaActive ? 'text-success-text bg-success-bg' : 'text-warning-text bg-warning-bg'}`}>
                  {mfaEnabled ? tCopy('COPY.PROFILE_DEVICES_MFA_PRIMARY') : tCopy('COPY.PROFILE_DEVICES_MFA_RECOMMENDED')}
                </span>
                <Link
                  href={urls.SECURITY_MFA}
                  className="inline-flex min-h-11 sm:min-h-9 items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-primary-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <span>{tCopy('COPY.PROFILE_MANAGE_2FA_POLICY')}</span>
                  <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3.5 p-4 rounded-xl border border-border bg-surface">
            <div className="p-2.5 rounded-lg bg-primary-subtle text-primary-text shrink-0 mt-0.5">
              <Laptop size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-text-primary">
                  {tCopy('COPY.PROFILE_DEVICES_SESSIONS_TITLE', { count: totalCount })}
                </h4>
                <Link
                  href={urls.ACTIVE_SESSIONS}
                  className="inline-flex min-h-11 sm:min-h-9 items-center gap-1 text-xs font-semibold text-info-text hover:underline"
                >
                  <span>{tCopy('COPY.PROFILE_VIEW_ALL_SESSIONS')}</span>
                  <ArrowUpRight size={12} strokeWidth={2} aria-hidden="true" />
                </Link>
              </div>
              {isLoading ? (
                <p className="text-xs text-text-secondary">{tCopy('COPY.PROFILE_DEVICES_SESSIONS_LOADING')}</p>
              ) : activeSessions.length > 0 ? (
                <ul className="space-y-2 pt-1 max-h-56 overflow-y-auto pe-1">
                  {activeSessions.map((session) => {
                    const lastSeen = formatLastSeen(session.lastSeenAt);
                    const isRevoking = revokingSessionId === session.id;
                    return (
                      <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-text-primary truncate">{formatSessionDevice(session.device, tCopy)}</span>
                            {session.browser ? <span className="text-text-secondary">• {session.browser}</span> : null}
                            {session.isCurrent ? (
                              <span className="px-1.5 py-0.5 rounded bg-success-bg text-success-text border border-border font-semibold">
                                {tCopy('COPY.PROFILE_SESSION_CURRENT')}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-text-secondary truncate mt-0.5">
                            {[session.ipAddress, session.location, lastSeen].filter(Boolean).join(' • ') || '—'}
                          </p>
                        </div>
                        {!session.isCurrent && onRevokeSession ? (
                          <button
                            type="button"
                            disabled={isRevoking}
                            onClick={() => { void handleRevokeClick(session); }}
                            className="inline-flex min-h-11 sm:min-h-9 items-center rounded-lg border border-border bg-danger-bg px-2.5 py-1 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer shrink-0"
                            data-testid={`superadmin_libraries_profile_configuration-revoke-session-${session.id}`}
                          >
                            {isRevoking ? tCopy('COPY.PROFILE_SESSION_REVOKING') : tCopy('COPY.PROFILE_SESSION_REVOKE_BTN')}
                          </button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-text-secondary">{tCopy('COPY.PROFILE_DEVICES_SESSIONS_EMPTY')}</p>
              )}
              <span className="inline-block mt-1 text-xs font-medium text-primary-text bg-primary-subtle px-2 py-0.5 rounded border border-border">
                {activeSessions.length > 0
                  ? tCopy('COPY.PROFILE_DEVICES_SESSIONS_SYNCED')
                  : tCopy('COPY.PROFILE_DEVICES_SESSIONS_JWT')}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
