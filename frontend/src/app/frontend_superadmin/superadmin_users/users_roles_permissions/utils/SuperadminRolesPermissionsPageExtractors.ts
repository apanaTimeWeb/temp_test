// RESPONSIBILITY: Pure pagination/summary extractors and session scope reader for users_roles_permissions.
import { getCurrentUser } from '@/lib/auth';
import type { RolesPermissionsQueryScope } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.query_keys';
import type { RoleDefinition, UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';
import { extractRolesPermissionsArray } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminRolesPermissionsEnvelope';
import { normalizeRolesResponse } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminRolesPermissionsHelpers';
import { mapSecurityUserAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/utils/SuperadminUserSecurityMappers';

export interface RolesKpiSummary {
  totalRoles: number;
  platformRoles: number;
  tenantRoles: number;
}

export interface SecurityAccountsSummary {
  totalAccounts: number;
  lockedAccounts: number;
  mfaEnabledCount: number;
}

export function readRolesSessionScope(): RolesPermissionsQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function extractRolesPage(res: unknown): { items: RoleDefinition[]; total: number; summary?: RolesKpiSummary } {
  const payload = res && typeof res === 'object' && 'data' in res && (res as { data?: unknown }).data ? (res as { data: unknown }).data : res;
  const items = normalizeRolesResponse(extractRolesPermissionsArray(res) ?? []);
  let total = items.length;
  let summary: RolesKpiSummary | undefined;
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const obj = payload as Record<string, unknown>;
    if (typeof obj.total === 'number') total = obj.total;
    if (obj.summary && typeof obj.summary === 'object') {
      const s = obj.summary as Record<string, unknown>;
      summary = { totalRoles: Number(s.totalRoles ?? total), platformRoles: Number(s.platformRoles ?? 0), tenantRoles: Number(s.tenantRoles ?? 0) };
    }
  }
  return { items, total, summary };
}

export function extractUsersPage(res: unknown): { items: UserSecurityAccount[]; total: number; summary?: SecurityAccountsSummary } {
  const payload = res && typeof res === 'object' && 'data' in res && (res as { data?: unknown }).data ? (res as { data: unknown }).data : res;
  const items = (extractRolesPermissionsArray(res) ?? []).map(mapSecurityUserAccount);
  let total = items.length;
  let summary: SecurityAccountsSummary | undefined;
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const obj = payload as Record<string, unknown>;
    if (typeof obj.total === 'number') total = obj.total;
    if (obj.summary && typeof obj.summary === 'object') {
      const s = obj.summary as Record<string, unknown>;
      summary = { totalAccounts: Number(s.totalAccounts ?? total), lockedAccounts: Number(s.lockedAccounts ?? 0), mfaEnabledCount: Number(s.mfaEnabledCount ?? 0) };
    }
  }
  return { items, total, summary };
}
