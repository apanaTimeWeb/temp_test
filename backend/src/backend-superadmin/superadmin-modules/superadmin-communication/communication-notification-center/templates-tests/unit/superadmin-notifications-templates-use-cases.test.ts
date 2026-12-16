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

function createFakeTemplatesDataSource() {
  const store = new Map<string, Record<string, unknown>>();
  const queries: string[] = [];
  const execQuery = async (sql: string, params: unknown[] = []) => {
    queries.push(sql);
    if (sql.includes('INSERT INTO public.superadmin_notifications_templates_records')) {
      store.set(String(params[0]), JSON.parse(String(params[1])));
      return [];
    }
    if (sql.includes('FROM public.superadmin_notifications_templates_records') && sql.includes('id = $1')) {
      const hit = store.get(String(params[0]));
      return hit ? [{ payload: hit }] : [];
    }
    if (sql.includes('FROM public.superadmin_notifications_templates_records')) {
      return Array.from(store.values()).map((payload) => ({ payload }));
    }
    return [];
  };
  return {
    queries,
    ds: {
      isInitialized: true,
      query: execQuery,
      transaction: async <T>(work: (m: { query: typeof execQuery }) => Promise<T>) =>
        work({ query: execQuery }),
    },
  };
}

test('notifications-templates upserts, lists templates, and emits RAG document', async () => {
  const { ds, queries } = createFakeTemplatesDataSource();
  const repo = new SuperadminNotificationsTemplatesRepository(ds as never);
  const service = new SuperadminNotificationsTemplatesService(repo);

  const saved = await service.upsert(fullActor, {
    id: 'tpl-payment-due',
    name: 'Payment Due Reminder',
    description: 'Automated 3-day payment reminder template',
    defaultPriority: 'HIGH',
    channelTemplates: {
      email: { enabled: true, subject: 'Invoice Due', body: 'Your payment is due soon.' },
    },
  });
  assert.equal(saved.channelTemplates?.email.subject, 'Invoice Due');
  assert.ok(queries.some((q) => q.includes('INSERT INTO public.audit_logs')));

  const listed = await service.list(fullActor);
  assert.equal(listed.total, 1);

  const rag = SuperadminNotificationsTemplatesRagMapper.toRagDocument(listed.items);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.total, 1);
});

test('notifications-templates fails closed on uninitialized DataSource, path/body mismatch, and RBAC', async () => {
  const unseededRepo = new SuperadminNotificationsTemplatesRepository(undefined);
  await assert.rejects(() => unseededRepo.findAllAsync(), /not initialized/i);

  const { ds } = createFakeTemplatesDataSource();
  const repo = new SuperadminNotificationsTemplatesRepository(ds as never);
  const service = new SuperadminNotificationsTemplatesService(repo);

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
