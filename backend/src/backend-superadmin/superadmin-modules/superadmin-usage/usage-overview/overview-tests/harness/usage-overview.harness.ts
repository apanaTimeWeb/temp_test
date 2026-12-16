// RESPONSIBILITY: Standalone test-only repository double & harness for usage-overview unit tests.
// FLOW: unit tests -> usage-overview.harness.ts -> explicit UsageOverviewRepositoryPort double

import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';
import { SuperadminUsageOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-rag.mapper.js';
import { SuperadminUsageOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-response.mapper.js';
import { SuperadminUsageOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-authorization.service.js';
import { SuperadminUsageOverviewLibraryUsageDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-library-usage-detail-query.service.js';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-system-usage-summary-query.service.js';
import { SuperadminUsageOverviewUsageListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-usage-list-query.service.js';
import { USAGE_OVERVIEW_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-tests/fixtures/superadmin-usage-overview-mock-scenarios.js';
import type { UsageOverviewRepositoryPort } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

function createRepositoryDouble(): UsageOverviewRepositoryPort {
  const rows = USAGE_OVERVIEW_MOCK_SCENARIOS;
  return {
    async allAsync() {
      return rows;
    },
    async findByIdAsync(libraryId: string) {
      return rows.find((r) => r.id === libraryId) ?? null;
    },
    async listAsync(filters) {
      const search = filters.search?.trim().toLowerCase() ?? '';
      const policy = filters.overagePolicy?.trim() ?? '';
      const planTier = filters.planTier?.trim().toLowerCase() ?? '';
      const severity = filters.severity?.trim() ?? '';
      const filtered = rows.filter((lib) => {
        if (search) {
          const hay = `${lib.id} ${lib.name} ${lib.planName}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        if (planTier && planTier !== 'all' && !lib.planName.toLowerCase().includes(planTier)) {
          return false;
        }
        if (policy && policy !== 'ALL' && lib.overagePolicy !== policy) return false;
        if (
          typeof filters.hasPendingRequest === 'boolean' &&
          lib.hasPendingRequest !== filters.hasPendingRequest
        ) {
          return false;
        }
        if (severity && severity !== 'ALL') {
          const statuses = [
            lib.branchUsage.status,
            lib.adminUsage.status,
            lib.staffUsage.status,
            lib.memberUsage.status,
            lib.storageUsage.status,
            lib.smsUsage.status,
            lib.whatsappUsage.status,
            lib.emailUsage.status,
            lib.apiUsage.status,
            lib.exportUsage.status,
            lib.backupUsage.status,
            lib.fileUploadUsage.status,
          ];
          if (!statuses.includes(severity as typeof lib.branchUsage.status)) return false;
        }
        return true;
      });
      const start = (filters.page - 1) * filters.limit;
      return {
        items: filtered.slice(start, start + filters.limit),
        total: filtered.length,
        page: filters.page,
        limit: filters.limit,
      };
    },
  };
}

export function createUsageOverviewHarness() {
  const repository = createRepositoryDouble();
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
