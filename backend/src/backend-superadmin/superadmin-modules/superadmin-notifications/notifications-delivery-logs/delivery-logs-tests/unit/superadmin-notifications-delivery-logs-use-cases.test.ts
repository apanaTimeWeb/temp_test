// RESPONSIBILITY: Superadmin module artifact for superadmin-notifications-delivery-logs-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminNotificationsDeliveryLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-delivery-logs/delivery-logs-services/superadmin-notifications-delivery-logs.service.js';

test('notifications-delivery-logs filters by channel with authz', () => {
  const service = new SuperadminNotificationsDeliveryLogsService();
  service.seed([
    { id: 'dl-1', channel: 'WHATSAPP', recipient: '+919800000001', status: 'DELIVERED', sentAt: '2026-06-01T00:00:00.000Z' },
    { id: 'dl-2', channel: 'EMAIL', recipient: 'a@b.com', status: 'SENT', sentAt: '2026-06-01T00:00:00.000Z' },
  ]);
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.notifications.delivery_logs.view'],
  };
  assert.equal(service.list(actor, 'WHATSAPP').total, 1);
});
