// RESPONSIBILITY: Behavioral unit tests for superadmin-notifications-delivery-logs.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminNotificationsDeliveryLogsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-mappers/superadmin-notifications-delivery-logs-rag.mapper.js';
import { SuperadminNotificationsDeliveryLogsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-repositories/superadmin-notifications-delivery-logs.repository.js';
import { SuperadminNotificationsDeliveryLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-services/superadmin-notifications-delivery-logs.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.notifications.delivery_logs.view'],
};

test('notifications-delivery-logs filters by channel, status, projects RAG, and enforces authz', async () => {
  const repo = new SuperadminNotificationsDeliveryLogsRepository();
  const service = new SuperadminNotificationsDeliveryLogsService(repo);
  service.seed([
    { id: 'dl-1', channel: 'WHATSAPP', recipient: '+919800000001', status: 'DELIVERED', sentAt: '2026-06-01T00:00:00.000Z' },
    { id: 'dl-2', channel: 'EMAIL', recipient: 'a@b.com', status: 'SENT', sentAt: '2026-06-01T00:00:00.000Z' },
  ]);

  const wa = await service.list(fullActor, 'WHATSAPP');
  assert.equal(wa.total, 1);

  const rag = SuperadminNotificationsDeliveryLogsRagMapper.toRagDocument(
    wa.items as unknown as readonly Record<string, unknown>[],
  );
  assert.equal(rag.format, 'rag');
  assert.equal(rag.total, 1);

  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
  await assert.rejects(() => service.list(fullActor, 'INVALID_CHANNEL'), /INVALID_FILTER|Invalid/);
});

test('notifications-delivery-logs repository fails closed when DataSource is uninitialized', async () => {
  const repo = new SuperadminNotificationsDeliveryLogsRepository(undefined);
  await assert.rejects(() => repo.findByFilterAsync({}), /not initialized/i);
});
