// RESPONSIBILITY: Superadmin module artifact for superadmin-system-health-overview-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminSystemHealthOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-services/superadmin-system-health-overview.service.js';
import { SuperadminSystemHealthOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-repositories/superadmin-system-health-overview-read.repository.js';

test('system-health-overview returns health status with authz', async () => {
  const ds = { isInitialized: true, query: async () => [{ lag: 0 }] } as unknown as import('typeorm').DataSource;
  const service = new SuperadminSystemHealthOverviewService(new SuperadminSystemHealthOverviewReadRepository(ds));
  const res = await service.getHealth({
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.system.health.view'],
  });
  assert.equal(res.status, 'HEALTHY');
});
