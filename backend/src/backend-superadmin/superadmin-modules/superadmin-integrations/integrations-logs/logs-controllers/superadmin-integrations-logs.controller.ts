// RESPONSIBILITY: HTTP boundary of integrations-logs: serves GET /superadmin/integrations/logs, GET /superadmin/integrations/logs/:logId; verifies the actor via guards and delegates to SuperadminIntegrationsLogsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminIntegrationsLogsController -> SuperadminIntegrationsLogsService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminIntegrationsLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-logs/logs-services/superadmin-integrations-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - integrations-logs')
@Controller(['superadmin/integrations/logs', 'api/v1/superadmin/integrations/logs'])
export class SuperadminIntegrationsLogsController {
  constructor(private readonly service: SuperadminIntegrationsLogsService) {}

  @ApiOperation({ summary: 'GET integrations-logs (root)' })
  @Get()
  list(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.list(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET integrations-logs (:logId)' })
  @Get(':logId')
  getLogById(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('logId') logId: string) {
    void logId;
    return this.list(req, 'json');
  }
}
