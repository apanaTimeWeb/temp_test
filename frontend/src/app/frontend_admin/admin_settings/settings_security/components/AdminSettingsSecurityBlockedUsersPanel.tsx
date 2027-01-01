'use client';
// RESPONSIBILITY: Displays tenant staff/manager accounts and supports live Lock / Unlock mutations.
// DATA FLOW: AdminSettingsSecurityPage -> useAdminSecurityManagedUsers -> PATCH /api/v1/admin/settings/security/users/:id/status.

import { useAdminSecurityManagedUsers } from '@/app/frontend_admin/admin_settings/settings_security/hooks/useAdminSettingsSecurityPanels';
import { resolveAdminSettingsSecurityErrorMessage } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import type { AdminSecurityManagedUserRecord } from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import { getCurrentUser } from '@/lib/auth';
import { Loader2, Lock, Search, Unlock, UserRoundCheck, UserRoundX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export function AdminSecurityBlockedUsersPanel() {
  const t = useTranslations('ADMIN_SECURITY');
  const currentUser = getCurrentUser('admin');
  const currentUserId = (currentUser?.userId ?? currentUser?.id)?.toLowerCase() ?? null;
  const { users, isLoading, isError, error, reload, isUpdating, toggleUserStatus } = useAdminSecurityManagedUsers();
  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('blockedQ', '');
  const [page, setPage] = useAdminApplicationInfrastructureUrlQueryState<number>('blockedPage', 0);
  const [pageSize, setPageSize] = useAdminApplicationInfrastructureUrlQueryState<number>('blockedSize', 10);
  const [pendingAction, setPendingAction] = useState<{
    user: AdminSecurityManagedUserRecord;
    nextStatus: 'ACTIVE' | 'LOCKED';
  } | null>(null);
  const [reason, setReason] = useState('');

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [users, searchQuery]);

  const paginatedUsers = useMemo(
    () => filteredUsers.slice(page * pageSize, (page + 1) * pageSize),
    [filteredUsers, page, pageSize],
  );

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
      toast.error(
        resolveAdminSettingsSecurityErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('TOAST_USER_STATUS_ERROR'),
        }),
        { id: 'admin-security-user-status-error' },
      );
    }
  };

  return (
    <section className="admin-card p-6" aria-labelledby="admin-security-blocked-users-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="admin-security-blocked-users-title" className="text-base font-semibold text-text-primary">
          {t('BLOCKED_USERS_TITLE')}
        </h2>
        <div className="relative min-w-56 max-w-sm">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input id="adm-settings-security-blocked-users-panel-search-query" name="adm-settings-security-blocked-users-panel-search-query"
            type="text"
            maxLength={100}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
            placeholder={t('SEARCH_ACCOUNTS_PLACEHOLDER')}
            className="min-h-11 w-full rounded-lg border border-border bg-card py-1.5 ps-9 pe-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring"
          />
        </div>
      </div>

      {isError && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          <span>{resolveAdminSettingsSecurityErrorMessage(error, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('ERROR_LOAD_USERS') })}</span>
          <button type="button" onClick={() => void reload()} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover">
            {t('RETRY')}
          </button>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {isLoading && users.length === 0 ? (
          <div role="status" className="p-6 text-center text-sm text-text-secondary">{t('BLOCKED_LOADING')}</div>
        ) : filteredUsers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-secondary">
            {t('BLOCKED_EMPTY')}
          </div>
        ) : (
          paginatedUsers.map((user) => {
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
                        {locked ? t('ACCOUNT_STATUS_LOCKED') : t('ACCOUNT_STATUS_ACTIVE')}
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
                    disabled={isUpdating || (currentUserId !== null && user.id.toLowerCase() === currentUserId)}
                    title={currentUserId !== null && user.id.toLowerCase() === currentUserId ? t('BLOCKED_SELF_LOCK_TOOLTIP') : undefined}
                    onClick={() => {
                      setReason('');
                      setPendingAction({ user, nextStatus: 'LOCKED' });
                    }}
                    data-testid={`admin_security-AdminSettingsSecurityMain-control-lock-${user.id}`}
                    className="admin-btn-ghost-danger inline-flex min-h-11 items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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

      {filteredUsers.length > 0 && (
        <AdminTablePagination
          page={page}
          pageSize={pageSize}
          totalCount={filteredUsers.length}
          onPageChange={setPage}
          onPageSizeChange={(newSize: number) => {
            setPageSize(newSize);
            setPage(0);
          }}
        />
      )}

      {pendingAction && (
        <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isUpdating) setPendingAction(null); }}>
          <DialogContent className="relative w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog">
            <DialogTitle className="text-lg font-bold text-text-primary">
              {pendingAction.nextStatus === 'LOCKED' ? t('BLOCKED_DIALOG_LOCK_TITLE') : t('BLOCKED_DIALOG_UNLOCK_TITLE')}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-text-secondary">
              {pendingAction.nextStatus === 'LOCKED'
                ? t('BLOCKED_DIALOG_LOCK_DESC', { name: pendingAction.user.displayName })
                : t('BLOCKED_DIALOG_UNLOCK_DESC', { name: pendingAction.user.displayName })}
            </DialogDescription>

            {pendingAction.nextStatus === 'LOCKED' && (
              <div className="mt-4">
                <label htmlFor="sec-lock-reason" className="block text-xs font-semibold text-text-secondary">
                  {t('BLOCKED_REASON_LABEL')}
                </label>
                <input
                  id="sec-lock-reason"
                  type="text"
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t('BLOCKED_REASON_PLACEHOLDER')}
                  className="admin-input mt-1 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary"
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
                {t('CANCEL')}
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleConfirm()}
                data-testid="admin_security-confirm-user-status-btn"
                className={`inline-flex min-h-11 min-w-28 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50 ${
                  pendingAction.nextStatus === 'LOCKED' ? 'bg-danger text-on-danger hover:opacity-90' : 'bg-primary text-on-primary hover:bg-primary-hover'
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
