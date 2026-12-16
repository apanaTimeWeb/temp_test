// RESPONSIBILITY: HTTP boundary of users-roles-permissions mutation endpoints; verifies actor & idempotency via guards/interceptors.
// FLOW: HTTP request -> SuperadminUsersRolesPermissionsCommandController -> SuperadminUsersRolesPermissionsRoleCreateService

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Param, Post, Put, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_USERS_ROLES_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import { SuperadminUsersRolesPermissionsRoleCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-services/superadmin-users-roles-permissions-role-create.service.js';

type SuperadminRequestLike = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
};

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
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
  create(@Req() req: SuperadminRequestLike, @Body() body: unknown) {
    return this.service.create(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'PUT users-roles-permissions (matrix)' })
  @ApiResponse({ status: 200, description: 'Role permissions matrix updated.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Role not found.' })
  @Put('matrix')
  updateMatrix(@Req() req: SuperadminRequestLike, @Body() body: unknown) {
    return this.service.updatePermissions(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'DELETE users-roles-permissions (:roleKey)' })
  @ApiResponse({ status: 200, description: 'Custom role soft-deleted.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Role not found.' })
  @Delete(':roleKey')
  deleteRole(@Req() req: SuperadminRequestLike, @Param('roleKey') roleKey: string) {
    return this.service.deleteRole(resolveVerifiedSuperadminActor(req), roleKey);
  }
}
