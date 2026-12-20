// RESPONSIBILITY: HTTP boundary of users-roles-permissions query endpoints; verifies actor via guards and delegates cleanly.
// FLOW: HTTP request -> SuperadminUsersRolesPermissionsQueryController -> SuperadminUsersRolesPermissionsRoleCreateService

import { Controller, Get, HttpStatus, Query, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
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
export class SuperadminUsersRolesPermissionsQueryController {
  constructor(private readonly service: SuperadminUsersRolesPermissionsRoleCreateService) {}

  @ApiOperation({ summary: 'GET users-roles-permissions (root)' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'roleCategory', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Roles and permissions list retrieved.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get()
  list(@Req() req: SuperadminRequestLike, @Query() query: Record<string, unknown>) {
    return this.service.list(resolveVerifiedSuperadminActor(req), query);
  }

  @ApiOperation({ summary: 'GET users-roles-permissions (users)' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false, enum: ['all', 'active', 'locked'] })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: HttpStatus.OK, description: 'Directory users lookup for role & account security governance.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get('users')
  listUsers(@Req() req: SuperadminRequestLike, @Query() query: Record<string, unknown>) {
    return this.service.listUsers(resolveVerifiedSuperadminActor(req), query);
  }
}
