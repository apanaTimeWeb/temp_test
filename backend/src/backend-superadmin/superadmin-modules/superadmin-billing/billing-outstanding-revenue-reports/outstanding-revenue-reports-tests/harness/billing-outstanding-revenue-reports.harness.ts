import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION } from '../../outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.ts';
import { SuperadminBillingOutstandingRevenueReportsResponseMapper } from '../../outstanding-revenue-reports-mappers/superadmin-billing-outstanding-revenue-reports-response.mapper.ts';
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '../../outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.ts';
import { SuperadminBillingOutstandingRevenueReportsQueryService } from '../../outstanding-revenue-reports-services/superadmin-billing-outstanding-revenue-reports-query.service.ts';
import { seedOutstandingRevenueRepository } from './billing-outstanding-revenue-reports.seed.ts';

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
