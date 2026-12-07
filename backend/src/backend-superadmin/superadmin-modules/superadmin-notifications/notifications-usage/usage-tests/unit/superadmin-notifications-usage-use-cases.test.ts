import assert from 'node:assert/strict';
import test from 'node:test';
import { SuperadminNotificationsUsageService } from '../../usage-services/superadmin-notifications-usage.service.ts';

test('notifications-usage returns channel usage summary', () => {
  const service = new SuperadminNotificationsUsageService();
  const res = service.getUsage({
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.notifications.usage.view'],
  });
  assert.ok(res.deliveryRatePercent > 90);
});
