// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-auto-suspend (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEAUTOSUSPEND_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-tests/fixtures/admin-finance-auto-suspend-8states.fixture.js';
import { createAdminFinanceAutoSuspendHarness } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-tests/harness/admin-finance-auto-suspend.harness.js';
import { mapAdminFinanceAutoSuspendListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-mappers/admin-finance-auto-suspend-rag.mapper.js';
import { AdminFinanceAutoSuspendRepository } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend.repository.js';
import { AdminFinanceAutoSuspendService } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-services/admin-finance-auto-suspend.service.js';
import { AdminFinanceAutoSuspendValidationException } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-exceptions/admin-finance-auto-suspend.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminFinanceAutoSuspend unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEAUTOSUSPEND_8_STATES).length, 8);
    assert.equal(ADMINFINANCEAUTOSUSPEND_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinanceAutoSuspendHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinanceAutoSuspendListToRag(ADMINFINANCEAUTOSUSPEND_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-auto-suspend');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminFinanceAutoSuspendRepository();
    const service = new AdminFinanceAutoSuspendService(mockDs, repo);

    await assert.rejects(() => service.listRules(undefined), AdminFinanceAutoSuspendValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listRules(libraryId, undefined, 2, 10);
    assert.equal(res.meta?.total, 1);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });
});
