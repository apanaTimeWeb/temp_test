'use client';

import { useState, useMemo } from 'react';
import { SuperadminTablePagination } from '@/app/frontend_superadmin/components/SuperadminTablePagination';
import { ShieldAlert, Search, CheckCircle2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import type { MfaEnrollmentAccount } from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaPolicyPanelsComponentTypes';

interface SuperadminSecurityMfaAccountsTableProps {
  accounts: MfaEnrollmentAccount[];
}

export default function SuperadminSecurityMfaAccountsTable({
  accounts,
}: SuperadminSecurityMfaAccountsTableProps) {
  const [accountSearch, setAccountSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | 'SuperAdmin' | 'Admin'>('All');

  const filteredAccounts = accounts.filter((acc) => {
    const matchesRole = roleFilter === 'All' || acc.role === roleFilter;
    const matchesSearch =
      acc.name.toLowerCase().includes(accountSearch.toLowerCase()) ||
      acc.email.toLowerCase().includes(accountSearch.toLowerCase());
    return matchesRole && matchesSearch;
  });

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const paginatedAccounts = useMemo(() => {
    return filteredAccounts.slice(page * pageSize, (page + 1) * pageSize);
  }, [filteredAccounts, page, pageSize]);

  return (
    <div className="p-5 sm:p-6 bg-surface border border-border rounded-2xl space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
            <ShieldAlert size={18} className="shrink-0 text-success-text" />
            <span>Administrator MFA Enrollment &amp; Compliance Status</span>
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Live status of SuperAdmin break-glass accounts, operations leads, and tenant administrators.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search size={14} className="absolute left-3 top-2.5 text-text-secondary" />
            <input maxLength={100}
              type="search"
              aria-label="Search administrator accounts"
              value={accountSearch}
              onChange={(e) => { setAccountSearch(e.target.value); setPage(0); }}
              placeholder="Search admin name/email..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-input border border-border text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            />
          </div>
          <select
            aria-label="Filter by role scope"
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value as 'All' | 'SuperAdmin' | 'Admin'); setPage(0); }}
            className="px-2.5 py-1.5 text-xs rounded-xl bg-input border border-border text-text-primary focus:outline-none focus:border-border-focus"
          >
            <option value="All">All Roles</option>
            <option value="SuperAdmin">SuperAdmin</option>
            <option value="Admin">Admin</option>
          </select>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-xs text-text-primary">
          <thead className="bg-card text-text-secondary font-semibold uppercase tracking-wider border-b border-border whitespace-nowrap">
            <tr>
              <th className="py-2.5 px-3">Administrator Account</th>
              <th className="py-2.5 px-3">Role Scope</th>
              <th className="py-2.5 px-3">MFA Method</th>
              <th className="py-2.5 px-3">Enrolled At</th>
              <th className="py-2.5 px-3">Last Verified</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono">
            {paginatedAccounts.map((acc) => {
              const isSuper = acc.role === 'SuperAdmin';
              const isEnforced = acc.status === 'Enforced';
              return (
                <tr key={acc.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="py-3 px-3 font-sans whitespace-nowrap">
                    <p className="font-bold text-text-primary">{acc.name}</p>
                    <p className="text-xs text-text-secondary">{acc.email}</p>
                  </td>
                  <td className="py-3 px-3 font-sans whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${
                        isSuper
                          ? 'bg-danger-bg border border-danger/30 text-danger-text'
                          : 'bg-primary-subtle border border-border text-primary-text'
                      }`}
                    >
                      {acc.role}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-sans text-text-primary whitespace-nowrap">{acc.method}</td>
                  <td className="py-3 px-3 text-text-secondary whitespace-nowrap">{acc.enrolledAt}</td>
                  <td className="py-3 px-3 text-text-secondary font-sans whitespace-nowrap">{acc.lastVerified}</td>
                  <td className="py-3 px-3 font-sans whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                        isEnforced
                          ? 'bg-success-bg text-success-text border border-success/25'
                          : acc.status === 'Active'
                          ? 'bg-info-bg text-info-text border border-border'
                          : 'bg-warning-bg text-warning-text border border-warning/25'
                      }`}
                    >
                      {isEnforced ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                      {acc.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-sans whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toast.info(`MFA challenge verification sent to ${acc.email}`, { id: `mfa-test-${acc.id}` })}
                      className="px-2.5 py-1 rounded-lg border border-border bg-primary-subtle hover:bg-primary hover:text-on-primary text-xs font-semibold text-primary-text active:scale-95 motion-safe:transition-all cursor-pointer shadow-xs"
                    >
                      Test Auth
                    </button>
                  </td>
                </tr>
              );
            })}
            {filteredAccounts.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center font-sans text-text-secondary">
                  No MFA enrollment records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <SuperadminTablePagination
        page={page}
        pageSize={pageSize}
        totalItems={filteredAccounts.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        itemLabel="accounts"
      />
    </div>
  );
}