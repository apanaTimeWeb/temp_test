import { Injectable } from '@nestjs/common';
import { computeSystemUsageAggregates } from '../overview-domain/superadmin-usage-overview-read-model.domain.ts';
import type { SystemUsageAggregates } from '../overview-types/superadmin-usage-overview-types.ts';
import { SuperadminUsageOverviewSearchRepository } from './superadmin-usage-overview-search.repository.ts';

@Injectable()
export class SuperadminUsageOverviewAnalyticsRepository {
  constructor(private readonly searchRepo: SuperadminUsageOverviewSearchRepository) {}

  computeAggregates(): SystemUsageAggregates {
    return computeSystemUsageAggregates(this.searchRepo.all());
  }
}
