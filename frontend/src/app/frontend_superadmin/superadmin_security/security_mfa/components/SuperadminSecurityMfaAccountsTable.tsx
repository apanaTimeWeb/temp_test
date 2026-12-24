'use client';

import SuperadminSecurityMfaPagination from '@/app/frontend_superadmin/superadmin_security/security_mfa/components/SuperadminSecurityMfaPagination';
import { ShieldAlert, Search, CheckCircle2, Clock } from 'lucide-react';
import type { MfaEnrollmentAccount } from '@/app/frontend_superadmin/superadmin_security/security_mfa/types/SuperadminSecurityMfaPolicyPanelsComponentTypes';

interface SuperadminSecurityMfaAccountsTableProps {
  accounts: readonly MfaEnrollmentAccount[];
  totalItems: number;
  page: number;
  pageSize: number;
  search: string;
  roleFilter: 'All' | 'SuperAdmin' | 'Admin';
  testingAccountId?: string | null;
  onSearchChange: (value: string) => void;
  onRoleChange: (role: 'All' | 'SuperAdmin' | 'Admin') => void;
  onPageChange: (nextZeroIndexed: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  onTestAuth: (id: string) => void;
}

export default function SuperadminSecurityMfaAccountsTable({
  accounts,
  totalItems,
  page,
  pageSize,
  search,
  roleFilter,
  testingAccountId = null,
  onSearchChange,
  onRoleChange,
  onPageChange,
  onPageSizeChange,
  onTestAuth,
}: SuperadminSecurityMfaAccountsTableProps) {
  return (
    <div className="p-5 sm:p-6 bg-surface border border-border rounded-2xl space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
            <ShieldAlert size={18} className="shrink-0 text-success-text" aria-hidden="true" />
            <span>Administrator MFA Enrollment &amp; Compliance Status</span>
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Live status of SuperAdmin break-glass accounts, operations leads, and tenant administrators.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input
              id="security-mfa-enrollment-search"
              name="enrollmentSearch"
              maxLength={100}
              type="search"
              aria-label="Search administrator accounts"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search admin name/email..."
              className="w-full min-h-11 pl-9 pr-3 py-2 text-xs rounded-xl bg-input border border-border text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-focus-ring"
            />
          </div>
          <select
            id="security-mfa-enrollment-role"
            name="enrollmentRole"
            aria-label="Filter by role scope"
            value={roleFilter}
            onChange={(e) => onRoleChange(e.target.value as 'All' | 'SuperAdmin' | 'Admin')}
            className="min-h-11 px-2.5 py-2 text-xs rounded-xl bg-input border border-border text-text-primary focus:outline-none focus:border-border-focus"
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
              <th scope="col" className="py-2.5 px-3">Administrator Account</th>
              <th scope="col" className="py-2.5 px-3">Role Scope</th>
              <th scope="col" className="py-2.5 px-3">MFA Method</th>
              <th scope="col" className="py-2.5 px-3">Enrolled At</th>
              <th scope="col" className="py-2.5 px-3">Last Verified</th>
              <th scope="col" className="py-2.5 px-3">Status</th>
              <th scope="col" className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border font-mono">
            {accounts.map((acc) => {
              const isSuper = acc.role === 'SuperAdmin';
              const isEnforced = acc.status === 'Enforced';
              const isTesting = testingAccountId === acc.id;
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
                          ? 'bg-danger-bg border border-danger text-danger-text'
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
                          ? 'bg-success-bg text-success-text border border-success'
                          : acc.status === 'Active'
                          ? 'bg-info-bg text-info-text border border-border'
                          : 'bg-warning-bg text-warning-text border border-warning'
                      }`}
                    >
                      {isEnforced ? <CheckCircle2 size={11} aria-hidden="true" /> : <Clock size={11} aria-hidden="true" />}
                      {acc.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-sans whitespace-nowrap">
                    <button
                      type="button"
                      disabled={isTesting}
                      onClick={() => onTestAuth(acc.id)}
                      className="inline-flex min-h-11 items-center justify-center px-3 py-2 rounded-lg border border-border bg-primary-subtle hover:bg-primary hover:text-on-primary text-xs font-semibold text-primary-text motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      {isTesting ? 'Sending...' : 'Test Auth'}
                    </button>
                  </td>
                </tr>
              );
            })}
            {accounts.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center font-sans text-text-secondary">
                  No MFA enrollment records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <SuperadminSecurityMfaPagination
        page={Math.max(0, page - 1)}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        itemLabel="MFA enrollments"
      />
    </div>
  );
}
