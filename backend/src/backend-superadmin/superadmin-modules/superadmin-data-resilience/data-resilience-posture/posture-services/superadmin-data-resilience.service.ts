// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable, Optional } from '@nestjs/common';
import {
  SuperadminDataResilienceRepository,
  type DataResiliencePostureRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/posture-repositories/superadmin-data-resilience.repository.js';

/**
 * superadmin-data-resilience.service implementation.
 */
@Injectable()
export class SuperadminDataResilienceService {
  private readonly repo: SuperadminDataResilienceRepository;

  constructor(@Optional() repository?: SuperadminDataResilienceRepository) {
    this.repo = repository ?? new SuperadminDataResilienceRepository();
  }

  getPosture(actor: {
    actorId: string;
    roleId: string;
    permissions: readonly string[];
  }): DataResiliencePostureRecord {
    if (
      !actor?.actorId ||
      (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') ||
      !actor.permissions.includes('superadmin.data_resilience.view')
    ) {
      throw new ForbiddenException('DATA_RESILIENCE.FORBIDDEN');
    }
    return this.repo.getPosture();
  }
}
