// RESPONSIBILITY: Behavioral unit tests for superadmin-notifications-usage.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminNotificationsUsageRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-mappers/superadmin-notifications-usage-rag.mapper.js';
import { SuperadminNotificationsUsageRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-repositories/superadmin-notifications-usage.repository.js';
import { SuperadminNotificationsUsageService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-services/superadmin-notifications-usage.service.js';

const SUPERADMIN_ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.notifications.usage.view'],
} as const;

function createUsageDataSource(logs: Array<{ channel: string; status: string }>) {
  return {
    isInitialized: true,
    async query(sql: string) {
      if (sql.includes('COUNT(*) FILTER')) {
        const email_sent = logs.filter((l) => l.channel === 'EMAIL').length;
        const sms_sent = logs.filter((l) => l.channel === 'SMS').length;
        const whatsapp_sent = logs.filter((l) => l.channel === 'WHATSAPP').length;
        const total_sent = logs.length;
        const delivered_count = logs.filter((l) => l.status === 'DELIVERED' || l.status === 'SENT').length;
        return [
          {
            email_sent,
            sms_sent,
            whatsapp_sent,
            total_sent,
            delivered_count,
            delivery_rate_percent: total_sent === 0 ? 0 : Math.round((delivered_count / total_sent) * 10000) / 100,
          },
        ];
      }
      if (sql.includes('GROUP BY channel')) return [];
      if (sql.includes('GROUP BY DATE_TRUNC')) return [];
      if (sql.includes("status IN ('FAILED', 'BOUNCED')")) return [];
      if (sql.includes('superadmin_notifications_templates_records')) return [{ cnt: 10 }];
      return [];
    },
  };
}

test('notifications-usage aggregates channel counts and delivery rate from PostgreSQL records', async () => {
  const repo = new SuperadminNotificationsUsageRepository(
    createUsageDataSource([
      { channel: 'EMAIL', status: 'DELIVERED' },
      { channel: 'EMAIL', status: 'FAILED' },
      { channel: 'SMS', status: 'SENT' },
      { channel: 'WHATSAPP', status: 'DELIVERED' },
    ]) as never,
  );
  const service = new SuperadminNotificationsUsageService(repo);
  const res = await service.getUsage(SUPERADMIN_ACTOR);

  assert.equal(res.emailSent, 2);
  assert.equal(res.smsSent, 1);
  assert.equal(res.whatsappSent, 1);
  assert.equal(res.totalSent, 4);
  assert.equal(res.deliveredCount, 3);
  assert.equal(res.deliveryRatePercent, 75);
});

test('notifications-usage returns zero metrics when zero delivery logs exist', async () => {
  const repo = new SuperadminNotificationsUsageRepository(createUsageDataSource([]) as never);
  const service = new SuperadminNotificationsUsageService(repo);
  const res = await service.getUsage(SUPERADMIN_ACTOR);

  assert.equal(res.emailSent, 0);
  assert.equal(res.smsSent, 0);
  assert.equal(res.whatsappSent, 0);
  assert.equal(res.totalSent, 0);
  assert.equal(res.deliveredCount, 0);
  assert.equal(res.deliveryRatePercent, 0);
});

test('notifications-usage fails closed when DataSource is uninitialized', async () => {
  const repo = new SuperadminNotificationsUsageRepository(undefined);
  const service = new SuperadminNotificationsUsageService(repo);

  await assert.rejects(() => service.getUsage(SUPERADMIN_ACTOR), /DataSource is not initialized/i);
});

test('notifications-usage rejects unauthorized actor and invalid days parameter', async () => {
  const repo = new SuperadminNotificationsUsageRepository(createUsageDataSource([]) as never);
  const service = new SuperadminNotificationsUsageService(repo);

  await assert.rejects(
    () =>
      service.getUsage({
        actorId: 'viewer-1',
        roleId: 'STAFF',
        permissions: [],
      }),
    /FORBIDDEN|permission|role|superadmin/i,
  );

  await assert.rejects(() => service.getUsage(SUPERADMIN_ACTOR, { days: 0 }), /days must be an integer/i);
});

test('notifications-usage RAG mapper formats summary document', async () => {
  const repo = new SuperadminNotificationsUsageRepository(
    createUsageDataSource([{ channel: 'EMAIL', status: 'DELIVERED' }]) as never,
  );
  const service = new SuperadminNotificationsUsageService(repo);
  const summary = await service.getUsage(SUPERADMIN_ACTOR);
  const rag = SuperadminNotificationsUsageRagMapper.toRagDocument([summary as unknown as Record<string, unknown>]);

  assert.equal(rag.format, 'rag');
  assert.equal(rag.module, 'superadmin-notifications-usage');
  assert.equal(rag.total, 1);
  assert.match(rag.document, /emailSent/);
});
