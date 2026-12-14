// RESPONSIBILITY: Define source-level test coverage for system health overview using declared fixtures/contracts.
// FLOW: Test runner -> superadmin_system/system_health_overview/tests/SuperadminSystemHealthOverviewPreviewOnlyApiContract.test.ts -> assertions.
import { SUPERADMINSYSTEMHEALTHOVERVIEW_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';
import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/config/superadmin_system_health_overview.url_config';
import { describe, expect, it } from 'vitest';

describe('superadmin_system/system_health_overview live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.GET).toBe('/api/v1/superadmin/system/health-overview');
  });
});
