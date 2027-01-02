'use client';

import type { ManagerActiveSession } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { formatSecurityLocalIsoDate } from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityFormatting';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Clock, Globe, Laptop, Loader2, LogOut, MapPin, Monitor, Search, Smartphone, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

interface ManagerSettingsSecurityActiveSessionsPanelProps {
  sessions: ManagerActiveSession[];
  totalCount?: number;
  serverPage?: number;
  serverLimit?: number;
  onServerPageChange?: (page: number) => void;
  onRevokeSession: (sessionId: string) => Promise<boolean> | void;
  onLogoutAllOtherSessions: () => Promise<boolean> | void;
}

function toLocalIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dt = new Date(trimmed);
  return Number.isNaN(dt.getTime()) ? null : formatSecurityLocalIsoDate(dt);
}

export function ManagerSettingsSecurityActiveSessionsPanel({
  sessions,
  totalCount,
  serverPage = 1,
  serverLimit = 50,
  onServerPageChange,
  onRevokeSession,
  onLogoutAllOtherSessions,
}: ManagerSettingsSecurityActiveSessionsPanelProps) {
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const [showLogoutAllModal, setShowLogoutAllModal] = useState(false);
  const [confirmRevokeTarget, setConfirmRevokeTarget] = useState<ManagerActiveSession | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  useModalScrollLock(showLogoutAllModal || Boolean(confirmRevokeTarget));

  useEffect(() => {
    if (!showLogoutAllModal && !confirmRevokeTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !isRevokingAll && !revokingId) {
        setShowLogoutAllModal(false);
        setConfirmRevokeTarget(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showLogoutAllModal, confirmRevokeTarget, isRevokingAll, revokingId]);
  const todayIst = formatSecurityLocalIsoDate();

  const getDeviceIcon = (session: ManagerActiveSession) => {
    const dev = (session.device ?? '').toLowerCase();
    if (session.deviceType === 'mobile') return <Smartphone size={18} className="text-warning" />;
    if (dev.includes('macbook') || dev.includes('laptop')) return <Laptop size={18} className="text-text-primary" />;
    return <Monitor size={18} className="text-info" />;
  };

  const handleConfirmedRevoke = async () => {
    if (!confirmRevokeTarget) return;
    setRevokingId(confirmRevokeTarget.id);
    try {
      const ok = await onRevokeSession(confirmRevokeTarget.id);
      if (ok !== false) {
        toast.success(tUi('session_revoked_toast'), { id: `revoke-session-${confirmRevokeTarget.id}` });
        setConfirmRevokeTarget(null);
      }
    } finally { setRevokingId(null); }
  };

  const handleConfirmLogoutAll = async () => {
    setIsRevokingAll(true);
    try {
      const ok = await onLogoutAllOtherSessions();
      if (ok !== false) {
        setShowLogoutAllModal(false);
        toast.success(tUi('all_other_sessions_revoked_toast'), { id: 'logout-all-sessions' });
      }
    } finally { setIsRevokingAll(false); }
  };

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;
  const totalSessions = totalCount !== undefined && totalCount > sessions.length ? totalCount : sessions.length;

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (q && !(
        (s.device ?? '').toLowerCase().includes(q) ||
        (s.browser ?? '').toLowerCase().includes(q) ||
        (s.os ?? '').toLowerCase().includes(q) ||
        (s.ip ?? '').toLowerCase().includes(q) ||
        (s.location ?? '').toLowerCase().includes(q)
      )) return false;
      if (dateFrom || dateTo) {
        const d = toLocalIsoDate(s.lastActive);
        if (!d) return false;
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
      }
      return true;
    });
  }, [sessions, searchQuery, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / pageSize));
  const effectivePage = Math.min(Math.max(0, page), totalPages - 1);
  const startItem = filteredSessions.length === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, filteredSessions.length);
  const paginatedSessions = useMemo(
    () => filteredSessions.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize),
    [filteredSessions, effectivePage, pageSize],
  );

  return (
    <div data-testid="manager_settings_security-sessions-panel" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
            <Monitor size={18} className="text-warning" />
            <span>{tUi('sessions_heading')} ({totalSessions})</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">{tUi('sessions_subheading')}</p>
        </div>

        {otherSessionsCount > 0 && (
          <button
            type="button" data-testid="manager_settings_security-btn-logout-others"
            onClick={() => setShowLogoutAllModal(true)}
            className="min-h-11 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-danger bg-danger-bg hover:opacity-90 text-danger-text cursor-pointer self-start sm:self-auto shrink-0"
          >
            <LogOut size={13} />
            <span>{tUi('btn_logout_all_other')} ({otherSessionsCount})</span>
          </button>
        )}
      </div>

      {sessions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-52 max-w-sm">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
            <input id="man-settings-security-active-sessions-pane-search-query" name="man-settings-security-active-sessions-pane-search-query"
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }}
              placeholder={tUi('col_device_browser')}
              aria-label={tUi('col_device_browser')}
              className="min-h-11 w-full rounded-lg border border-border bg-surface pl-9 pr-9 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => { setSearchQuery(''); setPage(0); }}
                aria-label={tUi('btn_cancel')}
                className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>From</span>
            <input id="man-settings-security-active-sessions-pane-date-from" name="man-settings-security-active-sessions-pane-date-from" type="date" max={dateTo || todayIst} data-testid="manager_settings_security-sessions-date-from" aria-label="Filter sessions date from" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-mono text-text-primary focus:border-primary focus:outline-none" />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>To</span>
            <input id="man-settings-security-active-sessions-pane-date-to" name="man-settings-security-active-sessions-pane-date-to" type="date" min={dateFrom || undefined} max={todayIst} data-testid="manager_settings_security-sessions-date-to" aria-label="Filter sessions date to" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-mono text-text-primary focus:border-primary focus:outline-none" />
          </label>
          {(dateFrom || dateTo) && (
            <button type="button" data-testid="manager_settings_security-sessions-clear-dates" onClick={() => { setDateFrom(''); setDateTo(''); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
              Clear Dates
            </button>
          )}
        </div>
      )}

      {filteredSessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-text-secondary">{tUi('no_active_sessions')}</div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5">
          {paginatedSessions.map((session) => (
            <div key={session.id} className={`rounded-xl border p-3.5 sm:p-4 ${session.isCurrent ? 'border-success bg-success-bg shadow-sm' : 'mgr-sec-session-card'}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${session.isCurrent ? 'bg-success-bg border border-success' : 'bg-surface-highlight border border-border'}`}>
                    {getDeviceIcon(session)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-text-primary">{session.device || '—'}</span>
                      {session.isCurrent ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-bg border border-success px-2 py-0.5 text-xs font-bold text-success-text">
                          <CheckCircle2 size={10} />{tUi('current_device_badge')}
                        </span>
                      ) : (
                        <span className="rounded-full bg-surface-highlight px-2 py-0.5 text-xs text-text-secondary">{tUi('remote_session_badge')}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-text-secondary">
                      <span className="text-text-primary">{session.browser} • {session.os}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs"><Globe size={11} />{session.ip}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1"><MapPin size={11} />{session.location}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 text-warning font-medium"><Clock size={11} />{session.lastActive}</span>
                    </div>
                  </div>
                </div>
                <div className="self-end sm:self-center shrink-0">
                  {session.isCurrent ? (
                    <span className="text-xs font-semibold text-success-text px-2.5 py-1 rounded-md bg-success-bg border border-success">{tUi('online_now_badge')}</span>
                  ) : (
                    <button
                      type="button" data-testid={`manager_settings_security-btn-revoke-${session.id}`}
                      onClick={() => setConfirmRevokeTarget(session)} disabled={revokingId === session.id}
                      className="min-h-11 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-danger bg-danger-bg hover:opacity-90 text-danger-text cursor-pointer disabled:opacity-50"
                    >
                      {revokingId === session.id ? <Loader2 size={12} className="motion-safe:animate-spin" /> : <LogOut size={12} />}
                      <span>{tUi('btn_revoke_session')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredSessions.length > pageSize && (
        <div className="mgr-sec-panel-surface flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs text-text-secondary">
          <div className="flex items-center gap-3">
            <span>{startItem}–{endItem} / {filteredSessions.length}</span>
            <select id="man-settings-security-active-sessions-pane-page-size" name="man-settings-security-active-sessions-pane-page-size"
              aria-label={tUi('rows_label')}
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}
              className="min-h-11 rounded-lg border border-border bg-surface px-2 py-1 text-xs text-text-primary cursor-pointer"
            >
              {[10, 20, 50].map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={effectivePage <= 0}
              aria-label={tUi('previous_batch')}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl border border-warning bg-warning-bg text-warning-text disabled:opacity-30 text-xs font-semibold cursor-pointer"
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <span className="text-xs text-text-secondary px-1 font-mono">{effectivePage + 1} / {totalPages}</span>
            <button
              type="button"
              disabled={effectivePage >= totalPages - 1}
              aria-label={tUi('next_batch')}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl border border-warning bg-warning-bg text-warning-text disabled:opacity-30 text-xs font-semibold cursor-pointer"
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {totalSessions > serverLimit && onServerPageChange && (
        <div className="mgr-sec-panel-surface flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs text-text-secondary" data-testid="manager_settings_security-sessions-server-pagination">
          <span>
            {(serverPage - 1) * serverLimit + 1}–{Math.min(serverPage * serverLimit, totalSessions)} / {totalSessions}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={serverPage <= 1}
              aria-label={tUi('previous_batch')}
              onClick={() => { onServerPageChange(Math.max(1, serverPage - 1)); setPage(0); }}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-surface text-text-primary disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <span className="font-mono text-xs">{serverPage} / {Math.max(1, Math.ceil(totalSessions / serverLimit))}</span>
            <button
              type="button"
              disabled={serverPage >= Math.max(1, Math.ceil(totalSessions / serverLimit))}
              aria-label={tUi('next_batch')}
              onClick={() => { onServerPageChange(serverPage + 1); setPage(0); }}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-border bg-surface text-text-primary disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {confirmRevokeTarget && (
        <div role="dialog" aria-modal="true" aria-label={tUi('confirm_revoke_single_title')} data-testid="manager_settings_security-revoke-single-modal" className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4" onClick={() => { if (!revokingId) setConfirmRevokeTarget(null); }}>
          <div className="mgr-sec-modal-surface w-full max-w-sm rounded-xl border p-5 space-y-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2.5 text-danger-text"><AlertTriangle size={20} /><h4 className="text-sm font-bold text-text-primary">{tUi('confirm_revoke_single_title')}</h4></div>
            <p className="text-xs text-text-secondary">{confirmRevokeTarget.device} ({confirmRevokeTarget.ip})</p>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setConfirmRevokeTarget(null)} className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs text-text-primary hover:bg-surface-hover cursor-pointer">{tUi('btn_cancel')}</button>
              <button type="button" data-testid="manager_settings_security-btn-confirm-revoke-single" disabled={revokingId === confirmRevokeTarget.id} onClick={() => void handleConfirmedRevoke()} className="min-h-11 px-3 py-1.5 rounded-lg bg-danger hover:opacity-90 disabled:opacity-50 text-xs font-bold text-on-danger cursor-pointer">{tUi('btn_revoke_session')}</button>
            </div>
          </div>
        </div>
      )}

      {showLogoutAllModal && (
        <div role="dialog" aria-modal="true" aria-label={tUi('confirm_logout_all_title')} data-testid="manager_settings_security-logout-all-modal" className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4" onClick={() => { if (!isRevokingAll) setShowLogoutAllModal(false); }}>
          <div className="mgr-sec-modal-surface w-full max-w-sm rounded-xl border p-5 space-y-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2.5 text-danger-text"><AlertTriangle size={20} /><h4 className="text-sm font-bold text-text-primary">{tUi('confirm_logout_all_title')}</h4></div>
            <p className="text-xs text-text-secondary">{tUi('confirm_logout_all_desc')}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowLogoutAllModal(false)} className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs text-text-primary hover:bg-surface-hover cursor-pointer">{tUi('btn_cancel')}</button>
              <button type="button" data-testid="manager_settings_security-btn-confirm-logout-all" disabled={isRevokingAll} onClick={() => void handleConfirmLogoutAll()} className="min-h-11 px-3 py-1.5 rounded-lg bg-danger hover:opacity-90 disabled:opacity-50 text-xs font-bold text-on-danger cursor-pointer">{isRevokingAll ? tUi('btn_updating') : tUi('btn_confirm_logout_all')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
