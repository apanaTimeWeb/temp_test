import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminSystemHealthOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-services/superadmin-system-health-overview.service.js';

test('system-health-overview returns health status with authz', () => {
  const service = new SuperadminSystemHealthOverviewService();
  const res = service.getHealth({
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.system.health.view'],
  });
  assert.equal(res.status, 'HEALTHY');
});
