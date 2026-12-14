// RESPONSIBILITY: HTTP boundary of users-roles-permissions: serves POST /superadmin/users/roles-permissions, PUT /superadmin/users/roles-permissions/matrix; verifies the actor via guards and delegates to SuperadminUsersRolesPermissionsRoleCreateService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsersRolesPermissionsCommandController -> SuperadminUsersRolesPermissionsRoleCreateService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Param, Post, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import {
  SUPERADMIN_USERS_ROLES_PERMISSIONS,
  SUPERADMIN_USERS_ROLES_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - users-roles-permissions')
@Controller([SUPERADMIN_USERS_ROLES_ROUTE_PREFIX, `api/v1/${SUPERADMIN_USERS_ROLES_ROUTE_PREFIX}`])
export class SuperadminUsersRolesPermissionsCommandController {
  constructor(private readonly service: SuperadminUsersRolesPermissionsRoleCreateService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-roles-permissions (root)' })
  @ApiResponse({ status: 201, description: 'Custom role created.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 409, description: 'Role already exists.' })
  @Post()
  create(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.create(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'PUT users-roles-permissions (matrix)' })
  @ApiResponse({ status: 200, description: 'Role permissions matrix updated.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Role not found.' })
  @Put('matrix')
  updateMatrix(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.updatePermissions(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'DELETE users-roles-permissions (:roleKey)' })
  @ApiResponse({ status: 200, description: 'Custom role soft-deleted.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Role not found.' })
  @Delete(':roleKey')
  deleteRole(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('roleKey') roleKey: string,
  ) {
    return this.service.deleteRole(this.extractActor(req), roleKey);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
