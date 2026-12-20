// RESPONSIBILITY: HTTP boundary of users-directory queries: serves GET /superadmin/users/directory and GET /libraries (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsersDirectoryQueryController -> SuperadminUsersDirectoryUserCreateService -> response envelope

import { Controller, Get, HttpStatus, Query, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectoryUserCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-user-create.service.js';

type ControllerRequest = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - users-directory')
@Controller([SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX, `api/v1/${SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX}`])
export class SuperadminUsersDirectoryQueryController {
  constructor(private readonly service: SuperadminUsersDirectoryUserCreateService) {}

  @ApiOperation({ summary: 'GET users-directory (root)' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'role', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'twoFactor', required: false, enum: ['all', 'enabled', 'disabled'] })
  @ApiQuery({ name: 'branch', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Users directory list or RAG document retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get()
  list(@Req() req: ControllerRequest, @Query() query: Record<string, unknown>, @Query('format') format?: string) {
    const effectiveQuery = format ? { ...query, format } : query;
    return this.service.list(this.extractActor(req), effectiveQuery);
  }

  @ApiOperation({ summary: 'GET users-directory (libraries)' })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Registered library tenants for user assignment.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get('libraries')
  listLibraries(@Req() req: ControllerRequest, @Query('search') search?: string) {
    return this.service.listLibraries(this.extractActor(req), search);
  }

  private extractActor(req: ControllerRequest) {
    return resolveVerifiedSuperadminActor(req);
  }
}
