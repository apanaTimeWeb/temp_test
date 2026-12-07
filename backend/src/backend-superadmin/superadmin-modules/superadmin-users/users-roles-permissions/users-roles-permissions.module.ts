import { Module } from '@nestjs/common';
import { SuperadminUsersRolesPermissionsController } from './roles-permissions-controllers/superadmin-users-roles-permissions.controller.ts';
import { SuperadminUsersRolesPermissionsRoleCreateService } from './roles-permissions-services/superadmin-users-roles-permissions-role-create.service.ts';

@Module({
  controllers: [SuperadminUsersRolesPermissionsController],
  providers: [SuperadminUsersRolesPermissionsRoleCreateService],
  exports: [SuperadminUsersRolesPermissionsRoleCreateService],
})
export class UsersRolesPermissionsModule {}
