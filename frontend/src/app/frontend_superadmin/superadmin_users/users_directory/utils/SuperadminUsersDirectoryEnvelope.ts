// RESPONSIBILITY: Leaf-local envelope unwrapping and user record normalization for users_directory.
import {
  DirectoryUserRecordSchema,
  type UsersDirectorySummaryContract,
} from '@/app/frontend_superadmin/superadmin_users/users_directory/schemas/SuperadminUsersDirectorySchema';
import type { SuperadminUserData } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';

export function unwrapDirectoryEnvelope(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const obj = raw as Record<string, unknown>;
  if ('success' in obj && obj.success === false) {
    const message =
      typeof obj.message === 'string' && obj.message.trim()
        ? obj.message
        : 'Users directory request failed';
    throw new Error(message);
  }
  if ('data' in obj && obj.data !== undefined && obj.data !== null) {
    return obj.data;
  }
  return raw;
}

export function normalizeDirectoryUserRecord(raw: unknown): SuperadminUserData {
  const parsed = DirectoryUserRecordSchema.parse(raw);
  return {
    ...parsed,
    status: (parsed.status === 'Locked' ? 'Suspended' : parsed.status) as SuperadminUserData['status'],
    lastLogin: parsed.lastLogin ?? parsed.lastLoginAt ?? 'Never',
  };
}

export function buildDirectorySummary(items: readonly SuperadminUserData[], total?: number): UsersDirectorySummaryContract {
  return {
    totalUsers: total ?? items.length,
    activeCount: items.filter((u) => u.status === 'Active').length,
    lockedCount: 0,
    twoFactorEnabledCount: items.filter((u) => u.twoFactor).length,
    superAdminCount: items.filter((u) => u.role === 'SuperAdmin').length,
  };
}
