// RESPONSIBILITY: Behavioral unit tests for superadmin-notifications-overview-dispatch.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminNotificationsOverviewDispatchRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-mappers/superadmin-notifications-overview-dispatch-rag.mapper.js';
import { SuperadminNotificationsOverviewDispatchReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-read.repository.js';
import { SuperadminNotificationsOverviewDispatchService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-services/superadmin-notifications-overview-dispatch.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.notifications.dispatch.view', 'superadmin.notifications.dispatch.create'],
};

function createFakeDispatchDataSource() {
  const store = new Map<string, Record<string, unknown>>();
  const queries: string[] = [];
  const execQuery = async (sql: string, params: unknown[] = []) => {
    queries.push(sql);
    if (sql.includes('INSERT INTO public.superadmin_notifications_dispatch_records')) {
      store.set(String(params[0]), {
        id: params[0],
        category: params[1],
        title: params[2],
        message: params[3],
        target_scope: params[4],
        target_account_id: params[5],
        target_role: params[6],
        target_account: params[7] ? JSON.parse(String(params[7])) : null,
        target_recipient: params[8] ? JSON.parse(String(params[8])) : null,
        channels: params[9] ? JSON.parse(String(params[9])) : [],
        priority: params[10],
        status: params[11],
        failure_reason: params[12],
        retry_count: params[13],
        max_retries: params[14],
        created_at: params[15],
        sent_at: params[16],
        delivered_at: params[17],
        last_retry_at: params[18],
        idempotency_key: params[19],
        is_read: params[20],
      });
      return [{ id: params[0] }];
    }
    if (sql.includes('FROM public.libraries l') && sql.includes('LEFT JOIN public.branches br')) {
      return [
        {
          library_id: '11111111-1111-4111-8111-111111111111',
          branch_id: '22222222-2222-4222-8222-222222222222',
        },
        {
          library_id: '11111111-1111-4111-8111-111111111111',
          branch_id: '33333333-3333-4333-8333-333333333333',
        },
        {
          library_id: '44444444-4444-4444-8444-444444444444',
          branch_id: null,
        },
      ];
    }
    if (sql.includes('FROM public.superadmin_notifications_dispatch_records') && sql.includes('id = $1')) {
      const hit = store.get(String(params[0]));
      return hit ? [hit] : [];
    }
    if (sql.includes('FROM public.superadmin_notifications_dispatch_records')) {
      return Array.from(store.values());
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

test('notifications-overview-dispatch validates channels, dispatches, retries, and emits RAG', async () => {
  const { ds, queries } = createFakeDispatchDataSource();
  const repo = new SuperadminNotificationsOverviewDispatchReadRepository(ds as never);
  const service = new SuperadminNotificationsOverviewDispatchService(repo);

  const dispatched = await service.dispatch(fullActor, {
    category: 'PAYMENT_REMINDER',
    title: 'Monthly Subscription Due',
    message: 'Your monthly subscription invoice is due within 3 days.',
    targetScope: 'GLOBAL',
    targetRole: 'LIBRARY_ADMIN',
    channels: ['EMAIL', 'WHATSAPP'],
    priority: 'HIGH',
  });
  assert.equal(dispatched.status, 'DISPATCHED');
  assert.equal((await service.list(fullActor)).total, 1);
  assert.ok(queries.some((q) => q.includes('INSERT INTO public.superadmin_notifications_delivery_logs_records') && q.includes("'PENDING'")));
  assert.ok(queries.some((q) => q.includes('INSERT INTO public.audit_logs')));
  assert.ok(queries.some((q) => q.includes('INSERT INTO public.outbox_events')));
  assert.equal(queries.filter((q) => q.includes('INSERT INTO public.admin_notifications')).length, 3);

  const memberBroadcast = await service.dispatch(fullActor, {
    category: 'MAINTENANCE_ALERT',
    title: 'Member Holiday Notice',
    message: 'Library remains closed on Sunday for maintenance.',
    targetScope: 'GLOBAL',
    targetRole: 'MEMBER',
    channels: ['EMAIL'],
    priority: 'NORMAL',
  });
  assert.equal(memberBroadcast.targetRole, 'MEMBER');
  assert.equal(queries.filter((q) => q.includes('INSERT INTO public.admin_notifications')).length, 6);

  const retried = await service.retry(fullActor, dispatched.id);
  assert.equal(retried.status, 'DISPATCHED');
  assert.equal(retried.retryCount, 1);

  const rag = SuperadminNotificationsOverviewDispatchRagMapper.toRagDocument([dispatched]);
  assert.equal(rag.format, 'rag');
  assert.equal(rag.totalRecords, 1);
});

test('notifications-overview-dispatch fails closed on uninitialized DataSource, invalid scope, and bad retry id', async () => {
  const unseededRepo = new SuperadminNotificationsOverviewDispatchReadRepository(undefined);
  await assert.rejects(() => unseededRepo.findAllAsync(), /not initialized/i);

  const { ds } = createFakeDispatchDataSource();
  const repo = new SuperadminNotificationsOverviewDispatchReadRepository(ds as never);
  const service = new SuperadminNotificationsOverviewDispatchService(repo);

  await assert.rejects(
    () =>
      service.dispatch(fullActor, {
        category: 'PAYMENT_REMINDER',
        title: 'Account Specific Alert',
        message: 'Target account id should be required for ACCOUNT_SPECIFIC.',
        targetScope: 'ACCOUNT_SPECIFIC',
        channels: ['EMAIL'],
      }),
    /targetAccountId is required/,
  );
  await assert.rejects(() => service.retry(fullActor, 'not-a-uuid'), /valid UUID/);
  await assert.rejects(
    () => service.list({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});
