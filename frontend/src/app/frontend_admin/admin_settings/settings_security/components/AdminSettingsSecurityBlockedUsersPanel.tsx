'use client';
// RESPONSIBILITY: Displays tenant staff/manager accounts and supports live Lock / Unlock mutations.
// DATA FLOW: AdminSettingsSecurityPage -> useAdminSecurityManagedUsers -> PATCH /api/v1/admin/settings/security/users/:id/status.

import { useAdminSecurityManagedUsers } from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecurityPanels';
import type { AdminSecurityManagedUserRecord } from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { displayValue } from '@/lib/display_value';
import { Loader2, Lock, Unlock, UserRoundCheck, UserRoundX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

export function AdminSecurityBlockedUsersPanel() {
  const t = useTranslations('ADMIN_SECURITY');
  const { users, isLoading, isError, error, reload, isUpdating, toggleUserStatus } = useAdminSecurityManagedUsers();
  const [pendingAction, setPendingAction] = useState<{
    user: AdminSecurityManagedUserRecord;
    nextStatus: 'ACTIVE' | 'LOCKED';
  } | null>(null);
  const [reason, setReason] = useState('');

  const handleConfirm = async () => {
    if (!pendingAction) return;
    try {
      await toggleUserStatus(
        pendingAction.user.id,
        pendingAction.nextStatus,
        pendingAction.nextStatus === 'LOCKED' ? reason.trim() || undefined : undefined,
      );
      toast.success(
        pendingAction.nextStatus === 'LOCKED'
          ? `${pendingAction.user.displayName} account locked`
          : `${pendingAction.user.displayName} account unlocked`,
        { id: `admin-security-user-status-${pendingAction.user.id}` },
      );
      setPendingAction(null);
      setReason('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update account lock status', {
        id: 'admin-security-user-status-error',
      });
    }
  };

  return (
    <section className="admin-card p-6" aria-labelledby="admin-security-blocked-users-title">
      <h2 id="admin-security-blocked-users-title" className="text-section-title font-semibold text-text-primary">
        {t('BLOCKED_USERS_TITLE')}
      </h2>

      {isError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{error instanceof Error ? error.message : 'Failed to load staff accounts'}</span>
          <button type="button" onClick={() => void reload()} className="inline-flex min-h-11 items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            Retry
          </button>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {isLoading && users.length === 0 ? (
          <div role="status" className="p-6 text-center text-sm text-text-secondary">Loading tenant accounts...</div>
        ) : users.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-secondary">
            No staff or manager accounts found for this library.
          </div>
        ) : (
          users.map((user) => {
            const locked = user.status === 'LOCKED';
            const StatusIcon = locked ? UserRoundX : UserRoundCheck;
            return (
              <article key={user.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${locked ? 'bg-danger-bg text-danger-text' : 'bg-success-bg text-success-text'}`}
                    aria-hidden="true"
                  >
                    <StatusIcon size={18} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-text-primary">
                      {displayValue(user.displayName)}{' '}
                      <span className={`admin-badge ${locked ? 'admin-badge-danger' : 'admin-badge-success'}`}>
                        {locked ? 'Locked' : 'Active'}
                      </span>
                    </h3>
                    <p className="mt-1 break-words text-sm text-text-secondary">
                      {displayValue(user.email)} · {displayValue(user.role)}
                      {locked && user.lockReason ? ` · ${user.lockReason}` : ''}
                    </p>
                  </div>
                </div>
                {locked ? (
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => {
                      setReason('');
                      setPendingAction({ user, nextStatus: 'ACTIVE' });
                    }}
                    data-testid={`admin_security-AdminSettingsSecurityMain-control-unlock-${user.id}`}
                    className="admin-btn-primary inline-flex min-h-11 items-center gap-2"
                  >
                    <Unlock size={18} strokeWidth={2} aria-hidden="true" />
                    <span>{t('UNLOCK_ACCOUNT')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => {
                      setReason('');
                      setPendingAction({ user, nextStatus: 'LOCKED' });
                    }}
                    data-testid={`admin_security-AdminSettingsSecurityMain-control-lock-${user.id}`}
                    className="admin-btn-ghost-danger inline-flex min-h-11 items-center gap-2"
                  >
                    <Lock size={18} strokeWidth={2} aria-hidden="true" />
                    <span>{t('LOCK_ACCOUNT')}</span>
                  </button>
                )}
              </article>
            );
          })
        )}
      </div>

      {pendingAction && (
        <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isUpdating) setPendingAction(null); }}>
          <DialogContent className="relative w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog">
            <DialogTitle className="text-lg font-bold text-text-primary">
              {pendingAction.nextStatus === 'LOCKED' ? 'Lock Staff Account' : 'Unlock Staff Account'}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-text-secondary">
              {pendingAction.nextStatus === 'LOCKED'
                ? `Locking ${pendingAction.user.displayName} immediately revokes all active sessions.`
                : `Restore sign-in access for ${pendingAction.user.displayName}.`}
            </DialogDescription>

            {pendingAction.nextStatus === 'LOCKED' && (
              <div className="mt-4">
                <label htmlFor="sec-lock-reason" className="block text-xs font-semibold text-text-secondary">
                  Reason (optional)
                </label>
                <input
                  id="sec-lock-reason"
                  type="text"
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Suspicious activity or temporary suspension"
                  className="admin-input mt-1 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary"
                />
              </div>
            )}

            <DialogFooter className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                disabled={isUpdating}
                className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleConfirm()}
                data-testid="admin_security-confirm-user-status-btn"
                className={`inline-flex min-h-11 min-w-28 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-on-primary disabled:opacity-50 ${
                  pendingAction.nextStatus === 'LOCKED' ? 'bg-danger hover:opacity-90' : 'bg-primary hover:bg-primary-hover'
                }`}
              >
                {isUpdating && <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" />}
                <span>{pendingAction.nextStatus === 'LOCKED' ? t('LOCK_ACCOUNT') : t('UNLOCK_ACCOUNT')}</span>
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}

export default AdminSecurityBlockedUsersPanel;
