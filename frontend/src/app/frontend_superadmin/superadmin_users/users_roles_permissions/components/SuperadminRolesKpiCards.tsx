'use client';
// RESPONSIBILITY: Display top metrics for Roles, Permissions, and Account Security.
import { Shield, Crown, Building2, UserX, Users } from 'lucide-react';
import type { RoleDefinition, UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';

interface SuperadminRolesKpiCardsProps {
  roles: RoleDefinition[];
  userAccounts: UserSecurityAccount[];
  rolesSummary?: {
    totalRoles: number;
    platformRoles: number;
    tenantRoles: number;
  };
  usersSummary?: {
    totalAccounts: number;
    lockedAccounts: number;
  };
}

export default function SuperadminRolesKpiCards({
  roles,
  userAccounts,
  rolesSummary,
  usersSummary,
}: SuperadminRolesKpiCardsProps) {
  const totalRoles = rolesSummary ? rolesSummary.totalRoles : roles.length;
  const platformRoles = rolesSummary
    ? rolesSummary.platformRoles
    : roles.filter((r) => r.roleCategory === 'internal_platform').length;
  const tenantRoles = rolesSummary
    ? rolesSummary.tenantRoles
    : roles.filter((r) => r.roleCategory === 'tenant_library' || r.roleCategory === 'custom_staff').length;
  const totalUsers = usersSummary ? usersSummary.totalAccounts : userAccounts.length;
  const lockedUsers = usersSummary
    ? usersSummary.lockedAccounts
    : userAccounts.filter((u) => u.isLocked).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4" aria-label="Role and Security Metrics">
      {/* 1. Total Roles */}
      <div className="group relative overflow-hidden rounded-2xl border border-primary-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-200 motion-safe:hover:scale-[1.01] hover:border-border-focus min-h-[136px] flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-primary-subtle blur-xl motion-safe:transition-all group-hover:bg-primary-subtle" />
        <div className="flex items-center justify-between text-text-primary gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-primary-text">Total Roles</span>
          <div className="h-8 w-8 rounded-xl bg-primary-subtle border border-border text-primary-text flex items-center justify-center shadow-inner shrink-0">
            <Shield size={16} />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-black tracking-tight text-text-primary leading-none">{totalRoles}</p>
          <p className="text-xs text-text-secondary mt-2">System & Custom Templates</p>
        </div>
      </div>

      {/* 2. Platform Internal Roles */}
      <div className="group relative overflow-hidden rounded-2xl border border-primary-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-200 motion-safe:hover:scale-[1.01] hover:border-border-focus min-h-[136px] flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-primary-subtle blur-xl motion-safe:transition-all group-hover:bg-primary-subtle" />
        <div className="flex items-center justify-between text-text-primary gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-primary-text">Platform Internal</span>
          <div className="h-8 w-8 rounded-xl bg-primary-subtle border border-border text-primary-text flex items-center justify-center shadow-inner shrink-0">
            <Crown size={16} />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-black tracking-tight text-primary-text leading-none">{platformRoles}</p>
          <p className="text-xs text-text-secondary mt-2">SuperAdmin, Support, Finance</p>
        </div>
      </div>

      {/* 3. Tenant & Branch Roles */}
      <div className="group relative overflow-hidden rounded-2xl border border-info-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-200 motion-safe:hover:scale-[1.01] hover:border-border-focus min-h-[136px] flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-info-bg blur-xl motion-safe:transition-all group-hover:bg-info-bg" />
        <div className="flex items-center justify-between text-text-primary gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-info-text">Tenant & Branch</span>
          <div className="h-8 w-8 rounded-xl bg-info-bg border border-info-border text-info-text flex items-center justify-center shadow-inner shrink-0">
            <Building2 size={16} />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-black tracking-tight text-info-text leading-none">{tenantRoles}</p>
          <p className="text-xs text-text-secondary mt-2">Admin, Manager, Staff</p>
        </div>
      </div>

      {/* 4. Active Staff Accounts */}
      <div className="group relative overflow-hidden rounded-2xl border border-success-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-200 motion-safe:hover:scale-[1.01] hover:border-border-focus min-h-[136px] flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-success-bg blur-xl motion-safe:transition-all group-hover:bg-success-bg" />
        <div className="flex items-center justify-between text-text-primary gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-success-text">Staff Accounts</span>
          <div className="h-8 w-8 rounded-xl bg-success-bg border border-success-border text-success-text flex items-center justify-center shadow-inner shrink-0">
            <Users size={16} />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-black tracking-tight text-success-text leading-none">{totalUsers}</p>
          <p className="text-xs text-text-secondary mt-2">With RBAC assignments</p>
        </div>
      </div>

      {/* 5. Account Security Lockouts */}
      <div className="group relative overflow-hidden rounded-2xl border border-danger-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-200 motion-safe:hover:scale-[1.01] hover:border-danger-border min-h-[136px] flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-danger-bg blur-xl motion-safe:transition-all group-hover:bg-danger-bg" />
        <div className="flex items-center justify-between text-text-primary gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-danger-text">Security Locks</span>
          <div className="h-8 w-8 rounded-xl bg-danger-bg border border-danger-border text-danger-text flex items-center justify-center shadow-inner shrink-0">
            <UserX size={16} />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-black tracking-tight text-danger-text leading-none">{lockedUsers}</p>
          <p className="text-xs text-text-secondary mt-2">{lockedUsers === 0 ? 'All accounts active' : 'Locked for safety'}</p>
        </div>
      </div>
    </div>
  );
}
