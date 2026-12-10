// RESPONSIBILITY: HTTP boundary of integrations-overview: serves GET /superadmin/integrations/overview, GET /superadmin/integrations/overview/summary; verifies the actor via guards and delegates to SuperadminIntegrationsOverviewService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminIntegrationsOverviewController -> SuperadminIntegrationsOverviewService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminIntegrationsOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-services/superadmin-integrations-overview.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - integrations-overview')
@Controller(['superadmin/integrations/overview', 'api/v1/superadmin/integrations/overview', 'superadmin/integrations', 'api/v1/superadmin/integrations'])
export class SuperadminIntegrationsOverviewController {
  constructor(private readonly service: SuperadminIntegrationsOverviewService) {}

  @ApiOperation({ summary: 'GET integrations-overview (root)' })
  @Get()
  getSummary(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.getSummary(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET integrations-overview (summary)' })
  @Get('summary')
  getSummaryAlias(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.getSummary(req, 'json');
  }
}
