// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-accounting-expenses (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource, EntityManager } from 'typeorm';

import {
  AdminAccountingExpensesConflictException,
  AdminAccountingExpensesValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-exceptions/admin-accounting-expenses.exceptions.js';
import { AdminAccountingExpensesRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses.repository.js';
import { AdminAccountingExpensesService } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses.service.js';
import { ADMINACCOUNTINGEXPENSES_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-tests/fixtures/admin-accounting-expenses-8states.fixture.js';
import { createAdminAccountingExpensesHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-tests/harness/admin-accounting-expenses.harness.js';
import { mapAdminAccountingExpensesListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses-rag.mapper.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const EXPENSE_ID = '33333333-3333-4333-8333-333333333333';

describe('AdminAccountingExpenses unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINACCOUNTINGEXPENSES_8_STATES).length, 8);
    assert.equal(ADMINACCOUNTINGEXPENSES_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminAccountingExpensesHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminAccountingExpensesListToRag(ADMINACCOUNTINGEXPENSES_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-accounting-expenses');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on invalid libraryId and returns pagination metadata and conflict guard on already approved expenses', async () => {
    const manager = {
      query: async (sql: string) => {
        if (sql.includes('COUNT(*)')) return [{ total: 25 }];
        return [
          {
            id: EXPENSE_ID,
            library_id: LIBRARY_ID,
            branch_id: BRANCH_ID,
            expense_date: '2026-12-13',
            category_id: null,
            category_name: 'Electricity',
            description: 'Monthly bill',
            amount_minor: '50000',
            currency: 'INR',
            paid_by: 'Admin',
            mode: 'UPI',
            vendor_name: null,
            voucher_no: 'EXP-10001',
            receipt_url: null,
            is_petty_cash_request: true,
            requested_by: 'Staff',
            status: 'APPROVED',
            rejection_reason: null,
            approved_by: 'Admin',
            approved_at: '2026-12-13T10:00:00.000Z',
            notes: null,
            created_at: '2026-12-13T09:00:00.000Z',
          },
        ];
      },
    } as unknown as EntityManager;

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminAccountingExpensesService(ds, new AdminAccountingExpensesRepository());

    await assert.rejects(
      () => service.listExpenses(undefined),
      (err: unknown) => err instanceof AdminAccountingExpensesValidationException,
    );

    const listed = await service.listExpenses(LIBRARY_ID, BRANCH_ID, { page: 2, limit: 10 });
    assert.equal(listed.meta?.total, 25);
    assert.equal(listed.meta?.totalPages, 3);
    assert.equal(listed.meta?.hasNextPage, true);
    assert.equal(listed.meta?.hasPrevPage, true);

    await assert.rejects(
      () => service.approveOrReject(LIBRARY_ID, EXPENSE_ID, { status: 'REJECTED' }, BRANCH_ID, LIBRARY_ID),
      (err: unknown) => err instanceof AdminAccountingExpensesConflictException,
    );
  });

});
