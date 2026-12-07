import { Module } from '@nestjs/common';
import { UsersDirectoryModule } from './users-directory/users-directory.module.ts';
import { UsersRolesPermissionsModule } from './users-roles-permissions/users-roles-permissions.module.ts';
import { UsersSecurityAccountsModule } from './users-security-accounts/users-security-accounts.module.ts';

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
