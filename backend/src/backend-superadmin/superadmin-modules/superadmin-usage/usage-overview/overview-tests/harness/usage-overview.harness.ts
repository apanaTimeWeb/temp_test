// RESPONSIBILITY: Standalone harness for usage-overview (offline test execution).
// FLOW: unit tests -> usage-overview.harness.ts -> seeded in-memory state

import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';
import { SuperadminUsageOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-rag.mapper.js';
import { SuperadminUsageOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-response.mapper.js';
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';
import { SuperadminUsageOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-authorization.service.js';
import { SuperadminUsageOverviewLibraryUsageDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-library-usage-detail-query.service.js';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-system-usage-summary-query.service.js';
import { SuperadminUsageOverviewUsageListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-usage-list-query.service.js';
import { seedUsageOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-tests/harness/usage-overview.seed.js';

export function createUsageOverviewHarness() {
  const repository = new SuperadminUsageOverviewSearchRepository();
  seedUsageOverviewRepository(repository);
  const auth = new SuperadminUsageOverviewAuthorizationService();
  const responseMapper = new SuperadminUsageOverviewResponseMapper();
  const ragMapper = new SuperadminUsageOverviewRagMapper();

  const listQuery = new SuperadminUsageOverviewUsageListQueryService(
    auth,
    repository,
    responseMapper,
    ragMapper,
  );
  const detailQuery = new SuperadminUsageOverviewLibraryUsageDetailQueryService(
    auth,
    repository,
    responseMapper,
  );
  const summaryQuery = new SuperadminUsageOverviewSystemUsageSummaryQueryService(
    auth,
    repository,
    responseMapper,
  );

  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS),
  };

  return { listQuery, detailQuery, summaryQuery, actor };
}
