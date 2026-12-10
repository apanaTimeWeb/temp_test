// RESPONSIBILITY: Superadmin module artifact for superadmin-users-directory-command-response.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import type { SuperadminDirectoryUserRecord } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export class SuperadminUsersDirectoryCommandResponseDto {
  @ApiProperty()
  declare success: boolean;
  @ApiProperty()
  declare operation: string;
  @ApiProperty()
  declare user: SuperadminDirectoryUserRecord;
  @ApiProperty()
  declare eventType: string;
  @ApiProperty()
  declare occurredAt: string;
}
