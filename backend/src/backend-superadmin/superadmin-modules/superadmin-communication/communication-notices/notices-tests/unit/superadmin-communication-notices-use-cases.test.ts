// RESPONSIBILITY: Superadmin module artifact for superadmin-communication-notices-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminCommunicationNoticesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-services/superadmin-communication-notices.service.js';

test('communication-notices publishes notice, lists, and emits RAG output', async () => {
  const service = new SuperadminCommunicationNoticesService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.communication.notices.view', 'superadmin.communication.notices.create'],
  };

  const published = await service.publish(actor, {
    title: 'Scheduled Maintenance Window',
    message: 'Platform maintenance will occur Sunday 2 AM IST.',
    validTill: '2026-12-31',
    targetLibrariesCount: 42,
  });
  assert.equal(published.status, 'ACTIVE');

  const rag = await service.list(actor, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
  assert.match(rag.document, /Scheduled Maintenance Window/);
});
