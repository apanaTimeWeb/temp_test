'use client';

import React from 'react';
import {
  CheckCircle,
  Download,
  FileSpreadsheet,
  MessageSquare,
  Printer,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import type { SuperadminUserData } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';
import SuperadminUsersDirectoryFilterBar from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryFilterBar';

interface SuperadminUsersDirectoryHeroControlsProps {
  t: (key: string, values?: Record<string, string | number>) => string;
  users: SuperadminUserData[];
  filteredUsers: SuperadminUserData[];
  totalUsers?: number;
  activeCountOverride?: number;
  twoFactorCountOverride?: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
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
  onOpenInvite: () => void;
  onOpenBulkWhatsApp: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrintRoster: () => void;
}

export default function SuperadminUsersDirectoryHeroControls({
  t,
  users,
  filteredUsers,
  totalUsers,
  activeCountOverride,
  twoFactorCountOverride,
  onRefresh,
  isRefreshing,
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
  onOpenInvite,
  onOpenBulkWhatsApp,
  onExportCsv,
  onExportExcel,
  onPrintRoster,
}: SuperadminUsersDirectoryHeroControlsProps) {
  const activeCount = activeCountOverride ?? users.filter((u) => u.status === 'Active').length;
  const twoFactorCount = twoFactorCountOverride ?? users.filter((u) => u.twoFactor).length;
  const effectiveTotal = totalUsers ?? users.length;

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-card border border-border shadow-sm backdrop-blur-sm">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-subtle border border-border text-primary-text shadow-sm">
            <Users size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">{t('COPY.USERS_ACCESS_CONTROL')}</h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success whitespace-nowrap shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                <span>RBAC Active</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary mt-0.5">{t('COPY.USERS_OVERVIEW_SUMMARY')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover text-xs sm:text-sm font-semibold motion-safe:transition-all cursor-pointer shadow-sm disabled:opacity-50"
              title="Refresh users directory"
            >
              <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenInvite}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs sm:text-sm font-semibold motion-safe:transition-all cursor-pointer shadow-sm"
            title="Invite or provision new admin/staff user"
            data-testid="superadmin-users-invite-user-btn"
          >
            <UserPlus size={14} />
            <span>Invite Staff</span>
          </button>
          <button
            type="button"
            onClick={onOpenBulkWhatsApp}
            disabled={filteredUsers.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-success bg-success-bg text-success-text hover:bg-surface-hover text-xs sm:text-sm font-semibold motion-safe:transition-all cursor-pointer shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            title="Broadcast WhatsApp message to users"
          >
            <MessageSquare size={14} />
            <span>Bulk WhatsApp ({filteredUsers.length})</span>
          </button>
          <button
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-surface text-text-primary hover:bg-surface-hover text-xs sm:text-sm font-semibold motion-safe:transition-all cursor-pointer shadow-sm"
            onClick={onExportCsv}
            type="button"
            title="Export filtered users as CSV"
            data-testid="superadmin-users-users-overview-export-sample-users-csv-5"
          >
            <Download size={14} className="text-primary-text" />
            <span>CSV</span>
          </button>
          <button
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover text-xs sm:text-sm font-semibold motion-safe:transition-all cursor-pointer shadow-sm"
            onClick={onExportExcel}
            type="button"
            title="Export filtered users as Excel (.xls)"
          >
            <FileSpreadsheet size={14} />
            <span>Excel</span>
          </button>
          <button
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-info bg-info-bg text-info-text hover:bg-info-bg text-xs sm:text-sm font-semibold motion-safe:transition-all cursor-pointer shadow-sm"
            onClick={onPrintRoster}
            type="button"
            title="Print user directory roster"
          >
            <Printer size={14} />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* 3 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label={t('COPY.USERS_OVERVIEW_SUMMARY')}>
        <div className="relative overflow-hidden rounded-2xl border border-primary bg-card p-5 shadow-sm motion-safe:transition-all hover:border-primary">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-primary-text uppercase tracking-wider">{t('COPY.KPI_TOTAL_USERS')}</span>
            <div className="p-2.5 rounded-xl bg-primary-subtle border border-primary text-primary-text">
              <Users size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-text-primary tabular-nums">{effectiveTotal}</span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-success-text">
              <TrendingUp size={12} />
              {effectiveTotal > 0 ? `${Math.round((activeCount / effectiveTotal) * 100)}% Active` : '0% Active'}
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-primary-subtle overflow-hidden">
            <div
              role="progressbar"
              aria-valuenow={Math.max(0, Math.min(100, effectiveTotal > 0 ? Math.round((activeCount / effectiveTotal) * 100) : 0))}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('COPY.KPI_TOTAL_USERS')}
              className="h-full bg-primary rounded-full"
              style={{ width: `${Math.max(0, Math.min(100, effectiveTotal > 0 ? Math.round((activeCount / effectiveTotal) * 100) : 0))}%` }}
            />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-success bg-card p-5 shadow-sm motion-safe:transition-all hover:border-success">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-success-text uppercase tracking-wider">{t('COPY.ACTIVE_USER_COUNT')}</span>
            <div className="p-2.5 rounded-xl bg-success-bg border border-success text-success-text">
              <CheckCircle size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-text-primary tabular-nums">{activeCount}</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text">
              <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
              Live
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-success-bg overflow-hidden">
            <div
              role="progressbar"
              aria-valuenow={Math.max(0, Math.min(100, Math.round((activeCount / Math.max(1, effectiveTotal)) * 100)))}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-full bg-success rounded-full"
              style={{ width: `${Math.max(0, Math.min(100, Math.round((activeCount / Math.max(1, effectiveTotal)) * 100)))}%` }}
            />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-info bg-card p-5 shadow-sm motion-safe:transition-all hover:border-info">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-info-text uppercase tracking-wider">{t('COPY.TWO_FACTOR_ENABLED_COUNT')}</span>
            <div className="p-2.5 rounded-xl bg-info-bg border border-info text-info-text">
              <ShieldCheck size={18} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-text-primary tabular-nums">{twoFactorCount}</span>
            <span className="text-xs text-info-text font-medium">
              {Math.round((twoFactorCount / Math.max(1, effectiveTotal)) * 100)}% Enforced
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-info-bg overflow-hidden">
            <div
              role="progressbar"
              aria-valuenow={Math.max(0, Math.min(100, Math.round((twoFactorCount / Math.max(1, effectiveTotal)) * 100)))}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-full bg-info rounded-full"
              style={{ width: `${Math.max(0, Math.min(100, Math.round((twoFactorCount / Math.max(1, effectiveTotal)) * 100)))}%` }}
            />
          </div>
        </div>
      </section>

      <SuperadminUsersDirectoryFilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        roleFilter={roleFilter}
        setRoleFilter={setRoleFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        twoFactorFilter={twoFactorFilter}
        setTwoFactorFilter={setTwoFactorFilter}
        branchFilter={branchFilter}
        setBranchFilter={setBranchFilter}
        availableBranches={availableBranches}
        hasActiveFilters={hasActiveFilters}
        resetAllFilters={resetAllFilters}
        filteredCount={filteredUsers.length}
        totalCount={effectiveTotal}
      />
    </div>
  );
}
