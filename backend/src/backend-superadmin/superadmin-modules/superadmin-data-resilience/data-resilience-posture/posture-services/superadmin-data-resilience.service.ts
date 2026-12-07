import { ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class SuperadminDataResilienceService {
  getPosture(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.data_resilience.view')) {
      throw new ForbiddenException('DATA_RESILIENCE.FORBIDDEN');
    }
    return { rpoMinutes: 15, rtoMinutes: 60, multiRegionReplicaHealthy: true, generatedAt: new Date().toISOString() };
  }
}
