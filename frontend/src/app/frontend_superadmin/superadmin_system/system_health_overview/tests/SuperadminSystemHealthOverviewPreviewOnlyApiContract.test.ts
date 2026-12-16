// RESPONSIBILITY: Verify system_health_overview REST URL contract and Zod schema contracts.
// FLOW: Test runner -> superadmin_system/system_health_overview/tests/SuperadminSystemHealthOverviewPreviewOnlyApiContract.test.ts

import { describe, expect, it } from 'vitest';
import { SUPERADMINSYSTEMHEALTHOVERVIEW_API_CONTRACT_STATUS as contractStatus0 } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';
import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/config/superadmin_system_health_overview.url_config';
import {
  SystemHealthActionRequestSchema,
  SystemHealthDiagnosticsResponseSchema,
  SystemHealthOverviewResponseSchema,
} from '@/app/frontend_superadmin/superadmin_system/system_health_overview/schemas/SuperadminSystemHealthOverviewSchema';

describe('superadmin_system/system_health_overview live API contract', () => {
  it('exposes verified backend endpoints with live transport enabled', () => {
    expect(contractStatus0.status).toBe('VERIFIED');
    expect(contractStatus0.networkCallsEnabled).toBe(true);
    expect(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.GET).toBe('/api/v1/superadmin/system/health-overview');
    expect(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.DIAGNOSTICS).toBe('/api/v1/superadmin/system/health-overview/diagnostics');
    expect(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_API.ACTIONS).toBe('/api/v1/superadmin/system/health-overview/actions');
  });

  it('validates overview, diagnostics, and action payloads with Zod', () => {
    const overview = SystemHealthOverviewResponseSchema.parse({
      status: 'HEALTHY',
      postgresMaster: 'UP',
      outboxLagEvents: 0,
      runtimeControls: { apiRateLimiter: true, maintenanceGate: false },
    });
    expect(overview.status).toBe('HEALTHY');

    const diagnostics = SystemHealthDiagnosticsResponseSchema.parse({
      steps: [{ id: 's1', name: 'DB', category: 'Database', status: 'passed', latency: '2ms', details: 'OK' }],
      completedAt: '2026-12-16T08:00:00Z',
      totalDurationMs: 5,
    });
    expect(diagnostics.steps).toHaveLength(1);

    const action = SystemHealthActionRequestSchema.parse({
      actionType: 'toggle_flag',
      targetId: 'maintenanceGate',
      enabled: true,
    });
    expect(action.actionType).toBe('toggle_flag');
  });
});
