// RESPONSIBILITY: Nest CQRS query routes for superadmin-navigation/navigation-shell.
// FLOW: HTTP request -> SuperadminNavigationShellQueryController -> SuperadminNavigationShellService -> PostgreSQL

import { Controller, Get, HttpStatus, Query, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminNavigationShellService } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-services/superadmin-navigation-shell.service.js';

type NavShellRequest = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
};

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - navigation-shell')
@Controller('api/v1/superadmin/navigation/shell')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
export class SuperadminNavigationShellQueryController {
  constructor(private readonly service: SuperadminNavigationShellService) {}

  @ApiOperation({ summary: 'GET superadmin navigation shell context' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Navigation shell context loaded.' })
  @Get('context')
  async getContext(@Req() req: NavShellRequest) {
    return this.service.getContext(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET superadmin navigation shell alerts' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated platform alerts retrieved.' })
  @Get('alerts')
  async listAlerts(@Req() req: NavShellRequest, @Query() query: Record<string, unknown>) {
    return this.service.listAlerts(resolveVerifiedSuperadminActor(req), query);
  }
}
