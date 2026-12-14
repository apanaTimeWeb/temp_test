// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-security-deposits (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCESECURITYDEPOSITS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-tests/fixtures/admin-finance-security-deposits-8states.fixture.js';
import { createAdminFinanceSecurityDepositsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-tests/harness/admin-finance-security-deposits.harness.js';
import { mapAdminFinanceSecurityDepositsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits-rag.mapper.js';
import { AdminFinanceSecurityDepositsMapper } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-mappers/admin-finance-security-deposits.mapper.js';
import { AdminFinanceSecurityDepositsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits.repository.js';
import { AdminFinanceSecurityDepositsService } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-services/admin-finance-security-deposits.service.js';
import { AdminFinanceDepositsValidationException } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-exceptions/admin-finance-security-deposits.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminFinanceSecurityDeposits unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCESECURITYDEPOSITS_8_STATES).length, 8);
    assert.equal(ADMINFINANCESECURITYDEPOSITS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinanceSecurityDepositsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinanceSecurityDepositsListToRag(ADMINFINANCESECURITYDEPOSITS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-security-deposits');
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
    const repo = new AdminFinanceSecurityDepositsRepository(new AdminFinanceSecurityDepositsMapper());
    const service = new AdminFinanceSecurityDepositsService(mockDs, repo);

    await assert.rejects(() => service.listDeposits(undefined), AdminFinanceDepositsValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listDeposits(libraryId, undefined, 'HELD', 2, 10, 'A-12');
    assert.equal(res.meta?.total, 2);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });
});
