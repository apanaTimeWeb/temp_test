// RESPONSIBILITY: HTTP boundary of integrations-overview: serves GET /superadmin/integrations/overview, GET /superadmin/integrations/overview/summary; verifies the actor via guards and delegates to SuperadminIntegrationsOverviewService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminIntegrationsOverviewController -> SuperadminIntegrationsOverviewService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, HttpStatus, Optional, Post, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminIntegrationsOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-exceptions/superadmin-integrations-overview-exceptions.js';
import { SuperadminIntegrationsOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-mappers/superadmin-integrations-overview-rag.mapper.js';
import { SuperadminIntegrationsOverviewApiGuardProbeRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-dto/superadmin-integrations-overview-api-guard-probe-request.dto.js';
import { SuperadminIntegrationsOverviewApiGuardProbeService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-services/superadmin-integrations-overview-api-guard-probe.service.js';
import { SuperadminIntegrationsOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-services/superadmin-integrations-overview.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - integrations-overview')
@Controller(['superadmin/integrations/overview', 'api/v1/superadmin/integrations/overview', 'superadmin/integrations', 'api/v1/superadmin/integrations'])
export class SuperadminIntegrationsOverviewController {
  constructor(
    private readonly service: SuperadminIntegrationsOverviewService,
    @Optional() private readonly probeService?: SuperadminIntegrationsOverviewApiGuardProbeService,
  ) {}

  @ApiOperation({ summary: 'GET integrations-overview (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integrations overview summary retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async getSummary(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
  ) {
    const summary = await this.service.getSummary(resolveVerifiedSuperadminActor(req));
    if (format === 'rag') {
      return SuperadminIntegrationsOverviewRagMapper.toRagDocument(summary);
    }
    return summary;
  }

  @ApiOperation({ summary: 'GET integrations-overview (summary)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integrations overview summary retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('summary')
  getSummaryAlias(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.getSummary(req, 'json');
  }

  @ApiOperation({ summary: 'GET integrations-overview (libraries)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Registered library tenants for gateway guard inspection.' })
  @Get('libraries')
  listLibraries(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    if (!this.probeService) {
      throw new SuperadminIntegrationsOverviewInternalException(
        'INTEGRATIONS.OVERVIEW.PROBE_UNAVAILABLE',
        'Integrations probe service is not initialized.',
      );
    }
    return this.probeService.listLibraries(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'POST integrations-overview (api-guard-probe)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Evaluated zero-trust API guard policy verdict.' })
  @Post('api-guard-probe')
  evaluateApiGuardProbe(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() dto: SuperadminIntegrationsOverviewApiGuardProbeRequestDto,
  ) {
    if (!this.probeService) {
      throw new SuperadminIntegrationsOverviewInternalException(
        'INTEGRATIONS.OVERVIEW.PROBE_UNAVAILABLE',
        'Integrations probe service is not initialized.',
      );
    }
    return this.probeService.evaluateProbe(resolveVerifiedSuperadminActor(req), dto);
  }
}
