'use client';
import AdminSettingsSecurityAuditTrailPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityAuditTrailPanel';
import AdminSecurityBlockedUsersPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityBlockedUsersPanel';
import AdminSecurityDeviceSessionsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityDeviceSessionsPanel';
import AdminSettingsSecurityEventsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityEventsPanel';
import AdminSecurityFailedLoginsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityFailedLoginsPanel';
import AdminSettingsSecurityPolicyPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityPolicyPanel';
import { ADMIN_SECURITY_NAV_ITEMS } from '@/app/frontend_admin/admin_settings/settings_security/constants/admin_settings_security.constants';
import { useAdminSecuritySessions } from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecuritySessions';
import useAdminSecurityTabState from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecurityTabState';
import { resolveAdminSettingsSecurityErrorMessage } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { displayValue } from '@/lib/display_value';
import { format } from 'date-fns';
import { Loader2, LogOut, MonitorSmartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

// RESPONSIBILITY: Owns security-tab selection and delegates each security view to its live backend panel.
// DATA FLOW: route -> URL tab state -> module panels + live session revocation.

function formatSessionTimestamp(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? displayValue(value) : format(d, 'dd MMM yyyy, hh:mm a');
}

export default function AdminSecurityPage() {
  const t = useTranslations('ADMIN_SECURITY');
  const [activeTab, setActiveTab] = useAdminSecurityTabState();
  const {
    sessions: activeSessions,
    isLoading: sessionsLoading,
    isError: sessionsError,
    error: sessionsErrObj,
    reload: reloadSessions,
    isRevoking,
    revokeSession,
    revokeSessions,
  } = useAdminSecuritySessions();

  const handleForceLogoutSession = async (sessionId: string, userName: string, ip: string | null) => {
    try {
      await revokeSession(sessionId);
      toast.success(`Session for ${userName} (${displayValue(ip)}) revoked and logged out`, {
        id: `admin-security-revoke-${sessionId}`,
      });
    } catch (err) {
      toast.error(
        resolveAdminSettingsSecurityErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('TOAST_REVOKE_SESSION_ERROR'),
        }),
        { id: `admin-security-revoke-error-${sessionId}` },
      );
    }
  };

  const handleTerminateOtherSessions = async () => {
    try {
      const res = await revokeSessions('other');
      toast.success(`Terminated ${res?.revokedCount ?? 0} other active session(s)`, {
        id: 'admin-security-revoke-all-other',
      });
    } catch (err) {
      toast.error(
        resolveAdminSettingsSecurityErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('TOAST_TERMINATE_SESSIONS_ERROR'),
        }),
        { id: 'admin-security-revoke-all-other-error' },
      );
    }
  };

  return (
    <AdminErrorBoundary
      title={t('ROUTE_ERROR_TITLE')}
      description={t('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={t('RETRY')}
    >
    <div className="mx-auto w-full max-w-7xl space-y-4 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('PAGE_TITLE')}</h1>
        <p className="mt-1 text-sm text-text-secondary">
          {t('PAGE_SUBTITLE')}
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label={t('NAV_LABEL')} className="admin-card flex gap-2 overflow-x-auto lg:flex-col">
          {ADMIN_SECURITY_NAV_ITEMS.map(({ id, labelKey, icon: Icon }) => (
            <button
              key={id}
              type="button"
              data-testid={`admin_security-AdminSecurityNavigation-tab-${id}`}
              aria-current={activeTab === id ? 'page' : undefined}
              aria-pressed={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`admin-tab-button min-h-11 shrink-0 ${activeTab === id ? 'admin-tab-button-active' : ''}`}
            >
              <Icon size={18} strokeWidth={2} className={activeTab === id ? 'text-primary-text' : 'text-text-secondary'} aria-hidden="true" />
              {t(labelKey)}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          {activeTab === 'login-security' && <AdminSettingsSecurityPolicyPanel />}

          {activeTab === 'active-sessions' && (
            <section className="admin-card p-6" aria-labelledby="admin-security-active-sessions-title">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 id="admin-security-active-sessions-title" className="text-base font-semibold text-text-primary">
                    {t('ACTIVE_SESSIONS_TITLE')}
                  </h2>
                </div>
                {activeSessions.filter((s) => !s.current).length > 0 && (
                  <button
                    type="button"
                    disabled={isRevoking}
                    onClick={() => void handleTerminateOtherSessions()}
                    data-testid="admin-security-revoke-all-other-sessions-btn"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-danger bg-danger-bg px-3.5 py-2 text-xs font-semibold text-danger-text hover:opacity-90 disabled:opacity-50 motion-safe:transition-opacity shadow-card"
                  >
                    {isRevoking ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <LogOut size={14} aria-hidden="true" />}
                    <span>{t('TERMINATE_OTHER_SESSIONS')}</span>
                  </button>
                )}
              </div>

              {sessionsError && (
                <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
                  <span>{resolveAdminSettingsSecurityErrorMessage(sessionsErrObj, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('ERROR_LOAD_SESSIONS') })}</span>
                  <button type="button" onClick={() => void reloadSessions()} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover">
                    {t('RETRY')}
                  </button>
                </div>
              )}

              <div className="mt-4 space-y-3">
                {sessionsLoading && activeSessions.length === 0 ? (
                  <div role="status" className="p-6 text-center text-sm text-text-secondary">Loading active sessions...</div>
                ) : activeSessions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-secondary">
                    No active sessions found for this tenant.
                  </div>
                ) : (
                  activeSessions.map((session) => (
                    <article key={session.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-subtle text-primary-text" aria-hidden="true">
                          <MonitorSmartphone size={18} strokeWidth={2} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-text-primary">
                            {displayValue(session.userName)} <span className="admin-badge">{displayValue(session.userRole)}</span>
                          </h3>
                          <p className="mt-1 break-words text-sm text-text-secondary">
                            {displayValue(session.device)}
                            {session.browser ? ` / ${session.browser}` : ''} · {t('IP_LABEL')}: {displayValue(session.ipAddress)} · {formatSessionTimestamp(session.lastSeenAt)}
                          </p>
                          {session.current && <span className="mt-2 inline-block admin-badge admin-badge-success">{t('CURRENT_SESSION')}</span>}
                        </div>
                      </div>
                      {!session.current && (
                        <button
                          type="button"
                          disabled={isRevoking}
                          data-testid={`admin_security-AdminSettingsSecurityMain-control-revoke-${session.id}`}
                          className="admin-btn-ghost-danger inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-danger bg-danger-bg px-3 py-1.5 text-danger-text hover:opacity-90 disabled:opacity-50 motion-safe:transition-opacity"
                          onClick={() => void handleForceLogoutSession(session.id, session.userName, session.ipAddress)}
                          title="Force logout this active session"
                        >
                          <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                          <span>{t('FORCE_LOGOUT')}</span>
                        </button>
                      )}
                    </article>
                  ))
                )}
              </div>
            </section>
          )}

          {activeTab === 'failed-logins' && <AdminSecurityFailedLoginsPanel />}
          {activeTab === 'blocked-users' && <AdminSecurityBlockedUsersPanel />}
          {activeTab === 'device-sessions' && <AdminSecurityDeviceSessionsPanel />}
          {activeTab === 'events' && <AdminSettingsSecurityEventsPanel />}
          {activeTab === 'audit-trail' && <AdminSettingsSecurityAuditTrailPanel />}
        </div>
      </div>
    </div>
    </AdminErrorBoundary>
  );
}
