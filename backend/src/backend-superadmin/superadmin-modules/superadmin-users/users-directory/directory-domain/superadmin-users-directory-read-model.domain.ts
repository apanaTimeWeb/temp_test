// RESPONSIBILITY: Framework-free domain rules/models for users-directory (read model).
// FLOW: SuperadminUsersDirectoryResponseMapper -> superadmin-users-directory-read-model.domain.ts

import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export function computeUsersDirectoryKpiSummary(
  users: readonly SuperadminDirectoryUserRecord[],
): UsersDirectoryKpiSummary {
  let activeCount = 0;
  let lockedCount = 0;
  let twoFactorEnabledCount = 0;
  let superAdminCount = 0;

  for (const u of users) {
    if (u.status === 'Active') activeCount += 1;
    else if (u.status === 'Locked') lockedCount += 1;
    if (u.twoFactor) twoFactorEnabledCount += 1;
    if (u.role === 'SuperAdmin') superAdminCount += 1;
  }

  return Object.freeze({
    totalUsers: users.length,
    activeCount,
    lockedCount,
    twoFactorEnabledCount,
    superAdminCount,
  });
}
