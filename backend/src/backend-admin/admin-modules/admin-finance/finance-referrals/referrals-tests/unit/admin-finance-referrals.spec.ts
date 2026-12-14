// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-referrals (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEREFERRALS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-tests/fixtures/admin-finance-referrals-8states.fixture.js';
import { createAdminFinanceReferralsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-tests/harness/admin-finance-referrals.harness.js';
import { mapAdminFinanceReferralsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-mappers/admin-finance-referrals-rag.mapper.js';
import { AdminFinanceReferralsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals.repository.js';
import { AdminFinanceReferralsService } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-services/admin-finance-referrals.service.js';
import { AdminFinanceReferralsValidationException } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-exceptions/admin-finance-referrals.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminFinanceReferrals unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEREFERRALS_8_STATES).length, 8);
    assert.equal(ADMINFINANCEREFERRALS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinanceReferralsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinanceReferralsListToRag(ADMINFINANCEREFERRALS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-referrals');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '2' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminFinanceReferralsRepository();
    const service = new AdminFinanceReferralsService(mockDs, repo);

    await assert.rejects(() => service.listReferrals(undefined), AdminFinanceReferralsValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listReferrals(libraryId, undefined, 2, 10);
    assert.equal(res.meta?.total, 2);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });
});
