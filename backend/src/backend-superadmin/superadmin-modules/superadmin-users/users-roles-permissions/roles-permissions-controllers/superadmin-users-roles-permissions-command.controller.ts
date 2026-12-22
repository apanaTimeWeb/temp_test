// RESPONSIBILITY: HTTP boundary of users-roles-permissions mutation endpoints; verifies actor & idempotency via guards/interceptors.
// FLOW: HTTP request -> SuperadminUsersRolesPermissionsCommandController -> SuperadminUsersRolesPermissionsRoleCreateService

import { Body, Controller, Delete, HttpStatus, Param, Post, Put, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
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
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - users-roles-permissions')
@Controller([SUPERADMIN_USERS_ROLES_ROUTE_PREFIX, `api/v1/${SUPERADMIN_USERS_ROLES_ROUTE_PREFIX}`])
export class SuperadminUsersRolesPermissionsCommandController {
  constructor(private readonly service: SuperadminUsersRolesPermissionsRoleCreateService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-roles-permissions (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Custom role created.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Role already exists.' })
  @Post()
  create(@Req() req: SuperadminRequestLike, @Body() body: unknown) {
    return this.service.create(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'PUT users-roles-permissions (matrix)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Role permissions matrix updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Role not found.' })
  @Put('matrix')
  updateMatrix(@Req() req: SuperadminRequestLike, @Body() body: unknown) {
    return this.service.updatePermissions(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'DELETE users-roles-permissions (:roleKey)' })
  @ApiParam({ name: 'roleKey', type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Custom role soft-deleted.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Role not found.' })
  @Delete(':roleKey')
  deleteRole(@Req() req: SuperadminRequestLike, @Param('roleKey') roleKey: string) {
    return this.service.deleteRole(resolveVerifiedSuperadminActor(req), roleKey);
  }
}
