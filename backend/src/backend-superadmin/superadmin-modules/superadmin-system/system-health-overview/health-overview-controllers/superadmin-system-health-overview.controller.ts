// RESPONSIBILITY: HTTP boundary of system-health-overview: serves GET /superadmin/system/health-overview; verifies the actor via guards and delegates to SuperadminSystemHealthOverviewService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSystemHealthOverviewController -> SuperadminSystemHealthOverviewService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Post, Query, Req, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminSystemHealthOverviewQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-dto/superadmin-system-health-overview-query.dto.js';
import { SuperadminSystemHealthOverviewDiagnosticExecutionRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-dto/superadmin-system-health-overview-diagnostic-execution-request.dto.js';
import { SuperadminSystemHealthOverviewActionRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-dto/superadmin-system-health-overview-service-restart-request.dto.js';
import { SuperadminSystemHealthOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-services/superadmin-system-health-overview.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - system-health-overview')
@Controller(['superadmin/system/health-overview', 'api/v1/superadmin/system/health-overview'])
export class SuperadminSystemHealthOverviewController {
  constructor(private readonly service: SuperadminSystemHealthOverviewService) {}

  @ApiOperation({ summary: 'Get system health overview (supports ?format=rag)' })
  @ApiResponse({ status: 200, description: 'System health overview retrieved successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters.' })
  @ApiResponse({ status: 403, description: 'Forbidden: missing superadmin.system.health.view permission.' })
  @Get()
  getHealth(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: SuperadminSystemHealthOverviewQueryDto = {},
  ) {
    return this.service.getHealth(resolveVerifiedSuperadminActor(req), query);
  }

  @ApiOperation({ summary: 'Run full-stack system health diagnostics sweep' })
  @ApiResponse({ status: 201, description: 'Diagnostics completed.' })
  @Post('diagnostics')
  runDiagnostics(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() _dto: SuperadminSystemHealthOverviewDiagnosticExecutionRequestDto,
  ) {
    return this.service.runDiagnostics(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'Execute audited system health control action' })
  @ApiResponse({ status: 201, description: 'Operational action completed and audited.' })
  @Post('actions')
  executeAction(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() dto: SuperadminSystemHealthOverviewActionRequestDto,
  ) {
    return this.service.executeAction(resolveVerifiedSuperadminActor(req), dto);
  }
}
