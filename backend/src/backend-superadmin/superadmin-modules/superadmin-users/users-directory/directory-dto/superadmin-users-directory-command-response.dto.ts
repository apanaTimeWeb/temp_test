import type { SuperadminDirectoryUserRecord } from '../directory-types/superadmin-users-directory-types.ts';

export class SuperadminUsersDirectoryCommandResponseDto {
  declare success: boolean;
  declare operation: string;
  declare user: SuperadminDirectoryUserRecord;
  declare eventType: string;
  declare occurredAt: string;
}
