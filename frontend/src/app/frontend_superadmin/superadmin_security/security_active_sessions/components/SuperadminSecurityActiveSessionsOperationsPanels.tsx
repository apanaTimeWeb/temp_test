'use client';
/** Responsibility: Superadmin Security Operations Panels; keep this view focused on its named module UI responsibility and delegate domain/state logic to module-owned hooks. */
/** Data-Flow: leaf-owned props or hook state -> SuperadminSecurityActiveSessionsOperationsPanels formatting/filtering -> accessible feature presentation; persistence stays at the leaf API boundary. */
import { Smartphone, Globe, ShieldAlert, Ban, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminSecurityOperationsPanelsProps } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/types/SuperadminSecurityActiveSessionsOperationsPanelsComponentTypes';

/**
 * Renders the `superadmin_security` view owned by `SuperadminSecurityActiveSessionsOperationsPanels`.
 * Demonstration mutations remain local preview behavior and do not imply server persistence.
 */
export default function SuperadminSecurityActiveSessionsOperationsPanels({
  activeTab,
  sessions,
  handleForceLogout,
}: SuperadminSecurityOperationsPanelsProps) {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');

  return (
    <>
      {activeTab === 'Active Sessions' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 motion-safe:animate-fade-in motion-reduce:animate-none space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-500/20 pb-5">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-text-primary mb-1 flex items-center gap-2">
                <Globe size={18} className="text-indigo-600 dark:text-indigo-400" />
                <span>{tCopy("COPY.GLOBAL_ACTIVE_SESSIONS")}</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{tCopy("COPY.MONITOR_REAL_TIME_LOGINS_ACROSS_THE_ENTIRE_LIBRARY_OS_PLATFORM")}</p>
            </div>
            <button
              type="button"
              disabled={sessions.length === 0}
              onClick={() => sessions.forEach((s) => handleForceLogout(s.id))}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 px-4 py-2 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 shadow-xs motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="superadmin-security-security-operations-panels-unavailable-no-session-management-api-contract-is-supplied-7"
            >
              <Ban size={15} className="text-rose-600 dark:text-rose-400" />
              <span>Terminate All Sessions</span>
            </button>
          </div>

          <div className="grid gap-3.5">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="group relative rounded-2xl border border-indigo-500/20 bg-gradient-to-b from-white dark:from-[#0f143a]/80 to-slate-50 dark:to-[#090c24]/95 p-4 sm:p-5 backdrop-blur-md motion-safe:transition-all motion-safe:duration-200 hover:border-indigo-500/50 hover:from-[#141b4d]/90 hover:to-[#0c1033]/98 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-400 shadow-inner">
                    <Smartphone size={22} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-text-primary truncate flex items-center gap-2">
                      <span className="text-text-primary group-hover:text-indigo-200 motion-safe:transition-colors">{s.user}</span>
                      <span className="text-xs font-normal text-slate-600 dark:text-slate-400">{tCopy("COPY.VIA")}</span>
                      <span className="font-mono text-xs text-indigo-700 dark:text-indigo-300 bg-white dark:bg-[#07091a]/90 px-2 py-0.5 rounded border border-indigo-500/30 shadow-inner">{s.ip}</span>
                    </h4>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                      <span className="text-slate-700 dark:text-slate-300 bg-slate-100/60 dark:bg-slate-800/60 px-2 py-0.5 rounded border border-slate-300/60 dark:border-slate-700/60">{tCopy(`COPY.${s.device}`)}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                        <Globe size={11} className="text-sky-600 dark:text-sky-400" />
                        {tCopy(`COPY.${s.location}`)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shadow-xs">
                    <Clock size={12} className="text-emerald-600 dark:text-emerald-400" />
                    <span>{tCopy(`COPY.${s.time}`)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleForceLogout(s.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 px-3.5 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 cursor-pointer motion-safe:transition-all"
                    data-testid={`superadmin-security-security-operations-panels-unavailable-no-verified-session-management-api-contract-is-supplied-8-${String(s.id)}`}
                  >
                    <ShieldAlert size={13} className="text-rose-600 dark:text-rose-400" />
                    <span>Force Logout</span>
                  </button>
                </div>
              </div>
            ))}
            {sessions.length === 0 && (
              <div className="rounded-2xl border border-dashed border-indigo-500/30 bg-white dark:bg-[#07091a]/50 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                {tCopy("COPY.NO_ACTIVE_SESSIONS_FOUND")}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
