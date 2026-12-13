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

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminCommunicationNoticesService(ds, new AdminCommunicationNoticesRepository());

    await assert.rejects(
      () => service.listNotices(undefined),
      (err: unknown) => err instanceof AdminCommunicationNoticesValidationException,
    );

    const res = await service.listNotices(LIBRARY_ID, BRANCH_ID, 'URGENT', 'true', 2, 10);
    assert.equal(res.meta?.total, 15);
    assert.equal(res.meta?.totalPages, 2);
    assert.equal(res.meta?.hasNextPage, false);
    assert.equal(res.meta?.hasPrevPage, true);
    assert.equal(calls[0]?.params?.[0], LIBRARY_ID);
    assert.equal(calls[0]?.params?.[1], BRANCH_ID);
  });

});
