// RESPONSIBILITY: Map backend user security records into UI view models for Roles & Permissions.
import type { UserSecurityAccount } from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/types/SuperadminRolesPermissionsManagementTypes';

export function mapSecurityUserAccount(raw: unknown): UserSecurityAccount {
  const r = (raw ?? {}) as Record<string, unknown>;
  const statusStr = String(r.status ?? 'Active');
  const roleName = String(r.role ?? r.roleName ?? 'User');
  const lowerRole = roleName.toLowerCase();
  const explicitCat = String(r.roleCategory ?? '');
  const roleCategory: UserSecurityAccount['roleCategory'] =
    explicitCat === 'internal_platform' || explicitCat === 'tenant_library' || explicitCat === 'custom_staff'
      ? explicitCat
      : lowerRole.includes('superadmin') || lowerRole.includes('support') || lowerRole.includes('finance')
        ? 'internal_platform'
        : lowerRole.includes('admin') || lowerRole.includes('manager') || lowerRole.includes('librarian')
          ? 'tenant_library'
          : 'custom_staff';

  return {
    id: String(r.id ?? ''),
    name: String(r.name ?? 'Unknown User'),
    email: String(r.email ?? ''),
    phone: String(r.phone ?? ''),
    roleId: String(r.roleId ?? lowerRole.replace(/[^a-z0-9]+/g, '_')),
    roleName,
    roleCategory,
    ...(typeof r.libraryId === 'string' ? { libraryId: r.libraryId } : {}),
    ...(typeof r.libraryName === 'string' ? { libraryName: r.libraryName } : {}),
    ...(typeof r.branchId === 'string' ? { branchId: r.branchId } : {}),
    ...(typeof r.branchName === 'string'
      ? { branchName: r.branchName }
      : typeof r.branch === 'string'
        ? { branchName: r.branch }
        : {}),
    mfaEnabled: Boolean(r.mfaEnabled ?? r.twoFactor ?? false),
    mfaVerified: Boolean(r.mfaVerified ?? r.twoFactor ?? false),
    isLocked: statusStr.toLowerCase() === 'suspended' || statusStr.toLowerCase() === 'locked' || Boolean(r.isLocked),
    lastActive: String(r.lastActive ?? r.lastLogin ?? 'Never'),
    hasTemporaryPermissions: Boolean(r.hasTemporaryPermissions ?? false),
    ...(typeof r.temporaryPermissionExpiry === 'string'
      ? { temporaryPermissionExpiry: r.temporaryPermissionExpiry }
      : {}),
    activeSessions: Array.isArray(r.activeSessions) ? (r.activeSessions as UserSecurityAccount['activeSessions']) : [],
    loginHistory: Array.isArray(r.loginHistory) ? (r.loginHistory as UserSecurityAccount['loginHistory']) : [],
  };
}

export function buildLockAuditLogEntry(nextLocked: boolean, reason?: string) {
  return {
    id: `lh-${Date.now()}`,
    timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    ip: 'Internal Audit',
    device: 'SuperAdmin Console',
    browser: 'Security Gateway',
    status: (nextLocked ? 'FAILED' : 'SUCCESS') as 'FAILED' | 'SUCCESS',
    failureReason: nextLocked ? `Account locked by SuperAdmin: ${reason || 'Security precaution'}` : undefined,
  };
}
