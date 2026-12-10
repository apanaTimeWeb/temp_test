// RESPONSIBILITY: Superadmin module artifact for superadmin-users.module.ts.
import { Module } from '@nestjs/common';
import { UsersDirectoryModule } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/users-directory.module.js';
import { UsersRolesPermissionsModule } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/users-roles-permissions.module.js';
import { UsersSecurityAccountsModule } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/users-security-accounts.module.js';

@Module({
  imports: [
    UsersDirectoryModule,
    UsersRolesPermissionsModule,
    UsersSecurityAccountsModule,
  ],
  exports: [
    UsersDirectoryModule,
    UsersRolesPermissionsModule,
    UsersSecurityAccountsModule,
  ],
})
export class SuperadminUsersModule {}
