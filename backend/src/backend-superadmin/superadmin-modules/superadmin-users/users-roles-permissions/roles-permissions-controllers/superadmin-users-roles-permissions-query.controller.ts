// RESPONSIBILITY: HTTP boundary of users-roles-permissions query endpoints; verifies actor via guards and delegates cleanly.
// FLOW: HTTP request -> SuperadminUsersRolesPermissionsQueryController -> SuperadminUsersRolesPermissionsRoleCreateService

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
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
export class SuperadminUsersRolesPermissionsQueryController {
  constructor(private readonly service: SuperadminUsersRolesPermissionsRoleCreateService) {}

  @ApiOperation({ summary: 'GET users-roles-permissions (root)' })
  @ApiResponse({ status: 200, description: 'Roles and permissions list retrieved.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get()
  list(@Req() req: SuperadminRequestLike, @Query() query: Record<string, unknown>) {
    return this.service.list(resolveVerifiedSuperadminActor(req), query);
  }

  @ApiOperation({ summary: 'GET users-roles-permissions (users)' })
  @ApiResponse({ status: 200, description: 'Directory users lookup for role & account security governance.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get('users')
  listUsers(@Req() req: SuperadminRequestLike, @Query() query: Record<string, unknown>) {
    return this.service.listUsers(resolveVerifiedSuperadminActor(req), query);
  }
}
