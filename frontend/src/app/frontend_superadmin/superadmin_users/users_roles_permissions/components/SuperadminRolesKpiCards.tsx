'use client';
// RESPONSIBILITY: Display top metrics for Roles, Permissions, and Account Security.
import { Shield, Crown, Building2, UserX, Users } from 'lucide-react';
import type { RoleDefinition, UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';

interface SuperadminRolesKpiCardsProps {
  roles: RoleDefinition[];
  userAccounts: UserSecurityAccount[];
}

export default function SuperadminRolesKpiCards({ roles, userAccounts }: SuperadminRolesKpiCardsProps) {
  const totalRoles = roles.length;
  const platformRoles = roles.filter((r) => r.roleCategory === 'internal_platform').length;
  const tenantRoles = roles.filter((r) => r.roleCategory === 'tenant_library' || r.roleCategory === 'custom_staff').length;
  const totalUsers = userAccounts.length;
  const lockedUsers = userAccounts.filter((u) => u.isLocked).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4" aria-label="Role and Security Metrics">
      {/* 1. Total Roles */}
      <div className="group relative overflow-hidden rounded-2xl border border-primary/30 bg-card p-5 shadow-lg motion-safe:transition-all motion-safe:duration-200 hover:scale-[1.01] hover:border-primary/50 min-h-[136px] flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-primary/10 blur-xl motion-safe:transition-all group-hover:bg-primary/20" />
        <div className="flex items-center justify-between text-foreground gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Total Roles</span>
          <div className="h-8 w-8 rounded-xl bg-primary/15 border border-primary/30 text-primary flex items-center justify-center shadow-inner shrink-0">
            <Shield size={16} />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-black tracking-tight text-foreground leading-none">{totalRoles}</p>
          <p className="text-xs text-muted-foreground mt-2">System & Custom Templates</p>
        </div>
      </div>

      {/* 2. Platform Internal Roles */}
      <div className="group relative overflow-hidden rounded-2xl border border-primary/30 bg-card p-5 shadow-lg motion-safe:transition-all motion-safe:duration-200 hover:scale-[1.01] hover:border-primary/50 min-h-[136px] flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-primary/10 blur-xl motion-safe:transition-all group-hover:bg-primary/20" />
        <div className="flex items-center justify-between text-foreground gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Platform Internal</span>
          <div className="h-8 w-8 rounded-xl bg-primary/15 border border-primary/30 text-primary flex items-center justify-center shadow-inner shrink-0">
            <Crown size={16} />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-black tracking-tight text-primary leading-none">{platformRoles}</p>
          <p className="text-xs text-muted-foreground mt-2">SuperAdmin, Support, Finance</p>
        </div>
      </div>

      {/* 3. Tenant & Branch Roles */}
      <div className="group relative overflow-hidden rounded-2xl border border-info/30 bg-card p-5 shadow-lg motion-safe:transition-all motion-safe:duration-200 hover:scale-[1.01] hover:border-info/50 min-h-[136px] flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-info/10 blur-xl motion-safe:transition-all group-hover:bg-info/20" />
        <div className="flex items-center justify-between text-foreground gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-info">Tenant & Branch</span>
          <div className="h-8 w-8 rounded-xl bg-info/15 border border-info/30 text-info flex items-center justify-center shadow-inner shrink-0">
            <Building2 size={16} />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-black tracking-tight text-info leading-none">{tenantRoles}</p>
          <p className="text-xs text-muted-foreground mt-2">Admin, Manager, Staff</p>
        </div>
      </div>

      {/* 4. Active Staff Accounts */}
      <div className="group relative overflow-hidden rounded-2xl border border-success/30 bg-card p-5 shadow-lg motion-safe:transition-all motion-safe:duration-200 hover:scale-[1.01] hover:border-success/50 min-h-[136px] flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-success/10 blur-xl motion-safe:transition-all group-hover:bg-success/20" />
        <div className="flex items-center justify-between text-foreground gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-success">Staff Accounts</span>
          <div className="h-8 w-8 rounded-xl bg-success/15 border border-success/30 text-success flex items-center justify-center shadow-inner shrink-0">
            <Users size={16} />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-black tracking-tight text-success leading-none">{totalUsers}</p>
          <p className="text-xs text-muted-foreground mt-2">With RBAC assignments</p>
        </div>
      </div>

      {/* 5. Account Security Lockouts */}
      <div className="group relative overflow-hidden rounded-2xl border border-destructive/30 bg-card p-5 shadow-lg motion-safe:transition-all motion-safe:duration-200 hover:scale-[1.01] hover:border-destructive/50 min-h-[136px] flex flex-col justify-between">
        <div className="pointer-events-none absolute -right-6 -bottom-6 h-20 w-20 rounded-full bg-destructive/10 blur-xl motion-safe:transition-all group-hover:bg-destructive/20" />
        <div className="flex items-center justify-between text-foreground gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-destructive">Security Locks</span>
          <div className="h-8 w-8 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive flex items-center justify-center shadow-inner shrink-0">
            <UserX size={16} />
          </div>
        </div>
        <div className="mt-3">
          <p className="text-3xl font-black tracking-tight text-destructive leading-none">{lockedUsers}</p>
          <p className="text-xs text-muted-foreground mt-2">{lockedUsers === 0 ? 'All accounts active' : 'Locked for safety'}</p>
        </div>
      </div>
    </div>
  );
}
