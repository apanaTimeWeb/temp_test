// RESPONSIBILITY: Superadmin module artifact for superadmin-notifications-usage-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminNotificationsUsageService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-usage/usage-services/superadmin-notifications-usage.service.js';

test('notifications-usage returns channel usage summary', () => {
  const service = new SuperadminNotificationsUsageService();
  const res = service.getUsage({
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.notifications.usage.view'],
  });
  assert.ok(res.deliveryRatePercent > 90);
});
