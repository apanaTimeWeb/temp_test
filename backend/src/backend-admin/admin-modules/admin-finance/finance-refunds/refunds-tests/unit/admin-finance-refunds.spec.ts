// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-refunds (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEREFUNDS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-tests/fixtures/admin-finance-refunds-8states.fixture.js';
import { createAdminFinanceRefundsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-tests/harness/admin-finance-refunds.harness.js';
import { mapAdminFinanceRefundsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds-rag.mapper.js';
import { AdminFinanceRefundsMapper } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds.mapper.js';
import { AdminFinanceRefundsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-repositories/admin-finance-refunds.repository.js';
import { AdminFinanceRefundsService } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-services/admin-finance-refunds.service.js';
import {
  AdminFinanceRefundsConflictException,
  AdminFinanceRefundsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-exceptions/admin-finance-refunds.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminFinanceRefunds unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEREFUNDS_8_STATES).length, 8);
    assert.equal(ADMINFINANCEREFUNDS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinanceRefundsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinanceRefundsListToRag(ADMINFINANCEREFUNDS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-refunds');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId, returns paginated meta, and rejects duplicate disbursement', async () => {
    const mockManager = {
      query: async (sql: string) => {
        if (sql.includes('COUNT(*)')) return [{ total: '3' }];
        if (sql.includes('UPDATE public.admin_refunds')) return [];
        if (sql.includes('SELECT status FROM public.admin_refunds')) return [{ status: 'DISBURSED' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = {
      isInitialized: true,
      manager: mockManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(mockManager),
    } as unknown as DataSource;
    const repo = new AdminFinanceRefundsRepository(new AdminFinanceRefundsMapper());
    const service = new AdminFinanceRefundsService(mockDs, repo);

    await assert.rejects(() => service.listRefunds(undefined), AdminFinanceRefundsValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const refundId = '22222222-2222-4222-8222-222222222222';
    const res = await service.listRefunds(libraryId, undefined, 'PENDING', 2, 10, 'exit');
    assert.equal(res.meta?.total, 3);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);

    await assert.rejects(
      () => service.updateStatus(libraryId, refundId, { status: 'DISBURSED' }),
      AdminFinanceRefundsConflictException,
    );
  });
});
