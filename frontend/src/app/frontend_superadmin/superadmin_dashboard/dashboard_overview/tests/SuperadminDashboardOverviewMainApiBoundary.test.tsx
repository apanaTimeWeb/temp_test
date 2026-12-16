// RESPONSIBILITY: Protect the dashboard production API boundary from fixture-backed rendering.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SUPERADMINDASHBOARDOVERVIEW_API_CONTRACT_STATUS } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api';
import { useSuperadminDashboardOverviewAvailability } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/hooks/useSuperadminDashboardOverviewAvailability';

const mainSource = readFileSync(
  resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewMain.tsx'),
  'utf8',
);

describe('dashboard overview production data boundary', () => {
  it('exposes a verified API contract with live transport enabled', () => {
    expect(SUPERADMINDASHBOARDOVERVIEW_API_CONTRACT_STATUS.status).toBe('VERIFIED');
    expect(SUPERADMINDASHBOARDOVERVIEW_API_CONTRACT_STATUS.networkCallsEnabled).toBe(true);
    expect(useSuperadminDashboardOverviewAvailability().available).toBe(true);
  });
  it('does not import preview fixtures into the production Main route', () => {
    expect(mainSource).not.toMatch(/mocks\/fixtures/);
    expect(mainSource).toContain('useSuperadminDashboardOverviewAvailability');
    expect(mainSource).toContain('dashboard-overview-api-unavailable');
  });
});
