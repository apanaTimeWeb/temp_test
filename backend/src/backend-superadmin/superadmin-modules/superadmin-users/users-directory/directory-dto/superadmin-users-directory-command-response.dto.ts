import type { SuperadminDirectoryUserRecord } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export class SuperadminUsersDirectoryCommandResponseDto {
  declare success: boolean;
  declare operation: string;
  declare user: SuperadminDirectoryUserRecord;
  declare eventType: string;
  declare occurredAt: string;
}
