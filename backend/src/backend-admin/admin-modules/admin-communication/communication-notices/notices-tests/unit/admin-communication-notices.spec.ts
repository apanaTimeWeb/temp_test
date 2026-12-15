// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-communication-notices (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource, EntityManager } from 'typeorm';

import { AdminCommunicationNoticesValidationException } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-exceptions/admin-communication-notices.exceptions.js';
import { AdminCommunicationNoticesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices.repository.js';
import { AdminCommunicationNoticesService } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-services/admin-communication-notices.service.js';
import { ADMINCOMMUNICATIONNOTICES_8_STATES } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-tests/fixtures/admin-communication-notices-8states.fixture.js';
import { createAdminCommunicationNoticesHarness } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-tests/harness/admin-communication-notices.harness.js';
import { mapAdminCommunicationNoticesListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-mappers/admin-communication-notices-rag.mapper.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminCommunicationNotices unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINCOMMUNICATIONNOTICES_8_STATES).length, 8);
    assert.equal(ADMINCOMMUNICATIONNOTICES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminCommunicationNoticesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminCommunicationNoticesListToRag(ADMINCOMMUNICATIONNOTICES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-communication-notices');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on invalid libraryId and returns paginated notices with tenant predicates', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 15 }];
        return [];
      },
    } as unknown as EntityManager;

    const ds = {
      isInitialized: true,
      manager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager),
    } as unknown as DataSource;
    const service = new AdminCommunicationNoticesService(ds, new AdminCommunicationNoticesRepository());

    await assert.rejects(
      () => service.listNotices(undefined),
      (err: unknown) => err instanceof AdminCommunicationNoticesValidationException,
    );

    const res = await service.listNotices(LIBRARY_ID, BRANCH_ID, 'URGENT', 'true', 2, 10, 'holiday');
    assert.equal(res.meta?.total, 15);
    assert.equal(res.meta?.totalPages, 2);
    assert.equal(res.meta?.hasNextPage, false);
    assert.equal(res.meta?.hasPrevPage, true);
    assert.equal(calls[0]?.params?.[0], LIBRARY_ID);
    assert.equal(calls[0]?.params?.[1], BRANCH_ID);
    assert.equal(calls[0]?.params?.[2], 'URGENT');
    assert.equal(calls[0]?.params?.[3], '%holiday%');
  });

  it('creates, updates, broadcasts, and soft-deletes notices inside transactions with branchName', async () => {
    const noticeId = '33333333-3333-4333-8333-333333333333';
    const baseRow = {
      id: noticeId,
      library_id: LIBRARY_ID,
      branch_id: BRANCH_ID,
      branch_name: 'Karol Bagh Central',
      superadmin_notice_id: null,
      title: 'Emergency Closure',
      message: 'Closed today due to maintenance',
      valid_till: '2026-12-31',
      priority: 'EMERGENCY',
      channels: ['WHATSAPP', 'SMS'],
      created_at: '2026-06-01T10:00:00.000Z',
      updated_at: '2026-06-01T10:00:00.000Z',
    };
    const queries: string[] = [];
    let txCount = 0;
    const manager = {
      query: async (sql: string) => {
        queries.push(sql);
        if (sql.includes('INSERT INTO public.admin_notices')) return [baseRow];
        if (sql.includes('SET branch_id = COALESCE')) return [{ ...baseRow, title: 'Updated Closure' }];
        if (sql.includes('SET revision = revision + 1')) {
          return [{ id: noticeId, branch_id: BRANCH_ID, title: 'Updated Closure', channels: ['WHATSAPP'], updated_at: '2026-06-01T11:00:00.000Z' }];
        }
        if (sql.includes('SELECT id FROM public.branches')) return [{ id: BRANCH_ID }];
        if (sql.includes('FROM public.admin_members')) return [{ total: 42 }];
        if (sql.includes('SET deleted_at = NOW()')) return [{ id: noticeId }];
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
    const service = new AdminCommunicationNoticesService(ds, new AdminCommunicationNoticesRepository());

    const created = await service.createNotice(LIBRARY_ID, {
      branchId: BRANCH_ID,
      title: 'Emergency Closure',
      message: 'Closed today due to maintenance',
      validTill: '2026-12-31',
      priority: 'EMERGENCY',
      channels: ['whatsapp', 'sms'],
    });
    assert.equal(created.data.priority, 'EMERGENCY');
    assert.equal(created.data.branchName, 'Karol Bagh Central');
    assert.deepEqual(created.data.channels, ['WHATSAPP', 'SMS']);

    const updated = await service.updateNotice(LIBRARY_ID, noticeId, { branchId: BRANCH_ID, title: 'Updated Closure', priority: 'URGENT' });
    assert.equal(updated.data.title, 'Updated Closure');
    assert.equal(updated.data.branchName, 'Karol Bagh Central');

    const broadcasted = await service.broadcastNotice(LIBRARY_ID, noticeId);
    assert.equal(broadcasted.data.recipientCount, 42);

    const deleted = await service.deleteNotice(LIBRARY_ID, noticeId);
    assert.equal(deleted.data.id, noticeId);
    assert.equal(txCount, 3);
    assert.equal(queries.length, 7);
  });

});
