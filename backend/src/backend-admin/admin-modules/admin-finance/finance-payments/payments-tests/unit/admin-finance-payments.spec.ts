// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-payments (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEPAYMENTS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/fixtures/admin-finance-payments-8states.fixture.js';
import { createAdminFinancePaymentsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-tests/harness/admin-finance-payments.harness.js';
import { mapAdminFinancePaymentsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments-rag.mapper.js';
import { AdminFinancePaymentsMapper } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments.mapper.js';
import { AdminFinancePaymentsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments.repository.js';
import { AdminFinancePaymentsService } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-services/admin-finance-payments.service.js';
import { AdminFinancePaymentsValidationException } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminFinancePayments unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEPAYMENTS_8_STATES).length, 8);
    assert.equal(ADMINFINANCEPAYMENTS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinancePaymentsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinancePaymentsListToRag(ADMINFINANCEPAYMENTS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-payments');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '4' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminFinancePaymentsRepository(new AdminFinancePaymentsMapper());
    const service = new AdminFinancePaymentsService(mockDs, repo);

    await assert.rejects(() => service.listPayments(undefined), AdminFinancePaymentsValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listPayments(libraryId, undefined, 'PAID', 'UPI', 2, 10, 'REC-');
    assert.equal(res.meta?.total, 4);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });
});
