'use client';
/** Responsibility: Superadmin Security Operations Panels; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminSecurityActiveSessionsOperationsPanels formatting/filtering -> accessible feature presentation; persistence stays at the leaf API boundary. */
import { Smartphone, Globe, ShieldAlert, Ban, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminSecurityOperationsPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/types/SuperadminSecurityActiveSessionsOperationsPanelsComponentTypes';

/**
 * Renders the active sessions operations list and session revocation controls owned by `security_active_sessions`.
 */
export default function SuperadminSecurityActiveSessionsOperationsPanels({
  activeTab,
  sessions,
  handleForceLogout,
  handleRevokeAll,
  isRevoking = false,
  revokingSessionId = null,
}: SuperadminSecurityOperationsPanelsProps) {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');

  return (
    <>
      {activeTab === 'Active Sessions' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 motion-safe:animate-fade-in motion-reduce:animate-none space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-text-primary mb-1 flex items-center gap-2">
                <Globe size={18} className="text-primary-text" aria-hidden="true" />
                <span>{tCopy("COPY.GLOBAL_ACTIVE_SESSIONS")}</span>
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary">{tCopy("COPY.MONITOR_REAL_TIME_LOGINS_ACROSS_THE_ENTIRE_LIBRARY_OS_PLATFORM")}</p>
            </div>
            <button
              type="button"
              disabled={sessions.length === 0 || isRevoking}
              onClick={handleRevokeAll}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-danger-bg hover:opacity-90 px-4 py-2 text-xs sm:text-sm font-semibold text-danger-text shadow-xs motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="superadmin-security-active-sessions-revoke-all-button"
            >
              <Ban size={15} className="text-danger-text" aria-hidden="true" />
              <span>{isRevoking ? 'Terminating...' : 'Terminate All Sessions'}</span>
            </button>
          </div>

          <div className="grid gap-3.5">
            {sessions.map((s) => {
              const isRowRevoking = isRevoking || revokingSessionId === String(s.id);
              return (
                <div
                  key={s.id}
                  className="group relative rounded-2xl border border-border bg-surface p-4 sm:p-5 motion-safe:transition-all motion-safe:duration-200 hover:border-border-focus hover:bg-surface-hover shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-info-bg text-info-text">
                      <Smartphone size={22} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-text-primary truncate flex flex-wrap items-center gap-2">
                        <span className="text-text-primary group-hover:text-primary-text motion-safe:transition-colors">{s.user}</span>
                        <span className="text-xs font-normal text-text-secondary">{tCopy("COPY.VIA")}</span>
                        <span className="font-mono text-xs text-primary-text bg-card px-2 py-0.5 rounded border border-border">{s.ip}</span>
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-text-secondary">
                        <span className="text-text-primary bg-card px-2 py-0.5 rounded border border-border">{s.device}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 text-info-text bg-info-bg px-2 py-0.5 rounded border border-border">
                          <Globe size={11} className="text-info-text" aria-hidden="true" />
                          {s.location}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0 self-end md:self-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-3 py-1 text-xs font-semibold text-success-text shadow-xs">
                      <Clock size={12} className="text-success-text" aria-hidden="true" />
                      <span>{s.time}</span>
                    </span>
                    <button
                      type="button"
                      disabled={isRowRevoking}
                      onClick={() => handleForceLogout(s.id)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-danger-bg hover:opacity-90 px-3.5 py-1.5 text-xs font-semibold text-danger-text cursor-pointer motion-safe:transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      data-testid={`superadmin-security-active-sessions-revoke-${String(s.id)}`}
                    >
                      <ShieldAlert size={13} className="text-danger-text" aria-hidden="true" />
                      <span>{isRowRevoking ? 'Revoking...' : 'Force Logout'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
            {sessions.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-text-secondary">
                {tCopy("COPY.NO_ACTIVE_SESSIONS_FOUND")}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
