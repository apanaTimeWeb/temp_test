import { Body, Controller, Get, Headers, Post, Put } from '@nestjs/common';
import {
  SUPERADMIN_USERS_ROLES_PERMISSIONS,
  SUPERADMIN_USERS_ROLES_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';

@Controller(SUPERADMIN_USERS_ROLES_ROUTE_PREFIX)
export class SuperadminUsersRolesPermissionsQueryController {
  constructor(private readonly service: SuperadminUsersRolesPermissionsRoleCreateService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    return this.service.list(this.extractActor(headers));
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : Object.values(SUPERADMIN_USERS_ROLES_PERMISSIONS);
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}

@Controller(SUPERADMIN_USERS_ROLES_ROUTE_PREFIX)
export class SuperadminUsersRolesPermissionsCommandController {
  constructor(private readonly service: SuperadminUsersRolesPermissionsRoleCreateService) {}

  @Post()
  create(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.create(this.extractActor(headers), body);
  }

  @Put('matrix')
  updateMatrix(@Headers() headers: Record<string, string | undefined>, @Body() body: unknown) {
    return this.service.updatePermissions(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : Object.values(SUPERADMIN_USERS_ROLES_PERMISSIONS);
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
