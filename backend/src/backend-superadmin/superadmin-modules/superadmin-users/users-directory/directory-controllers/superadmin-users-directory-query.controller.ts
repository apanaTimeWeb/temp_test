// RESPONSIBILITY: HTTP boundary of users-directory: serves GET /superadmin/users/directory; verifies the actor via guards and delegates to SuperadminUsersDirectoryUserCreateService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsersDirectoryQueryController -> SuperadminUsersDirectoryUserCreateService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import {
  SUPERADMIN_USERS_DIRECTORY_PERMISSIONS,
  SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';

import type { UsersDirectoryActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - users-directory')
@Controller([SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX, `api/v1/${SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX}`])
export class SuperadminUsersDirectoryQueryController {
  constructor(private readonly service: SuperadminUsersDirectoryUserCreateService) {}

  @ApiOperation({ summary: 'GET users-directory (root)' })
  @ApiResponse({ status: 200, description: 'Users directory list or RAG document retrieved.' })
  @ApiResponse({ status: 400, description: 'Invalid filter query.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: Record<string, unknown>,
    @Query('format') format?: string,
  ) {
    const effectiveQuery = format ? { ...query, format } : query;
    return this.service.list(this.extractActor(req), effectiveQuery);
  }

  @ApiOperation({ summary: 'GET users-directory (libraries)' })
  @ApiResponse({ status: 200, description: 'Registered library tenants for user assignment.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Get('libraries')
  listLibraries(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('search') search?: string,
  ) {
    return this.service.listLibraries(this.extractActor(req), search);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
