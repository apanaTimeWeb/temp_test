// RESPONSIBILITY: NestJS module wiring for users-roles-permissions with SuperadminCoreModule and explicit factory DI.
// FLOW: superadmin domain aggregator module -> UsersRolesPermissionsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminUsersRolesPermissionsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-controllers/superadmin-users-roles-permissions-command.controller.js';
import { SuperadminUsersRolesPermissionsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-controllers/superadmin-users-roles-permissions-query.controller.js';
import { SuperadminUsersRolesPermissionsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.repository.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminUsersRolesPermissionsQueryController,
    SuperadminUsersRolesPermissionsCommandController,
  ],
  providers: [
    SuperadminUsersRolesPermissionsWriteRepository,
    {
      provide: SuperadminUsersRolesPermissionsRoleCreateService,
      useFactory: (repo: SuperadminUsersRolesPermissionsWriteRepository) =>
        new SuperadminUsersRolesPermissionsRoleCreateService(repo),
      inject: [SuperadminUsersRolesPermissionsWriteRepository],
    },
  ],
  exports: [
    SuperadminUsersRolesPermissionsWriteRepository,
    SuperadminUsersRolesPermissionsRoleCreateService,
  ],
})
export class UsersRolesPermissionsModule {}
