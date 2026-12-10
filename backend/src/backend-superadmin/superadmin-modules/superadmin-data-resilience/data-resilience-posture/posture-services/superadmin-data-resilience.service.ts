// RESPONSIBILITY: Superadmin application service for superadmin-data-resilience.service.
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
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
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.repo.getPosture();
  }
}
