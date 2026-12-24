// RESPONSIBILITY: HTTP boundary of dashboard-overview with RBAC, validation pipe, response envelope, and OpenAPI metadata.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminResponseInterceptor -> SuperadminDashboardOverviewController

import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminDashboardOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-services/superadmin-dashboard-overview.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - dashboard-overview')
@Controller(['superadmin/dashboard/overview', 'api/v1/superadmin/dashboard/overview'])
export class SuperadminDashboardOverviewController {
  constructor(private readonly service: SuperadminDashboardOverviewService) {}

  @ApiOperation({ summary: 'GET dashboard-overview (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Superadmin executive dashboard overview or RAG projection.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Unexpected server error.' })
  @Get()
  getOverview(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: 'json' | 'rag',
    @Query('timeRange') timeRange?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('libraryId') libraryId?: string,
    @Query('branchId') branchId?: string,
    @Query('planId') planId?: string,
    @Query('status') status?: string,
    @Query('loginRole') loginRole?: string,
  ) {
    return this.service.getOverview(resolveVerifiedSuperadminActor(req), format, {
      timeRange,
      startDate,
      endDate,
      libraryId,
      branchId,
      planId,
      status,
      loginRole,
    });
  }
}
