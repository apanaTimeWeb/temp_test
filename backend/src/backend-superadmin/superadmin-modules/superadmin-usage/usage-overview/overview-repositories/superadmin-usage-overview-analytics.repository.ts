// RESPONSIBILITY: Analytics projection for usage-overview reading asynchronously from UsageOverviewRepositoryPort.
// FLOW: services -> SuperadminUsageOverviewAnalyticsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { computeSystemUsageAggregates } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-domain/superadmin-usage-overview-read-model.domain.js';
import type {
  SystemUsageAggregates,
  UsageOverviewRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

@Injectable()
export class SuperadminUsageOverviewAnalyticsRepository {
  constructor(private readonly searchRepo: UsageOverviewRepositoryPort) {}

  async computeAggregatesAsync(): Promise<SystemUsageAggregates> {
    return computeSystemUsageAggregates(await this.searchRepo.allAsync());
  }
}
