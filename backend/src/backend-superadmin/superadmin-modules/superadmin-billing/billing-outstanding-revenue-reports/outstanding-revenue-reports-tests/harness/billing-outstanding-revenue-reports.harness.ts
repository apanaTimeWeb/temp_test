// RESPONSIBILITY: Standalone harness for billing-outstanding-revenue-reports (offline test execution).
// FLOW: unit tests -> billing-outstanding-revenue-reports.harness.ts -> seeded in-memory state

import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import { SuperadminBillingOutstandingRevenueReportsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-mappers/superadmin-billing-outstanding-revenue-reports-response.mapper.js';
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.js';
import { SuperadminBillingOutstandingRevenueReportsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-services/superadmin-billing-outstanding-revenue-reports-query.service.js';
import { seedOutstandingRevenueRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-tests/harness/billing-outstanding-revenue-reports.seed.js';

export function createOutstandingRevenueReportsHarness() {
  const repository = new SuperadminBillingOutstandingRevenueReportsReadRepository();
  seedOutstandingRevenueRepository(repository);
  const mapper = new SuperadminBillingOutstandingRevenueReportsResponseMapper();
  const queryService = new SuperadminBillingOutstandingRevenueReportsQueryService(
    repository,
    mapper,
  );
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: [SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION],
  };
  return { queryService, actor };
}
