// RESPONSIBILITY: Persistence layer for usage-overview (analytics): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: services -> SuperadminUsageOverviewAnalyticsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { computeSystemUsageAggregates } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-domain/superadmin-usage-overview-read-model.domain.js';
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';

import type { SystemUsageAggregates } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

/**
 * superadmin-usage-overview-analytics.repository implementation.
 */
@Injectable()
export class SuperadminUsageOverviewAnalyticsRepository {
  constructor(private readonly searchRepo: SuperadminUsageOverviewSearchRepository) {}

  /**
   * @description Executes computeAggregates operation.
   * @returns Operation result.
   */
  computeAggregates(): SystemUsageAggregates {
    return computeSystemUsageAggregates(this.searchRepo.all());
  }
}
