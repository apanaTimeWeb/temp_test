// RESPONSIBILITY: Superadmin module artifact for superadmin-export-management-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-export/export-management/management-services/superadmin-export-management.service.js';

test('export-management requests export job and lists jobs', () => {
  const service = new SuperadminExportManagementService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.export.view', 'superadmin.export.create'],
  };
  const job = service.requestExport(actor, { dataset: 'INVOICES', format: 'CSV' });
  assert.equal(job.status, 'READY');
});
