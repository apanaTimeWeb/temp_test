// RESPONSIBILITY: Application service for integrations-overview API guard & library lookup probes.
// FLOW: SuperadminIntegrationsOverviewController -> SuperadminIntegrationsOverviewApiGuardProbeService -> SuperadminIntegrationsOverviewReadRepository

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminIntegrationsOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-read.repository.js';

import type { SuperadminIntegrationsOverviewApiGuardProbeRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-dto/superadmin-integrations-overview-api-guard-probe-request.dto.js';

@Injectable()
export class SuperadminIntegrationsOverviewApiGuardProbeService {
  constructor(private readonly repository: SuperadminIntegrationsOverviewReadRepository) {}

  async listLibraries(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.integrations.overview.view', 'INTEGRATIONS.OVERVIEW.FORBIDDEN');
    const data = await this.repository.listLibrariesAsync();
    return { success: true, data, message: 'OK' };
  }

  async evaluateProbe(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    dto: SuperadminIntegrationsOverviewApiGuardProbeRequestDto,
  ) {
    assertSuperadminActor(actor, 'superadmin.integrations.overview.view', 'INTEGRATIONS.OVERVIEW.FORBIDDEN');
    const data = await this.repository.evaluateApiGuardProbeAsync(dto);
    return { success: true, data, message: 'Evaluated' };
  }
}
