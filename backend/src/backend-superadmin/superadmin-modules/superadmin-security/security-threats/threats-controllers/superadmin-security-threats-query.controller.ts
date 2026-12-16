// RESPONSIBILITY: HTTP query controller for superadmin-security-threats.
// FLOW: HTTP request -> SuperadminSecurityThreatsQueryController -> SuperadminSecurityThreatsService -> paginated threats JSON

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - security-threats')
@Controller(['superadmin/security/threats', 'api/v1/superadmin/security/threats'])
export class SuperadminSecurityThreatsQueryController {
  constructor(private readonly service: SuperadminSecurityThreatsService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET security-threats (paginated list)' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'severity', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'format', required: false })
  @ApiResponse({ status: 200, description: 'Security threats fetched.' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('severity') severity?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('format') format?: string,
  ) {
    const res = await this.service.list(this.extractActor(req), {
      page,
      limit,
      severity,
      status,
      search,
    });
    if (format === 'rag') {
      return { format: 'rag', data: res };
    }
    return res;
  }
}
