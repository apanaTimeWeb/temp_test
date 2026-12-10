// RESPONSIBILITY: Superadmin module artifact for superadmin-api-access-keys-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-services/superadmin-api-access-keys.service.js';

test('api-access-keys issues and revokes API keys', async () => {
  const service = new SuperadminApiAccessKeysService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: [
      'superadmin.api_access.keys.view',
      'superadmin.api_access.keys.create',
      'superadmin.api_access.keys.revoke',
    ],
  };
  const issued = await service.issue(actor, {
    libraryId: 'lib-1',
    label: 'ERP Sync Key',
    scopes: ['members:read'],
  });
  assert.equal(issued.status, 'ACTIVE');
  const revoked = await service.revoke(actor, issued.id);
  assert.equal(revoked.status, 'REVOKED');
});
