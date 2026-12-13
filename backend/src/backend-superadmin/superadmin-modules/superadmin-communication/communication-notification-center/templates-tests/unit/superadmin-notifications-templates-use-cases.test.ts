// RESPONSIBILITY: Behavioral unit tests for superadmin-notifications-templates.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminNotificationsTemplatesRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-mappers/superadmin-notifications-templates-rag.mapper.js';
import { SuperadminNotificationsTemplatesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-repositories/superadmin-notifications-templates.repository.js';
import { SuperadminNotificationsTemplatesService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-services/superadmin-notifications-templates.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.notifications.templates.view', 'superadmin.notifications.templates.update'],
};

test('notifications-templates upserts, lists templates, and emits RAG document', async () => {
  const repo = new SuperadminNotificationsTemplatesRepository();
  repo.seed([]);
  const service = new SuperadminNotificationsTemplatesService(repo);

  await service.upsert(fullActor, {
    id: 'tpl-payment-due',
    name: 'Payment Due Reminder',
    description: 'Automated 3-day payment reminder template',
    defaultPriority: 'HIGH',
  });
  const listed = await service.list(fullActor);
  assert.equal(listed.total, 1);

  const rag = SuperadminNotificationsTemplatesRagMapper.toRagDocument(listed.items);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.total, 1);
});

test('notifications-templates fails closed on uninitialized DataSource, path/body mismatch, and RBAC', async () => {
  const unseededRepo = new SuperadminNotificationsTemplatesRepository(undefined);
  await assert.rejects(() => unseededRepo.findAllAsync(), /not initialized/i);

  const seededRepo = new SuperadminNotificationsTemplatesRepository();
  seededRepo.seed([]);
  const service = new SuperadminNotificationsTemplatesService(seededRepo);

  await assert.rejects(
    () =>
      service.upsertById(fullActor, 'tpl-1', {
        id: 'tpl-other',
        name: 'Mismatch Template',
        description: 'Should reject mismatched id',
        defaultPriority: 'LOW',
      }),
    /does not match/i,
  );
  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});
