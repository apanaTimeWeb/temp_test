'use client';

import SuperadminSecurityLoginSecurityPagination from '@/app/frontend_superadmin/superadmin_security/security_login_security/components/SuperadminSecurityLoginSecurityPagination';
import { UserX, CheckCircle2, Send } from 'lucide-react';
import type { LockedAccountRecord } from '@/app/frontend_superadmin/superadmin_security/security_login_security/types/SuperadminSecurityLoginSecurityTypes';

export type LockedAccount = LockedAccountRecord;

interface SuperadminSecurityLoginSecurityLockedAccountsTableProps {
  lockedAccounts: readonly LockedAccountRecord[];
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (nextZeroIndexed: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  unlockingId?: string | null;
  sendingRecoveryId?: string | null;
  onUnlockAccount: (id: string, email: string) => void;
  onSendRecoveryLink: (id: string, email: string) => void;
}

export default function SuperadminSecurityLoginSecurityLockedAccountsTable({
  lockedAccounts,
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  unlockingId = null,
  sendingRecoveryId = null,
  onUnlockAccount,
  onSendRecoveryLink,
}: SuperadminSecurityLoginSecurityLockedAccountsTableProps) {
  return (
    <div className="p-5 sm:p-6 border border-danger-border bg-surface rounded-2xl shadow-card space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-danger-bg border border-danger-border text-danger-text shrink-0">
            <UserX size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-text-primary">
              Locked Accounts &amp; Recovery Operations
            </h3>
            <p className="text-xs text-text-secondary">
              Accounts locked due to brute-force limits. SuperAdmin can unlock directly or dispatch secure reset links.
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-danger-bg border border-danger-border text-danger-text shrink-0 self-start sm:self-auto">
          {totalItems} Accounts Currently Locked
        </span>
      </div>

      {lockedAccounts.length === 0 ? (
        <div className="text-center py-6 text-xs text-text-secondary">
          <CheckCircle2 size={24} className="mx-auto mb-2 text-success-text" aria-hidden="true" />
          No accounts currently locked out. All administrator logins operating normally.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-xs text-text-primary">
              <thead className="bg-card text-text-secondary font-semibold uppercase tracking-wider border-b border-border whitespace-nowrap">
                <tr>
                  <th scope="col" className="py-2.5 px-3">Locked Account</th>
                  <th scope="col" className="py-2.5 px-3">Role</th>
                  <th scope="col" className="py-2.5 px-3">Failed Attempts</th>
                  <th scope="col" className="py-2.5 px-3">Locked At</th>
                  <th scope="col" className="py-2.5 px-3">Trigger IP</th>
                  <th scope="col" className="py-2.5 px-3">Reason</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Recovery Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono">
                {lockedAccounts.map((acc) => {
                  const isUnlocking = unlockingId === acc.id;
                  const isSending = sendingRecoveryId === acc.id;
                  return (
                    <tr key={acc.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                      <td className="py-3 px-3 font-sans font-bold text-text-primary whitespace-nowrap">{acc.email}</td>
                      <td className="py-3 px-3 font-sans whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-xs bg-card border border-border text-text-primary">
                          {acc.role}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-danger-text font-bold whitespace-nowrap">{acc.failedCount} failures</td>
                      <td className="py-3 px-3 text-text-secondary whitespace-nowrap">{acc.lockedAt}</td>
                      <td className="py-3 px-3 text-text-primary whitespace-nowrap">{acc.ip}</td>
                      <td className="py-3 px-3 font-sans text-text-secondary">{acc.reason}</td>
                      <td className="py-3 px-3 text-right font-sans whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isUnlocking || isSending}
                            onClick={() => onUnlockAccount(acc.id, acc.email)}
                            className="px-3 py-1 rounded-lg border border-success-border bg-success-bg hover:opacity-90 text-xs font-semibold text-success-text motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer shadow-xs disabled:opacity-50"
                          >
                            {isUnlocking ? 'Unlocking...' : 'Unlock'}
                          </button>
                          <button
                            type="button"
                            disabled={isUnlocking || isSending}
                            onClick={() => onSendRecoveryLink(acc.id, acc.email)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-border bg-primary-subtle hover:opacity-90 text-xs font-semibold text-primary-text motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer shadow-xs disabled:opacity-50"
                          >
                            <Send size={11} aria-hidden="true" />
                            <span>{isSending ? 'Sending...' : 'Send Link'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <SuperadminSecurityLoginSecurityPagination
            page={Math.max(0, page - 1)}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            itemLabel="locked accounts"
          />
        </div>
      )}
    </div>
  );
}
