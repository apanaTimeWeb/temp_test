import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export class SuperadminUsersDirectoryUserDirectoryResponseDto {
  declare items: readonly SuperadminDirectoryUserRecord[];
  declare total: number;
  declare page: number;
  declare limit: number;
  declare summary: UsersDirectoryKpiSummary;
  declare generatedAt: string;
}
