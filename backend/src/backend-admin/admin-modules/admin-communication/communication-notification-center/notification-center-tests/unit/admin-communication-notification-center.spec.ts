// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-communication-notification-center (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-tests/fixtures/admin-communication-notification-center-8states.fixture.js';
import { createAdminCommunicationNotificationCenterHarness } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-tests/harness/admin-communication-notification-center.harness.js';
import { mapAdminCommunicationNotificationCenterListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center-rag.mapper.js';
import { AdminCommunicationNotificationCenterRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center.repository.js';
import { AdminCommunicationNotificationCenterService } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-services/admin-communication-notification-center.service.js';
import { AdminNotificationCenterValidationException } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-exceptions/admin-communication-notification-center.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminCommunicationNotificationCenter unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminCommunicationNotificationCenterHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminCommunicationNotificationCenterListToRag(ADMINCOMMUNICATIONNOTIFICATIONCENTER_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-communication-notification-center');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing or invalid libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminCommunicationNotificationCenterRepository();
    const service = new AdminCommunicationNotificationCenterService(mockDs, repo);

    await assert.rejects(
      () => service.listNotifications(undefined),
      AdminNotificationCenterValidationException,
    );

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listNotifications(libraryId, undefined, undefined, undefined, 'true', 2, 10, 'overdue', 'true');
    assert.equal(res.meta?.total, 1);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
    assert.equal(queries[0]?.sql.includes("IN ('HIGH', 'URGENT')"), true);
    assert.equal(queries[0]?.sql.includes("COALESCE(b.name, '') ILIKE"), true);
  });

  it('creates, marks single notification read with branchName inside transactions, and marks all read', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const notifId = '33333333-3333-4333-8333-333333333333';
    const row = {
      id: notifId,
      library_id: libraryId,
      branch_id: branchId,
      branch_name: 'Karol Bagh Central',
      title: 'Overdue Renewal',
      message: '2 accounts need follow-up',
      category: 'Finance',
      priority: 'URGENT',
      icon: '💰',
      action_link: '/admin/admin_finance/finance_payments',
      is_read: false,
      created_at: '2026-06-01T10:00:00.000Z',
      updated_at: '2026-06-01T10:00:00.000Z',
    };
    let txCount = 0;
    const manager = {
      query: async (sql: string) => {
        if (sql.includes('INSERT INTO public.admin_notifications')) return [row];
        if (sql.includes('SET is_read = true') && sql.includes('id = $2::uuid')) return [{ ...row, is_read: true }];
        if (sql.includes('SET is_read = true') && sql.includes('is_read = false')) return [{ id: notifId }];
        if (sql.includes('SET deleted_at = NOW()') && sql.includes('id = $2::uuid')) return [{ id: notifId }];
        if (sql.includes('SELECT id FROM public.branches')) return [{ id: branchId }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = {
      isInitialized: true,
      manager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => {
        txCount += 1;
        return cb(manager);
      },
    } as unknown as DataSource;
    const service = new AdminCommunicationNotificationCenterService(ds, new AdminCommunicationNotificationCenterRepository());

    const created = await service.createNotification(libraryId, {
      branchId,
      title: 'Overdue Renewal',
      message: '2 accounts need follow-up',
      category: 'Finance',
      priority: 'URGENT',
    });
    assert.equal(created.data.branchName, 'Karol Bagh Central');
    assert.equal(created.data.priority, 'URGENT');

    const marked = await service.markRead(libraryId, notifId, branchId);
    assert.equal(marked.data.isRead, true);
    assert.equal(marked.data.branchName, 'Karol Bagh Central');

    const allMarked = await service.markAllRead(libraryId, branchId);
    assert.equal(allMarked.data.updatedCount, 1);

    const dismissed = await service.dismissNotification(libraryId, notifId, branchId);
    assert.equal(dismissed.data.deleted, true);
    assert.equal(dismissed.data.id, notifId);
    assert.equal(txCount, 2);
  });
});
