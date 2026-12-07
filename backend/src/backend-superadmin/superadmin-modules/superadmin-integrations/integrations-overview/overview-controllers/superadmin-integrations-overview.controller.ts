import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminIntegrationsOverviewService } from '../overview-services/superadmin-integrations-overview.service.ts';

@Controller('superadmin/integrations/overview')
export class SuperadminIntegrationsOverviewController {
  constructor(private readonly service: SuperadminIntegrationsOverviewService) {}

  @Get()
  getSummary(@Headers() headers: Record<string, string | undefined>) {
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
