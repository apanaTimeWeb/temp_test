// RESPONSIBILITY: Superadmin module artifact for superadmin-users-directory-user-directory-response.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export class SuperadminUsersDirectoryUserDirectoryResponseDto {
  @ApiProperty()
  declare items: readonly SuperadminDirectoryUserRecord[];
  @ApiProperty()
  declare total: number;
  @ApiProperty()
  declare page: number;
  @ApiProperty()
  declare limit: number;
  @ApiProperty()
  declare summary: UsersDirectoryKpiSummary;
  @ApiProperty()
  declare generatedAt: string;
}
