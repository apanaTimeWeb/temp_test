import { Controller, Get, Headers } from '@nestjs/common';
import { SuperadminDataResilienceService } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-services/superadmin-data-resilience.service.js';

@Controller('superadmin/data-resilience')
export class SuperadminDataResilienceController {
  constructor(private readonly service: SuperadminDataResilienceService) {}

  @Get()
  getPosture(@Headers() headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.data_resilience.view'];
    return this.service.getPosture({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
