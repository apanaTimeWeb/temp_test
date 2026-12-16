// RESPONSIBILITY: Standalone test-only repository double & harness for usage-quota-requests unit tests.
// FLOW: unit tests -> usage-quota-requests.harness.ts -> explicit QuotaRequestsRepositoryPort double

import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-rag.mapper.js';
import { SuperadminUsageQuotaRequestsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.js';
import { SuperadminUsageQuotaRequestsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-authorization.service.js';
import { SuperadminUsageQuotaRequestsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestApproveService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-approve.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-kpis-query.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-list-query.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestRejectService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-reject.service.js';
import { USAGE_QUOTA_REQUESTS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-tests/fixtures/superadmin-usage-quota-requests-mock-scenarios.js';
import type {
  QuotaRequestRecord,
  QuotaRequestsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

function createRepositoryDouble(responseMapper: SuperadminUsageQuotaRequestsResponseMapper): QuotaRequestsRepositoryPort {
  const store = new Map<string, QuotaRequestRecord>(
    USAGE_QUOTA_REQUESTS_MOCK_SCENARIOS.map((item) => [item.id, item]),
  );

  return {
    async allAsync() {
      return Array.from(store.values());
    },
    async findByIdAsync(id: string) {
      return store.get(id) ?? null;
    },
    async listAsync(status?: string) {
      const all = Array.from(store.values());
      if (!status || status === 'ALL') return all;
      return all.filter((item) => item.status === status);
    },
    async findPageAsync(filter) {
      const all = Array.from(store.values());
      const filtered = all.filter((item) => {
        if (filter.status && filter.status !== 'ALL' && item.status !== filter.status) return false;
        if (filter.resourceType && filter.resourceType !== 'ALL' && item.resourceType !== filter.resourceType) {
          return false;
        }
        if (filter.search) {
          const needle = filter.search.toLowerCase();
          const hay = `${item.id} ${item.libraryName} ${item.businessJustification ?? ''}`.toLowerCase();
          if (!hay.includes(needle)) return false;
        }
        return true;
      });
      const start = (filter.page - 1) * filter.limit;
      return {
        items: filtered.slice(start, start + filter.limit),
        total: filtered.length,
        page: filter.page,
        limit: filter.limit,
        summary: responseMapper.computeKpis(all),
      };
    },
    async saveAsync(record) {
      store.set(record.id, record);
    },
  };
}

export function createUsageQuotaRequestsHarness() {
  const responseMapper = new SuperadminUsageQuotaRequestsResponseMapper();
  const repository = createRepositoryDouble(responseMapper);
  const auth = new SuperadminUsageQuotaRequestsAuthorizationService();
  const ragMapper = new SuperadminUsageQuotaRequestsRagMapper();

  const orchestrator = new SuperadminUsageQuotaRequestsOrchestratorService(
    new SuperadminUsageQuotaRequestsQuotaRequestListQueryService(
      auth,
      repository,
      responseMapper,
      ragMapper,
    ),
    new SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService(auth, repository, responseMapper),
    new SuperadminUsageQuotaRequestsQuotaRequestApproveService(auth, repository),
    new SuperadminUsageQuotaRequestsQuotaRequestRejectService(auth, repository),
  );

  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS),
  };

  return { orchestrator, actor };
}
