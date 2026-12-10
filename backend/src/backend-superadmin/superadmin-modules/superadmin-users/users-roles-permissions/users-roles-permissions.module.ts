// RESPONSIBILITY: NestJS module wiring for users-roles-permissions: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> UsersRolesPermissionsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminUsersRolesPermissionsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-controllers/superadmin-users-roles-permissions-query.controller.js';
import { SuperadminUsersRolesPermissionsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-controllers/superadmin-users-roles-permissions-command.controller.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';
import { SuperadminUsersRolesPermissionsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.repository.js';

@Module({
  controllers: [SuperadminUsersRolesPermissionsQueryController, SuperadminUsersRolesPermissionsCommandController],
  providers: [SuperadminUsersRolesPermissionsWriteRepository, SuperadminUsersRolesPermissionsRoleCreateService],
  exports: [SuperadminUsersRolesPermissionsRoleCreateService],
})
export class UsersRolesPermissionsModule {}
