'use client';

import type { ManagerActiveSession } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertTriangle, CheckCircle2, Clock, Globe, Laptop, Loader2, LogOut, MapPin, Monitor, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface ManagerSettingsSecurityActiveSessionsPanelProps {
  sessions: ManagerActiveSession[];
  onRevokeSession: (sessionId: string) => Promise<boolean> | void;
  onLogoutAllOtherSessions: () => Promise<boolean> | void;
}

export function ManagerSettingsSecurityActiveSessionsPanel({
  sessions,
  onRevokeSession,
  onLogoutAllOtherSessions,
}: ManagerSettingsSecurityActiveSessionsPanelProps) {
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const [showLogoutAllModal, setShowLogoutAllModal] = useState(false);
  const [confirmRevokeTarget, setConfirmRevokeTarget] = useState<ManagerActiveSession | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  useModalScrollLock(showLogoutAllModal || Boolean(confirmRevokeTarget));

  useEffect(() => {
    if (!showLogoutAllModal && !confirmRevokeTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setShowLogoutAllModal(false); setConfirmRevokeTarget(null); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showLogoutAllModal, confirmRevokeTarget]);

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

  return (
    <div data-testid="manager_settings_security-sessions-panel" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
            <Monitor size={18} className="text-warning" />
            <span>{tUi('sessions_heading')} ({sessions.length})</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">{tUi('sessions_subheading')}</p>
        </div>

        {otherSessionsCount > 0 && (
          <button
            type="button" data-testid="manager_settings_security-btn-logout-others"
            onClick={() => setShowLogoutAllModal(true)}
            className="min-h-11 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-danger bg-danger-bg hover:opacity-90 text-danger cursor-pointer self-start sm:self-auto shrink-0"
          >
            <LogOut size={13} />
            <span>{tUi('btn_logout_all_other')} ({otherSessionsCount})</span>
          </button>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-text-secondary">{tUi('no_active_sessions')}</div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5">
          {sessions.map((session) => (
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
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-bg border border-success px-2 py-0.5 text-xs font-bold text-success">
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
                    <span className="text-xs font-semibold text-success px-2.5 py-1 rounded-md bg-success-bg border border-success">{tUi('online_now_badge')}</span>
                  ) : (
                    <button
                      type="button" data-testid={`manager_settings_security-btn-revoke-${session.id}`}
                      onClick={() => setConfirmRevokeTarget(session)} disabled={revokingId === session.id}
                      className="min-h-11 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-danger bg-danger-bg hover:opacity-90 text-danger cursor-pointer disabled:opacity-50"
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

      {confirmRevokeTarget && (
        <div role="dialog" aria-modal="true" aria-label={tUi('confirm_revoke_single_title')} data-testid="manager_settings_security-revoke-single-modal" className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4" onClick={() => setConfirmRevokeTarget(null)}>
          <div className="mgr-sec-modal-surface w-full max-w-sm rounded-xl border p-5 space-y-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2.5 text-danger"><AlertTriangle size={20} /><h4 className="text-sm font-bold text-text-primary">{tUi('confirm_revoke_single_title')}</h4></div>
            <p className="text-xs text-text-secondary">{confirmRevokeTarget.device} ({confirmRevokeTarget.ip})</p>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setConfirmRevokeTarget(null)} className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs text-text-primary hover:bg-surface-hover cursor-pointer">{tUi('btn_cancel')}</button>
              <button type="button" data-testid="manager_settings_security-btn-confirm-revoke-single" disabled={revokingId === confirmRevokeTarget.id} onClick={() => void handleConfirmedRevoke()} className="min-h-11 px-3 py-1.5 rounded-lg bg-danger hover:opacity-90 disabled:opacity-50 text-xs font-bold text-on-danger cursor-pointer">{tUi('btn_revoke_session')}</button>
            </div>
          </div>
        </div>
      )}

      {showLogoutAllModal && (
        <div role="dialog" aria-modal="true" aria-label={tUi('confirm_logout_all_title')} data-testid="manager_settings_security-logout-all-modal" className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 backdrop-blur-sm p-4" onClick={() => setShowLogoutAllModal(false)}>
          <div className="mgr-sec-modal-surface w-full max-w-sm rounded-xl border p-5 space-y-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2.5 text-danger"><AlertTriangle size={20} /><h4 className="text-sm font-bold text-text-primary">{tUi('confirm_logout_all_title')}</h4></div>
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
