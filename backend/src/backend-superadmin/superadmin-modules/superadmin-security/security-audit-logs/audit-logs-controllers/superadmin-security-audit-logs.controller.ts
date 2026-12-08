import { Controller, Get, Headers, Query } from '@nestjs/common';
import { SuperadminSecurityAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-services/superadmin-security-audit-logs.service.js';

@Controller('superadmin/security/audit-logs')
export class SuperadminSecurityAuditLogsController {
  constructor(private readonly service: SuperadminSecurityAuditLogsService) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query('format') format?: 'json' | 'rag',
  ) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.audit_logs.view'];
    return this.service.list(
      {
        actorId: headers['x-actor-id'] ?? 'superadmin-system',
        roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
        permissions,
      },
      format,
    );
  }
}
