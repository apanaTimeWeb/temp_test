'use client';
// RESPONSIBILITY: Accessible z-30 portal modal for per-user security governance (lock/unlock, MFA reset, force password reset, sessions, login history).
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { KeyRound, Lock, LogOut, RefreshCw, ShieldAlert, ShieldCheck, Unlock, X } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { useSuperadminUsersDirectorySecurity } from '@/app/frontend_superadmin/superadmin_users/users_directory/hooks/useSuperadminUsersDirectorySecurity';
import type { SuperadminUserData } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';

interface SuperadminUsersDirectorySecurityModalProps {
  user: SuperadminUserData;
  onClose: () => void;
}

const fmtTime = (iso: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function SuperadminUsersDirectorySecurityModal({ user, onClose }: SuperadminUsersDirectorySecurityModalProps) {
  const [mounted, setMounted] = useState(false);
  const [lockReason, setLockReason] = useState('');
  const [inlineErr, setInlineErr] = useState('');
  const [confirmMfa, setConfirmMfa] = useState(false);
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false);
  const currentActor = getCurrentUser('superadmin');
  const currentActorId = typeof currentActor?.userId === 'string' ? currentActor.userId : typeof currentActor?.id === 'string' ? currentActor.id : '';
  const isSelf = Boolean(currentActorId && currentActorId.toLowerCase() === user.id.toLowerCase());

  const sec = useSuperadminUsersDirectorySecurity(user.id);

  useEffect(() => { setMounted(true); }, []);
  useModalScrollLock(mounted);
  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && !sec.isBusy) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mounted, sec.isBusy, onClose]);

  if (!mounted) return null;

  const isLocked = sec.detail?.isLocked ?? user.status === 'Locked';
  const mfaEnabled = sec.detail?.mfaEnabled ?? user.twoFactor;

  const handleLockToggle = async () => {
    if (isSelf) { setInlineErr('You cannot lock your own active account.'); return; }
    const nextLocked = !isLocked;
    if (nextLocked && lockReason.trim().length < 3) {
      setInlineErr('Enter a lock reason (at least 3 characters).');
      return;
    }
    setInlineErr('');
    try {
      await sec.toggleLock({ locked: nextLocked, reason: lockReason.trim() || undefined });
      setLockReason('');
    } catch {
      setInlineErr('Unable to update lock state right now.');
    }
  };

  const handleForcePwd = async () => {
    setInlineErr('');
    try { await sec.forcePasswordReset(); } catch { setInlineErr('Unable to mark password reset.'); }
  };

  const handleResetMfa = async () => {
    setInlineErr('');
    try { await sec.resetMfa(); setConfirmMfa(false); } catch { setInlineErr('Unable to reset MFA.'); }
  };

  const handleRevokeOne = async (sessionId: string) => {
    setInlineErr('');
    try { await sec.revokeSession(sessionId); } catch { setInlineErr('Unable to revoke session.'); }
  };

  const handleRevokeAll = async () => {
    setInlineErr('');
    try { await sec.revokeAllSessions(); setConfirmRevokeAll(false); } catch { setInlineErr('Unable to revoke sessions.'); }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto motion-safe:animate-in fade-in motion-safe:duration-200"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !sec.isBusy && (isLocked || !lockReason.trim())) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sa-user-security-title"
        className="relative w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog text-text-primary"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={sec.isBusy}
          aria-label="Close user security dialog"
          className="absolute top-4 right-4 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
        >
          <X size={18} strokeWidth={2} />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-border pr-10">
          <div className={`p-2.5 rounded-xl border border-border ${isLocked ? 'bg-warning-bg text-warning-text' : 'bg-primary-subtle text-primary-text'}`}>
            {isLocked ? <ShieldAlert size={18} strokeWidth={2} /> : <ShieldCheck size={18} strokeWidth={2} />}
          </div>
          <div className="min-w-0">
            <h2 id="sa-user-security-title" className="text-base sm:text-lg font-bold truncate">Security &amp; Sessions — {user.name}</h2>
            <p className="text-xs text-text-secondary truncate">{user.email} · {user.role}</p>
          </div>
        </div>

        <div className="my-4 space-y-4 overflow-y-auto pr-1 text-xs">
          {inlineErr && (
            <p role="alert" data-testid="superadmin_users_directory-security-error" className="rounded-xl border border-danger bg-danger-bg px-3 py-2 font-semibold text-danger-text">
              {inlineErr}
            </p>
          )}
          {sec.isError && (
            <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-danger bg-danger-bg px-3 py-2 text-danger-text">
              <span>Failed to load live security state.</span>
              <button type="button" onClick={() => void sec.refetch()} className="inline-flex min-h-11 items-center gap-1 font-bold underline cursor-pointer">
                <RefreshCw size={14} strokeWidth={2} /> Retry
              </button>
            </div>
          )}

          {/* Lock / Unlock */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-text-primary">Account Lock Control</p>
                <p className="text-text-secondary">
                  {isLocked ? `Locked${sec.detail?.lockReason ? ` — ${sec.detail.lockReason}` : ''}. Active sessions are revoked.` : 'Account is currently allowed to sign in.'}
                </p>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full font-semibold border border-border ${isLocked ? 'bg-warning-bg text-warning-text' : 'bg-success-bg text-success-text'}`}>
                {isLocked ? 'Locked' : 'Unlocked'}
              </span>
            </div>
            {!isLocked && (
              <input id="sup-users-directory-security-modal-lock-reason" name="sup-users-directory-security-modal-lock-reason"
                type="text"
                maxLength={300}
                value={lockReason}
                onChange={(e) => { setLockReason(e.target.value); if (inlineErr) setInlineErr(''); }}
                placeholder="Reason for locking account (e.g. Suspicious login attempt)"
                disabled={isSelf || sec.isBusy}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none"
              />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleLockToggle()}
                disabled={isSelf || sec.isBusy}
                data-testid="superadmin_users_directory-security-lock-btn"
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2 font-bold cursor-pointer disabled:opacity-50 ${isLocked ? 'bg-success text-on-primary' : 'bg-warning text-on-primary'}`}
              >
                {isLocked ? <Unlock size={14} strokeWidth={2} /> : <Lock size={14} strokeWidth={2} />}
                <span>{isLocked ? 'Unlock Account' : 'Lock Account & Revoke Sessions'}</span>
              </button>
              {isSelf && <span className="text-warning-text">Self-lock is disabled for your active session.</span>}
            </div>
          </div>

          {/* Password Reset & MFA Reset */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-text-primary">Password Reset</p>
                {sec.detail?.isTemporaryPassword && <span className="px-2 py-0.5 rounded-full bg-warning-bg text-warning-text font-semibold">Reset Required</span>}
              </div>
              <p className="text-text-secondary">Flags account for mandatory password reset on next login (email delivery is not configured).</p>
              <button
                type="button"
                onClick={() => void handleForcePwd()}
                disabled={sec.isBusy}
                data-testid="superadmin_users_directory-security-pwd-reset-btn"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-primary-subtle px-3.5 py-2 font-bold text-primary-text hover:bg-surface-hover cursor-pointer disabled:opacity-50"
              >
                <KeyRound size={14} strokeWidth={2} />
                <span>Require Reset on Next Login</span>
              </button>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-text-primary">MFA Enrollment</p>
                <span className={`px-2 py-0.5 rounded-full font-semibold ${mfaEnabled ? 'bg-success-bg text-success-text' : 'bg-surface text-text-secondary'}`}>
                  {mfaEnabled ? 'Enrolled' : 'Not Enrolled'}
                </span>
              </div>
              <p className="text-text-secondary">Clears stored authenticator factor so the user can re-enroll 2FA.</p>
              {!confirmMfa ? (
                <button
                  type="button"
                  onClick={() => setConfirmMfa(true)}
                  disabled={sec.isBusy || !mfaEnabled}
                  data-testid="superadmin_users_directory-security-mfa-reset-btn"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-3.5 py-2 font-bold text-danger-text hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  <ShieldAlert size={14} strokeWidth={2} />
                  <span>Reset MFA Token</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => void handleResetMfa()} disabled={sec.isBusy} data-testid="superadmin_users_directory-security-mfa-confirm" className="min-h-11 rounded-xl bg-danger px-3 py-2 font-bold text-on-danger cursor-pointer">Confirm Reset</button>
                  <button type="button" onClick={() => setConfirmMfa(false)} className="min-h-11 rounded-xl border border-border bg-surface px-3 py-2 font-semibold text-text-secondary cursor-pointer">Cancel</button>
                </div>
              )}
            </div>
          </div>

          {/* Active Sessions */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-text-primary">Active Sessions ({sec.detail?.activeSessions.length ?? 0})</p>
              {(sec.detail?.activeSessions.length ?? 0) > 0 && (
                !confirmRevokeAll ? (
                  <button type="button" onClick={() => setConfirmRevokeAll(true)} disabled={sec.isBusy} data-testid="superadmin_users_directory-security-revoke-all-btn" className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-danger bg-danger-bg px-3 py-1.5 font-bold text-danger-text cursor-pointer">
                    <LogOut size={14} strokeWidth={2} /> Revoke All
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => void handleRevokeAll()} disabled={sec.isBusy} className="min-h-11 rounded-xl bg-danger px-3 py-1.5 font-bold text-on-danger cursor-pointer">Confirm Revoke All</button>
                    <button type="button" onClick={() => setConfirmRevokeAll(false)} className="min-h-11 rounded-xl border border-border bg-surface px-3 py-1.5 text-text-secondary cursor-pointer">Cancel</button>
                  </div>
                )
              )}
            </div>
            {sec.isLoading ? (
              <p className="text-text-secondary">Loading active sessions…</p>
            ) : (sec.detail?.activeSessions.length ?? 0) === 0 ? (
              <p className="text-text-secondary">No active unexpired sessions.</p>
            ) : (
              <div className="space-y-2">
                {sec.detail?.activeSessions.map((s) => (
                  <div key={s.sessionId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-text-primary truncate">{s.device}</p>
                      <p className="text-text-secondary">Started {fmtTime(s.startedAt)} · Last seen {fmtTime(s.lastSeenAt)}</p>
                    </div>
                    <button type="button" onClick={() => void handleRevokeOne(s.sessionId)} disabled={sec.isBusy} className="min-h-11 rounded-lg border border-danger bg-danger-bg px-3 py-1 font-semibold text-danger-text cursor-pointer">Revoke</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Login History */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
            <p className="font-bold text-text-primary">Recent Login History ({sec.detail?.loginHistory.length ?? 0})</p>
            {(sec.detail?.loginHistory.length ?? 0) === 0 ? (
              <p className="text-text-secondary">No login attempts recorded yet.</p>
            ) : (
              <div className="space-y-1.5">
                {sec.detail?.loginHistory.map((la) => (
                  <div key={la.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2">
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary truncate">{la.device} · {la.browser} · {la.ip}</p>
                      <p className="text-text-secondary">{fmtTime(la.timestamp)}{la.failureReason ? ` — ${la.failureReason}` : ''}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full font-semibold ${la.status === 'SUCCESS' ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>{la.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
