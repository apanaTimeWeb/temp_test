'use client';
// RESPONSIBILITY: Hero header and navigation controls for Role & Permission Management (Module 04).
import { ShieldCheck, Plus, KeyRound, Layers, RefreshCw } from 'lucide-react';

interface SuperadminRolesOverviewHeaderProps {
  activeTab: 'roles_matrix' | 'user_security';
  setActiveTab: (tab: 'roles_matrix' | 'user_security') => void;
  onCreateRole: () => void;
  totalRolesCount: number;
  totalUsersCount: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function SuperadminRolesOverviewHeader({
  activeTab,
  setActiveTab,
  onCreateRole,
  totalRolesCount,
  totalUsersCount,
  onRefresh,
  isRefreshing = false,
}: SuperadminRolesOverviewHeaderProps) {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-border bg-card p-5 sm:p-6 lg:p-7 shadow-xl backdrop-blur-md">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-primary-subtle blur-3xl" />
      <div className="pointer-events-none absolute -bottom-12 left-16 h-48 w-48 rounded-full bg-primary-subtle blur-3xl" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2.5">
          {/* Badge Chips */}
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-primary-border shadow-xs">
              <ShieldCheck size={13} />
              Granular Action-Level RBAC
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success-border shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" />
              {totalRolesCount} System & Branch Roles
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-info-bg text-info-text border border-info-border shadow-xs">
              <ShieldCheck size={12} /> Multi-Tenant Scoped
            </span>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-text-primary flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-primary-subtle border border-border text-primary-text shadow-inner">
                <ShieldCheck size={26} />
              </div>
              <span>Admin, Manager & Staff Permission Management</span>
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary w-full leading-relaxed mt-1.5">
              SuperAdmin centralized role creation, granular 10-action module matrix, branch isolation rules, account lockouts, MFA resets, and real-time active session controls.
            </p>
          </div>
        </div>

        {/* CTA & Tab Toggle */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 shrink-0">
          <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-surface border border-border shadow-inner overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('roles_matrix')}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold motion-safe:transition-all cursor-pointer whitespace-nowrap motion-safe:active:scale-95 ${
                activeTab === 'roles_matrix'
                  ? 'bg-primary text-on-primary shadow-card'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              <Layers size={14} className="shrink-0" />
              <span>Roles & Matrix ({totalRolesCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('user_security')}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold motion-safe:transition-all cursor-pointer whitespace-nowrap motion-safe:active:scale-95 ${
                activeTab === 'user_security'
                  ? 'bg-primary text-on-primary shadow-card'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              <KeyRound size={14} className="shrink-0" />
              <span>User Security & Sessions ({totalUsersCount})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-xs font-semibold text-text-primary motion-safe:transition-all cursor-pointer disabled:opacity-60"
                title="Refresh roles and security directory"
              >
                <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
                <span>Refresh</span>
              </button>
            )}

            <button
              type="button"
              onClick={onCreateRole}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs sm:text-sm font-extrabold shadow-card motion-safe:transition-all motion-safe:hover:scale-[1.02] motion-safe:active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus size={16} className="shrink-0" />
              <span>Create New Role</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
