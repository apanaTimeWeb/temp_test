// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Headers, Query, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminSecurityAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-services/superadmin-security-audit-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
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
