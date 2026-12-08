// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Headers, Query, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIntegrationsOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-services/superadmin-integrations-overview.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller('superadmin/integrations/overview')
export class SuperadminIntegrationsOverviewController {
  constructor(private readonly service: SuperadminIntegrationsOverviewService) {}

  @Get()
  getSummary(@Headers() headers: Record<string, string | undefined>,
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.integrations.overview.view'];
    return this.service.getSummary({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
