import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '../../overview-constants/superadmin-usage-overview-constants.ts';
import { SuperadminUsageOverviewRagMapper } from '../../overview-mappers/superadmin-usage-overview-rag.mapper.ts';
import { SuperadminUsageOverviewResponseMapper } from '../../overview-mappers/superadmin-usage-overview-response.mapper.ts';
import { SuperadminUsageOverviewSearchRepository } from '../../overview-repositories/superadmin-usage-overview-search.repository.ts';
import { SuperadminUsageOverviewAuthorizationService } from '../../overview-services/superadmin-usage-overview-authorization.service.ts';
import { SuperadminUsageOverviewLibraryUsageDetailQueryService } from '../../overview-services/superadmin-usage-overview-library-usage-detail-query.service.ts';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from '../../overview-services/superadmin-usage-overview-system-usage-summary-query.service.ts';
import { SuperadminUsageOverviewUsageListQueryService } from '../../overview-services/superadmin-usage-overview-usage-list-query.service.ts';
import { seedUsageOverviewRepository } from './usage-overview.seed.ts';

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
