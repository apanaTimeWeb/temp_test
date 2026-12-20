'use client';
// RESPONSIBILITY: Accessible semantic table for Admin, Manager and Staff account security and live session controls.
import { useState, useMemo } from 'react';
import SuperadminUsersRolesPagination from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminUsersRolesPagination';
import { Lock, Unlock, KeyRound, Laptop, Clock, ShieldCheck } from 'lucide-react';
import type { UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';

interface SuperadminUserSecurityAccountsTableProps {
  users: UserSecurityAccount[];
  onOpenSecurityModal: (user: UserSecurityAccount) => void;
  onToggleLock: (userId: string, reason?: string) => void;
  onTriggerPasswordReset: (userId: string) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  statusFilter?: 'all' | 'active' | 'locked';
  onStatusFilterChange?: (status: 'all' | 'active' | 'locked') => void;
  page?: number;
  pageSize?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

export default function SuperadminUserSecurityAccountsTable({
  users,
  onOpenSecurityModal,
  onToggleLock,
  onTriggerPasswordReset,
  searchQuery = '',
  onSearchChange,
  statusFilter = 'all',
  onStatusFilterChange,
  page: controlledPage,
  pageSize: controlledPageSize,
  totalItems: controlledTotalItems,
  onPageChange,
  onPageSizeChange,
}: SuperadminUserSecurityAccountsTableProps) {
  const [localPage, setLocalPage] = useState(0);
  const [localPageSize, setLocalPageSize] = useState(10);

  const isServerPaged = typeof controlledTotalItems === 'number' && typeof onPageChange === 'function';
  const page = isServerPaged ? (controlledPage ?? 0) : localPage;
  const pageSize = isServerPaged ? (controlledPageSize ?? 10) : localPageSize;
  const totalItems = isServerPaged ? controlledTotalItems : users.length;
  const handlePageChange = onPageChange ?? setLocalPage;
  const handlePageSizeChange = onPageSizeChange ?? setLocalPageSize;

  const displayedUsers = useMemo(() => {
    if (isServerPaged) return users;
    return users.slice(page * pageSize, (page + 1) * pageSize);
  }, [isServerPaged, users, page, pageSize]);

  return (
    <div className="rounded-2xl border border-border bg-card shadow-md overflow-hidden">
      <div className="p-4 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
            <KeyRound size={16} className="text-primary-text" />
            <span>Admin & Staff Account Security Directory</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">Live session counts, account locks, MFA enrollment, and password controls.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSearchChange && (
            <input
              maxLength={250}
              type="search"
              placeholder="Search accounts..."
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                handlePageChange(0);
              }}
              className="rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus outline-none"
            />
          )}
          {onStatusFilterChange && (
            <select
              aria-label="Filter account status"
              value={statusFilter}
              onChange={(e) => {
                onStatusFilterChange(e.target.value as 'all' | 'active' | 'locked');
                handlePageChange(0);
              }}
              className="rounded-xl border border-border bg-input px-2.5 py-1.5 text-xs text-text-primary"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="locked">Locked</option>
            </select>
          )}
          <span className="text-xs text-primary-text font-semibold px-2.5 py-1 rounded-lg bg-primary-subtle border border-border shrink-0">
            {totalItems} Authorized Accounts
          </span>
        </div>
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
            {displayedUsers.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-text-secondary">
                  No user security accounts matched your filters.
                </td>
              </tr>
            ) : (
              displayedUsers.map((user) => (
                <tr key={user.id} className="hover:bg-surface motion-safe:transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-bold text-text-primary text-sm">{user.name}</div>
                    <div className="text-xs text-text-secondary">{user.email}</div>
                    <div className="text-xs text-text-secondary font-mono">{user.phone}</div>
                  </td>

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

                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                      user.isLocked
                        ? 'bg-danger-bg text-danger-text border border-danger-border'
                        : 'bg-success-bg text-success-text border border-success-border'
                    }`}>
                      {user.isLocked ? <Lock size={10} /> : <Unlock size={10} />}
                      {user.isLocked ? 'LOCKED' : 'ACTIVE'}
                    </span>
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap">
                    {user.mfaEnabled ? (
                      <span className="text-success-text font-semibold">Enrolled & Verified</span>
                    ) : (
                      <span className="text-warning-text font-semibold">Pending Enrollment</span>
                    )}
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 text-text-primary font-semibold">
                      <Laptop size={12} className="text-primary-text" />
                      {user.activeSessions.length} live
                    </span>
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap text-text-secondary">
                    <div className="flex items-center gap-1.5">
                      <Clock size={12} className="text-text-secondary shrink-0" />
                      <span>{user.lastActive}</span>
                    </div>
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1.5 flex-nowrap whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenSecurityModal(user)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover font-semibold cursor-pointer shrink-0"
                        title="Manage Sessions, MFA & Temp Elevation"
                      >
                        <KeyRound size={12} />
                        <span>Security & Sessions</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleLock(user.id)}
                        className={`inline-flex items-center justify-center h-7 w-7 rounded-lg border motion-safe:transition-all cursor-pointer shrink-0 ${
                          user.isLocked
                            ? 'border-success-border bg-success-bg text-success-text hover:bg-success-bg'
                            : 'border-danger-border bg-danger-bg text-danger-text hover:bg-surface-hover'
                        }`}
                        title={user.isLocked ? 'Unlock Account' : 'Lock Account'}
                      >
                        {user.isLocked ? <Unlock size={12} /> : <Lock size={12} />}
                      </button>

                      <button
                        type="button"
                        onClick={() => onTriggerPasswordReset(user.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-info-border bg-info-bg text-info-text hover:bg-info-bg font-semibold cursor-pointer shrink-0"
                        title="Dispatch Password Reset Link"
                      >
                        <span>Reset PWD</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <SuperadminUsersRolesPagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={handlePageChange}
        onPageSizeChange={(size) => {
          handlePageSizeChange(size);
          handlePageChange(0);
        }}
        itemLabel="accounts"
      />
    </div>
  );
}
