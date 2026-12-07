import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryKpiSummary,
} from '../directory-types/superadmin-users-directory-types.ts';

export class SuperadminUsersDirectoryUserDirectoryResponseDto {
  declare items: readonly SuperadminDirectoryUserRecord[];
  declare total: number;
  declare page: number;
  declare limit: number;
  declare summary: UsersDirectoryKpiSummary;
  declare generatedAt: string;
}
