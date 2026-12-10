// RESPONSIBILITY: Superadmin module artifact for superadmin-notifications-templates-use-cases.test.ts.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminNotificationsTemplatesService } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-templates/templates-services/superadmin-notifications-templates.service.js';

test('notifications-templates upserts and lists templates', async () => {
  const service = new SuperadminNotificationsTemplatesService();
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.notifications.templates.view', 'superadmin.notifications.templates.update'],
  };
  await service.upsert(actor, {
    id: 'tpl-payment-due',
    name: 'Payment Due Reminder',
    description: 'Automated 3-day payment reminder template',
    defaultPriority: 'HIGH',
  });
  assert.equal((await service.list(actor)).total, 1);
});
