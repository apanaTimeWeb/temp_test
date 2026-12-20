// RESPONSIBILITY: Ambient host-contract stubs for offline compilation/tests of dashboard-overview (Rule 0A.2 item 7).
// FLOW: dashboard-overview tests -> core-contracts.stub.ts

import type { DashboardOverviewSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview-types.js';

export interface DashboardOverviewReadPort {
  isDatabaseReady(): boolean;
  fetchOverviewSnapshot(sinceDate?: Date | null): Promise<DashboardOverviewSnapshot>;
}
