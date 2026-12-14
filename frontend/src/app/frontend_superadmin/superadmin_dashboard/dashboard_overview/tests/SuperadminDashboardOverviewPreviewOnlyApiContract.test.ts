// RESPONSIBILITY: Define source-level test coverage for dashboard overview using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_dashboard/dashboard_overview/tests/SuperadminDashboardOverviewPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMINDASHBOARDOVERVIEW_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api';
import { SUPERADMIN_DASHBOARD_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';
import { describe, expect, it } from 'vitest';

describe('superadmin_dashboard/dashboard_overview live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_DASHBOARD_OVERVIEW_API.GET).toBe('/api/v1/superadmin/dashboard/overview');
  });
});
