import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminIntegrationsLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-logs/logs-services/superadmin-integrations-logs.service.js';

@Controller('superadmin/integrations/logs')
export class SuperadminIntegrationsLogsController {
  constructor(private readonly service: SuperadminIntegrationsLogsService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.integrations.logs.view'];
    return this.service.list({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
