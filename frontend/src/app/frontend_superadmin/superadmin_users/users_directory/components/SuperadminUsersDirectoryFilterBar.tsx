'use client';

import React from 'react';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import {
  CheckCircle,
  Filter,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';

interface SuperadminUsersDirectoryFilterBarProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  roleFilter: 'all' | 'SuperAdmin' | 'Admin' | 'Manager';
  setRoleFilter: (val: 'all' | 'SuperAdmin' | 'Admin' | 'Manager') => void;
  statusFilter: 'all' | 'Active' | 'Locked' | 'Suspended';
  setStatusFilter: (val: 'all' | 'Active' | 'Locked' | 'Suspended') => void;
  twoFactorFilter: 'all' | 'enabled' | 'disabled';
  setTwoFactorFilter: (val: 'all' | 'enabled' | 'disabled') => void;
  branchFilter: string;
  setBranchFilter: (val: string) => void;
  availableBranches: string[];
  hasActiveFilters: boolean;
  resetAllFilters: () => void;
  filteredCount: number;
  totalCount: number;
}

export default function SuperadminUsersDirectoryFilterBar({
  searchQuery,
  setSearchQuery,
  roleFilter,
  setRoleFilter,
  statusFilter,
  setStatusFilter,
  twoFactorFilter,
  setTwoFactorFilter,
  branchFilter,
  setBranchFilter,
  availableBranches,
  hasActiveFilters,
  resetAllFilters,
  filteredCount,
  totalCount,
}: SuperadminUsersDirectoryFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 p-4 rounded-2xl bg-card border border-border shadow-sm backdrop-blur-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" />
          <input id="sup-users-directory-filter-bar-search-query" name="sup-users-directory-filter-bar-search-query"
            maxLength={100}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search user by name, username, email, phone, branch, role..."
            className="w-full rounded-xl border border-border bg-input pl-10 pr-9 py-2 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring motion-safe:transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            >
              <X size={14} className="text-danger-text" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <Filter size={13} className="absolute left-2.5 text-primary-text pointer-events-none" />
            <select id="sup-users-directory-filter-bar-role-filter" name="sup-users-directory-filter-bar-role-filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as SuperadminUsersDirectoryFilterBarProps['roleFilter'])}
              aria-label="Filter by role"
              className="rounded-xl border border-border bg-input pl-7 pr-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none motion-safe:transition-colors cursor-pointer"
            >
              <option value="all">All Roles</option>
              <option value="SuperAdmin">SuperAdmin</option>
              <option value="Admin">Tenant Admin</option>
              <option value="Manager">Manager</option>
            </select>
          </div>

          <div className="relative flex items-center">
            <CheckCircle size={13} className="absolute left-2.5 text-success-text pointer-events-none" />
            <select id="sup-users-directory-filter-bar-status-filter" name="sup-users-directory-filter-bar-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as SuperadminUsersDirectoryFilterBarProps['statusFilter'])}
              aria-label="Filter by status"
              className="rounded-xl border border-border bg-input pl-7 pr-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none motion-safe:transition-colors cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Locked">Locked</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          <div className="relative flex items-center">
            <ShieldCheck size={13} className="absolute left-2.5 text-info-text pointer-events-none" />
            <select id="sup-users-directory-filter-bar-two-factor-filter" name="sup-users-directory-filter-bar-two-factor-filter"
              value={twoFactorFilter}
              onChange={(e) => setTwoFactorFilter(e.target.value as SuperadminUsersDirectoryFilterBarProps['twoFactorFilter'])}
              aria-label="Filter by 2FA"
              className="rounded-xl border border-border bg-input pl-7 pr-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none motion-safe:transition-colors cursor-pointer"
            >
              <option value="all">All 2FA</option>
              <option value="enabled">2FA Enabled</option>
              <option value="disabled">2FA Disabled</option>
            </select>
          </div>

          {availableBranches.length > 0 && (
            <div className="min-w-[180px]">
              <SearchableCombobox
                aria-label="Filter by branch"
                options={[
                  { value: 'all', label: 'All Branches' },
                  ...availableBranches.map((b): ComboboxOption => ({
                    value: b,
                    label: b,
                  })),
                ]}
                value={branchFilter}
                onChange={setBranchFilter}
                placeholder="All Branches"
                searchPlaceholder="Search branch..."
                clearable={false}
                countLabel="branches"
              />
            </div>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-2.5 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
              title="Reset all active search and filters"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-text-secondary pt-1 border-t border-border">
        <span>
          Showing <strong className="text-text-primary">{filteredCount}</strong> of {totalCount} accounts
        </span>
        {hasActiveFilters && <span className="text-primary-text font-medium">Filters Applied</span>}
      </div>
    </div>
  );
}
