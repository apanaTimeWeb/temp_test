'use client';
// RESPONSIBILITY: Accessible semantic table for Admin, Manager and Staff account security and live session controls.
import { useState, useMemo } from 'react';
import { SuperadminTablePagination } from '@/app/frontend_superadmin/components/SuperadminTablePagination';
import { Lock, Unlock, KeyRound, ShieldAlert, Laptop, Clock, ShieldCheck } from 'lucide-react';
import type { UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';

interface SuperadminUserSecurityAccountsTableProps {
  users: UserSecurityAccount[];
  onOpenSecurityModal: (user: UserSecurityAccount) => void;
  onToggleLock: (userId: string, reason?: string) => void;
  onTriggerPasswordReset: (userId: string) => void;
}

export default function SuperadminUserSecurityAccountsTable({
  users,
  onOpenSecurityModal,
  onToggleLock,
  onTriggerPasswordReset,
}: SuperadminUserSecurityAccountsTableProps) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const paginatedUsers = useMemo(() => {
    return users.slice(page * pageSize, (page + 1) * pageSize);
  }, [users, page, pageSize]);
  return (
    <div className="rounded-2xl border border-border bg-card shadow-md overflow-hidden">
      <div className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
            <KeyRound size={16} className="text-primary-text" />
            <span>Admin & Staff Account Security Directory</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">Live session counts, account locks, MFA enrollment, and password controls.</p>
        </div>
        <span className="text-xs text-primary-text font-semibold px-2.5 py-1 rounded-lg bg-primary-subtle border border-border shrink-0">
          {users.length} Authorized Accounts
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-surface text-text-primary border-b border-border font-bold uppercase tracking-wider text-xs whitespace-nowrap">
            <tr>
              <th scope="col" className="py-3 px-4">User Identity</th>
              <th scope="col" className="py-3 px-4">Assigned Role</th>
              <th scope="col" className="py-3 px-4">Tenant / Branch Scope</th>
              <th scope="col" className="py-3 px-4">Account Status</th>
              <th scope="col" className="py-3 px-4">MFA Setup</th>
              <th scope="col" className="py-3 px-4">Active Sessions</th>
              <th scope="col" className="py-3 px-4">Last Active</th>
              <th scope="col" className="py-3 px-4 min-w-[220px] text-right">Security Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-text-primary">
            {paginatedUsers.map((user) => (
              <tr key={user.id} className="hover:bg-surface motion-safe:transition-colors">
                {/* User Identity */}
                <td className="py-3 px-4">
                  <div className="font-bold text-text-primary text-sm">{user.name}</div>
                  <div className="text-xs text-text-secondary">{user.email}</div>
                  <div className="text-xs text-text-secondary font-mono">{user.phone}</div>
                </td>

                {/* Role */}
                <td className="py-3 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 font-semibold text-primary-text">
                    <ShieldCheck size={12} />
                    {user.roleName}
                  </span>
                  {user.hasTemporaryPermissions && (
                    <div className="text-xs text-warning-text mt-0.5" title={user.temporaryPermissionExpiry}>
                      ⚡ Temp Elevation Active
                    </div>
                  )}
                </td>

                {/* Tenant / Branch */}
                <td className="py-3 px-4">
                  {user.libraryName ? (
                    <div>
                      <div className="font-semibold text-text-primary">{user.libraryName}</div>
                      <div className="text-xs text-text-secondary">{user.branchName || 'All Assigned Branches'}</div>
                    </div>
                  ) : (
                    <span className="text-primary-text font-semibold">Global Platform Internal</span>
                  )}
                </td>

                {/* Status */}
                <td className="py-3 px-4 whitespace-nowrap">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                    user.isLocked
                      ? 'bg-danger-bg text-danger-text border border-danger'
                      : 'bg-success-bg text-success-text border border-success'
                  }`}>
                    {user.isLocked ? <Lock size={10} /> : <Unlock size={10} />}
                    {user.isLocked ? 'LOCKED' : 'ACTIVE'}
                  </span>
                </td>

                {/* MFA */}
                <td className="py-3 px-4 whitespace-nowrap">
                  {user.mfaEnabled ? (
                    <span className="text-success-text font-semibold">Enrolled & Verified</span>
                  ) : (
                    <span className="text-warning-text font-semibold">Pending Enrollment</span>
                  )}
                </td>

                {/* Sessions */}
                <td className="py-3 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 text-text-primary font-semibold">
                    <Laptop size={12} className="text-primary-text" />
                    {user.activeSessions.length} live
                  </span>
                </td>

                {/* Last Active */}
                <td className="py-3 px-4 whitespace-nowrap text-text-secondary">
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} className="text-text-secondary shrink-0" />
                    <span>{user.lastActive}</span>
                  </div>
                </td>

                {/* Single-line Horizontal Actions */}
                <td className="py-3 px-4 whitespace-nowrap text-right">
                  <div className="flex items-center justify-end gap-1.5 flex-nowrap whitespace-nowrap">
                    {/* Security Hub */}
                    <button
                      type="button"
                      onClick={() => onOpenSecurityModal(user)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover font-semibold cursor-pointer shrink-0"
                      title="Manage Sessions, MFA & Temp Elevation"
                    >
                      <KeyRound size={12} />
                      <span>Security & Sessions</span>
                    </button>

                    {/* Lock / Unlock Toggle */}
                    <button
                      type="button"
                      onClick={() => onToggleLock(user.id)}
                      className={`inline-flex items-center justify-center h-7 w-7 rounded-lg border motion-safe:transition-all cursor-pointer shrink-0 ${
                        user.isLocked
                          ? 'border-success bg-success-bg text-success-text hover:bg-success-bg'
                          : 'border-danger bg-danger-bg text-danger-text hover:bg-surface-hover'
                      }`}
                      title={user.isLocked ? 'Unlock Account' : 'Lock Account'}
                    >
                      {user.isLocked ? <Unlock size={12} /> : <Lock size={12} />}
                    </button>

                    {/* Password Reset */}
                    <button
                      type="button"
                      onClick={() => onTriggerPasswordReset(user.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-info bg-info-bg text-info-text hover:bg-info-bg font-semibold cursor-pointer shrink-0"
                      title="Dispatch Password Reset Link"
                    >
                      <span>Reset PWD</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SuperadminTablePagination
        page={page}
        pageSize={pageSize}
        totalItems={users.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        itemLabel="accounts"
      />
    </div>
  );
}
