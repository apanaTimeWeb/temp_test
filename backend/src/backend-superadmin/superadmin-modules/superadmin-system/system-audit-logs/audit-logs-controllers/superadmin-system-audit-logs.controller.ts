import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminSystemAuditLogsService } from '../audit-logs-services/superadmin-system-audit-logs.service.ts';

@Controller('superadmin/system/audit-logs')
export class SuperadminSystemAuditLogsController {
  constructor(private readonly service: SuperadminSystemAuditLogsService) {}

  @Get()
  list(@Headers() headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.system.audit_logs.view'];
    return this.service.list({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
