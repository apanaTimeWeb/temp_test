import { Module } from '@nestjs/common';
import { SuperadminUsersRolesPermissionsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-controllers/superadmin-users-roles-permissions-query.controller.js';
import { SuperadminUsersRolesPermissionsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-controllers/superadmin-users-roles-permissions-command.controller.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';

@Module({
  controllers: [SuperadminUsersRolesPermissionsQueryController, SuperadminUsersRolesPermissionsCommandController],
  providers: [SuperadminUsersRolesPermissionsRoleCreateService],
  exports: [SuperadminUsersRolesPermissionsRoleCreateService],
})
export class UsersRolesPermissionsModule {}
