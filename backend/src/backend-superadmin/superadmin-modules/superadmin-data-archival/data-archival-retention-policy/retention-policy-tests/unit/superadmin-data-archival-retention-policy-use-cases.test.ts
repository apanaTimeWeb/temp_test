// RESPONSIBILITY: Superadmin module artifact for superadmin-data-archival-retention-policy-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

test('data-archival-retention-policy updates policy with authz', () => {
  const service = new SuperadminDataArchivalRetentionPolicyService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.data_archival.view', 'superadmin.data_archival.manage'],
  };
  const updated = service.updatePolicy(actor, { archiveAfterDays: 180, purgeAfterDays: 730, legalHoldEnabled: true });
  assert.equal(updated.legalHoldEnabled, true);
});
