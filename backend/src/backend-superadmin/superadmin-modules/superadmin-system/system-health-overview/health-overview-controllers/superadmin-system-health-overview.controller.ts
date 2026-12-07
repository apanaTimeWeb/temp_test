import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminSystemHealthOverviewService } from '../health-overview-services/superadmin-system-health-overview.service.ts';

@Controller('superadmin/system/health-overview')
export class SuperadminSystemHealthOverviewController {
  constructor(private readonly service: SuperadminSystemHealthOverviewService) {}

  @Get()
  getHealth(@Headers() headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.system.health.view'];
    return this.service.getHealth({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
