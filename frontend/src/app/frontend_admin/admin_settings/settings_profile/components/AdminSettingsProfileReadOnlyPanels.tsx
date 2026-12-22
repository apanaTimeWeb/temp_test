'use client';

// RESPONSIBILITY: Owns the profile overview, login-history, and active sessions live views.

import { AdminSettingsProfileHistoryPanel } from '@/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileHistoryPanel';
import { AdminSettingsProfileSubscriptionPanel } from '@/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileSubscriptionPanel';
import {
  useAdminSettingsProfileRecord,
  useAdminSettingsProfileSessions,
} from '@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileData';
import type { AdminSettingsProfileReadOnlyPanelsProps } from '@/app/frontend_admin/admin_settings/settings_profile/types/AdminSettingsProfileTypes';
import { resolveAdminSettingsProfileErrorMessage } from '@/app/frontend_admin/admin_settings/settings_profile/utils/resolveAdminSettingsProfileErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { displayValue } from '@/lib/display_value';
import { format } from 'date-fns';
import {
  Building2,
  Loader2,
  LogOut,
  Mail,
  MonitorSmartphone,
  Phone,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

interface LiveProfileSummary {
  initials: string;
  name: string;
  email: string;
  phone: string;
  bio: string;
}

function formatLastActive(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? displayValue(value) : format(d, 'dd MMM yyyy, hh:mm a');
}

function buildProfileSummary(profile: ReturnType<typeof useAdminSettingsProfileRecord>): LiveProfileSummary {
  if (!profile) {
    return { initials: 'AD', name: 'Library Admin', email: '—', phone: '—', bio: '' };
  }
  const libName = String(profile.libraryName ?? 'Library Admin').trim();
  const initials = typeof profile.initials === 'string' && profile.initials.trim()
    ? profile.initials.trim().slice(0, 2).toUpperCase()
    : libName.split(/\s+/).map((w) => w[0] ?? '').join('').slice(0, 2).toUpperCase() || 'AD';
  return {
    initials,
    name: libName,
    email: displayValue(profile.contactEmail),
    phone: displayValue(profile.contactPhone),
    bio: typeof profile.bio === 'string' ? profile.bio : '',
  };
}

export default function AdminSettingsProfileReadOnlyPanels({ view }: AdminSettingsProfileReadOnlyPanelsProps) {
  const t = useTranslations('ADMIN_PROFILE');
  const { branches } = useAdminBranch();
  const profile = useAdminSettingsProfileRecord(true);
  const {
    sessions: profileSessions,
    isLoading: sessionsLoading,
    isError: sessionsError,
    error: sessionsErrObj,
    reload: reloadSessions,
    isRevoking,
    revokeSession,
  } = useAdminSettingsProfileSessions(view === 'sessions');

  const liveProfile = buildProfileSummary(profile);

  const handleRevokeSession = async (sessionId: string) => {
    try {
      await revokeSession(sessionId);
      toast.success('Session revoked successfully', { id: `admin-profile-revoke-${sessionId}` });
    } catch (err) {
      toast.error(
        resolveAdminSettingsProfileErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('TOAST_REVOKE_ERROR'),
        }),
        { id: `admin-profile-revoke-error-${sessionId}` },
      );
    }
  };

  if (view === 'profile') {
    return (
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8" aria-labelledby="admin-profile-overview-title">
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary-subtle blur-3xl" aria-hidden="true" />

          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-primary-subtle text-3xl font-extrabold text-primary-text border border-border-focus shadow-card" aria-hidden="true">
              {liveProfile.initials}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 id="admin-profile-overview-title" className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                  {liveProfile.name}
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                  <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                  Verified Administrator
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                  <Shield size={12} aria-hidden="true" />
                  Library Admin
                </span>
              </div>
              <p className="text-xs sm:text-sm text-text-secondary">{liveProfile.email}</p>
              {liveProfile.bio && (
                <p className="text-xs sm:text-sm text-text-secondary italic border-l-2 border-border-focus pl-3 mt-1">
                  &ldquo;{liveProfile.bio}&rdquo;
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors hover:border-border-focus">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-info bg-info-bg text-info-text shadow-card">
                <Mail size={20} strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('EMAIL_LABEL')}</p>
                <p className="mt-1 font-semibold text-text-primary truncate text-sm sm:text-base">{liveProfile.email}</p>
                <p className="mt-0.5 text-xs text-text-secondary">Primary operational mailbox</p>
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors hover:border-border-focus">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-success bg-success-bg text-success-text shadow-card">
                <Phone size={20} strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('PHONE_LABEL')}</p>
                <p className="mt-1 font-semibold text-text-primary font-mono text-sm sm:text-base">{liveProfile.phone}</p>
                <p className="mt-0.5 text-xs text-text-secondary">Primary contact phone</p>
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors hover:border-border-focus">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-purple-bg text-purple-text shadow-card">
                <ShieldCheck size={20} strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">System Role</p>
                <p className="mt-1 font-semibold text-text-primary text-sm sm:text-base">Library Administrator &amp; Owner</p>
                <p className="mt-0.5 text-xs text-text-secondary">Full tenant administrative governance</p>
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors hover:border-border-focus">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-warning bg-warning-bg text-warning-text shadow-card">
                <Building2 size={20} strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Branch Scope</p>
                <p className="mt-1 font-semibold text-text-primary text-sm sm:text-base">
                  {branches.length > 0 ? `All ${branches.length} Connected Branches` : 'Tenant Branches'}
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {branches.length > 0 ? branches.map((b) => b.name).join(', ') : 'Active tenant scope'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'subscription') {
    return <AdminSettingsProfileSubscriptionPanel />;
  }

  if (view === 'history') {
    return <AdminSettingsProfileHistoryPanel />;
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8" aria-labelledby="admin-profile-sessions-title">
      <div className="border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text shadow-card">
            <MonitorSmartphone size={20} aria-hidden="true" />
          </div>
          <div>
            <h2 id="admin-profile-sessions-title" className="text-lg font-bold tracking-tight text-text-primary sm:text-xl">
              {t('SESSIONS_TITLE')}
            </h2>
            <p className="mt-0.5 text-xs text-text-secondary sm:text-sm">
              Signed-in browser and mobile sessions associated with your account.
            </p>
          </div>
        </div>
      </div>

      {sessionsError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSettingsProfileErrorMessage(sessionsErrObj, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('ERROR_LOAD_SESSIONS') })}</span>
          <button type="button" onClick={() => void reloadSessions()} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            Retry
          </button>
        </div>
      )}

      <div className="mt-6 space-y-4">
        {sessionsLoading && profileSessions.length === 0 ? (
          <div role="status" className="p-8 text-center text-sm text-text-secondary">Loading active sessions...</div>
        ) : profileSessions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-secondary">
            No active sessions found for your account.
          </div>
        ) : (
          profileSessions.map((session) => (
            <article
              key={session.id}
              className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 motion-safe:transition-colors ${
                session.current
                  ? 'border-success bg-card shadow-card'
                  : 'border-border bg-surface-highlight hover:border-border-focus'
              }`}
            >
              <div className="flex min-w-0 items-start gap-4">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border shadow-card ${
                    session.current
                      ? 'border-success bg-success-bg text-success-text'
                      : 'border-border bg-card text-text-secondary'
                  }`}
                  aria-hidden="true"
                >
                  <MonitorSmartphone size={22} strokeWidth={2} />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-text-primary text-base">
                      {displayValue(session.device)}
                    </h3>
                    {session.current && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
                        <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                        {t('CURRENT_SESSION')}
                      </span>
                    )}
                  </div>
                  <p className="break-words text-xs sm:text-sm text-text-secondary">
                    {displayValue(session.browser, 'Browser')} ·{' '}
                    <span className="font-mono text-xs">{t('HISTORY_IP')}: {displayValue(session.ipAddress)}</span> ·{' '}
                    <span>{t('LAST_ACTIVE')}: {formatLastActive(session.lastSeenAt)}</span>
                  </p>
                </div>
              </div>
              {!session.current && (
                <button
                  type="button"
                  disabled={isRevoking}
                  onClick={() => void handleRevokeSession(session.id)}
                  data-testid={`admin_profile-AdminSettingsProfileMain-control-revoke-${session.id}`}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-danger bg-danger-bg px-4 py-2 text-xs font-semibold text-danger-text hover:opacity-90 motion-safe:transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-card"
                >
                  {isRevoking ? <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <LogOut size={16} strokeWidth={2} aria-hidden="true" />}
                  <span>{t('LOGOUT')}</span>
                </button>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
