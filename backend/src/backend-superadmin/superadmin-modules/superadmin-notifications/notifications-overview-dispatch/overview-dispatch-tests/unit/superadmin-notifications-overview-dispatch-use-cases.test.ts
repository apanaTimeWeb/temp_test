// RESPONSIBILITY: Superadmin module artifact for superadmin-notifications-overview-dispatch-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminNotificationsOverviewDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-services/superadmin-notifications-overview-dispatch.service.js';

test('notifications-overview-dispatch validates channels and dispatches notification', async () => {
  const service = new SuperadminNotificationsOverviewDispatchService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.notifications.dispatch.view', 'superadmin.notifications.dispatch.create'],
  };

  const dispatched = await service.dispatch(actor, {
    category: 'PAYMENT_REMINDER',
    title: 'Monthly Subscription Due',
    message: 'Your monthly subscription invoice is due within 3 days.',
    targetScope: 'GLOBAL',
    targetRole: 'LIBRARY_ADMIN',
    channels: ['EMAIL', 'WHATSAPP'],
    priority: 'HIGH',
  });
  assert.equal(dispatched.status, 'DISPATCHED');
  assert.equal((await service.list(actor)).total, 1);
});
