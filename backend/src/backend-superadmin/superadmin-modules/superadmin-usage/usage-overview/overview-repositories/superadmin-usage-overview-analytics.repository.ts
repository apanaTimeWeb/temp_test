// RESPONSIBILITY: Superadmin PostgreSQL repository for superadmin-usage-overview-analytics.repository.
// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';
import { computeSystemUsageAggregates } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-domain/superadmin-usage-overview-read-model.domain.js';
import type { SystemUsageAggregates } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';

/**
 * superadmin-usage-overview-analytics.repository implementation.
 */
@Injectable()
export class SuperadminUsageOverviewAnalyticsRepository {
  constructor(private readonly searchRepo: SuperadminUsageOverviewSearchRepository) {}

  computeAggregates(): SystemUsageAggregates {
    return computeSystemUsageAggregates(this.searchRepo.all());
  }
}
