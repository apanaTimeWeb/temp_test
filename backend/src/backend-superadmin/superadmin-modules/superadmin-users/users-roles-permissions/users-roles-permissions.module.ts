import { Module } from '@nestjs/common';
import { SuperadminUsersRolesPermissionsController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-controllers/superadmin-users-roles-permissions.controller.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';

@Module({
  controllers: [SuperadminUsersRolesPermissionsController],
  providers: [SuperadminUsersRolesPermissionsRoleCreateService],
  exports: [SuperadminUsersRolesPermissionsRoleCreateService],
})
export class UsersRolesPermissionsModule {}
