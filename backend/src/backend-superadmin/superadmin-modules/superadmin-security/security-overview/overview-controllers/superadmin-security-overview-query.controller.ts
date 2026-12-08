import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminSecurityOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-services/superadmin-security-overview.service.js';

@Controller('superadmin/security/overview')
export class SuperadminSecurityOverviewQueryController {
  constructor(private readonly service: SuperadminSecurityOverviewService) {}

  @Get()
  getPosture(@Headers() headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.security.overview.view'];
    return this.service.getPosture({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
