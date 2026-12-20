// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, live schema compatibility, tenant isolation, FOR UPDATE, audit/outbox, validation, and PG error mapping.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { HttpStatus } from '@nestjs/common';

import type { DataSource, EntityManager } from 'typeorm';

import {
  AdminAccountingExpensesActorRequiredException,
  AdminAccountingExpensesBranchNotFoundException,
  AdminAccountingExpensesCategoryNotFoundException,
  AdminAccountingExpensesConflictException,
  AdminAccountingExpensesInvalidDateRangeException,
  AdminAccountingExpensesNotFoundException,
  AdminAccountingExpensesTransactionFailedException,
  AdminAccountingExpensesValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-exceptions/admin-accounting-expenses.exceptions.js';
import { mapAdminAccountingExpensesListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses-rag.mapper.js';
import { AdminAccountingExpensesMapper } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses.mapper.js';
import { escapeLikePattern } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses-row.mapper.js';
import {
  AdminExpenseApprovalStatus,
  AdminExpensePaymentMode,
  type AdminAccountingExpensesExpenseEntity,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-expense.entity.js';
import { AdminAccountingExpensesRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses.repository.js';
import { AdminAccountingExpensesService } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses.service.js';
import { ADMINACCOUNTINGEXPENSES_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-tests/fixtures/admin-accounting-expenses-8states.fixture.js';
import { createAdminAccountingExpensesHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-tests/harness/admin-accounting-expenses.harness.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const EXPENSE_ID = '33333333-3333-4333-8333-333333333333';
const CATEGORY_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '99999999-9999-4999-8999-999999999999';

function makeExpenseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: EXPENSE_ID, library_id: LIBRARY_ID, branch_id: BRANCH_ID, branch_name: 'Main Campus',
    expense_date: '2026-12-13', category_id: null, category_name: 'Electricity',
    description: 'Transformer repair', amount_minor: '250000', currency: 'INR',
    paid_by: 'Admin', mode: 'UPI', vendor_name: null, voucher_no: 'EXP-20261213-ABCDEF',
    receipt_url: null, is_petty_cash_request: false, requested_by: null,
    status: 'PENDING_APPROVAL', rejection_reason: null, approved_by: null,
    approved_at: null, notes: null, created_at: '2026-12-13T10:00:00.000Z',
    ...overrides,
  };
}

describe('AdminAccountingExpenses unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINACCOUNTINGEXPENSES_8_STATES).length, 8);
    assert.equal(ADMINACCOUNTINGEXPENSES_8_STATES.empty.total, 0);
    const meta = createAdminAccountingExpensesHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII/secrets in RAG projection, maps entity via typed mapper, and escapes LIKE wildcards', () => {
    const rag = mapAdminAccountingExpensesListToRag([
      { id: EXPENSE_ID, voucherNo: 'EXP-1', email: 'a@b.com', pan: 'ABCDE1234F', bankAccountNumber: '999', accessToken: 'tok' },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-accounting-expenses');
    assert.equal(rag[0].title, 'EXP-1');
    for (const k of ['email', 'pan', 'bankAccountNumber', 'accessToken']) assert.equal(k in rag[0].metadata, false);
    assert.equal(escapeLikePattern('50%_off\\now'), '50\\%\\_off\\\\now');

    const mapped = AdminAccountingExpensesMapper.toDomain({
      id: EXPENSE_ID, libraryId: LIBRARY_ID, branchId: BRANCH_ID, expenseDate: '2026-12-13',
      categoryId: CATEGORY_ID, categoryName: 'Utilities', description: 'Bill', amountMinor: '500',
      currency: 'INR', paidBy: 'Admin', mode: AdminExpensePaymentMode.UPI, vendorName: null,
      voucherNo: 'EXP-1', receiptUrl: null, isPettyCashRequest: false, requestedBy: null,
      status: AdminExpenseApprovalStatus.APPROVED, rejectionReason: null, approvedBy: ACTOR_ID,
      approvedAt: new Date('2026-12-13T10:00:00.000Z'), notes: null, createdAt: new Date('2026-12-13T09:00:00.000Z'),
    } as AdminAccountingExpensesExpenseEntity);
    assert.equal(mapped.categoryId, CATEGORY_ID);
    assert.equal(mapped.approvedAt, '2026-12-13T10:00:00.000Z');
  });

  it('fails closed on invalid libraryId, inverted date range, invalid URL, and bad expenseDate', async () => {
    const service = new AdminAccountingExpensesService({ isInitialized: true, manager: {} } as unknown as DataSource, new AdminAccountingExpensesRepository());
    await assert.rejects(() => service.listExpenses(undefined), (e: unknown) => e instanceof AdminAccountingExpensesValidationException);
    await assert.rejects(() => service.listExpenses(LIBRARY_ID, undefined, { startDate: '2026-12-20', endDate: '2026-12-10' }), (e: unknown) => e instanceof AdminAccountingExpensesInvalidDateRangeException);
    await assert.rejects(
      () => service.createExpense(LIBRARY_ID, {
        branchId: BRANCH_ID, expenseDate: '13-12-2026', categoryName: 'Utilities', description: 'Bill',
        amountMinor: 1000, mode: 'UPI', receiptUrl: 'javascript:alert(1)',
      }, ACTOR_ID),
      (e: unknown) => {
        if (!(e instanceof AdminAccountingExpensesValidationException)) return false;
        const fields = (e.validationErrors ?? []).map((v) => v.field);
        return fields.includes('expenseDate') && fields.includes('receiptUrl');
      },
    );
  });

  it('enforces branch & category ownership without querying nonexistent is_active column', async () => {
    const queries: string[] = [];
    const manager = {
      query: async (sql: string) => {
        queries.push(sql);
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.admin_expense_categories')) return [];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminAccountingExpensesService({ isInitialized: true, manager } as unknown as DataSource, new AdminAccountingExpensesRepository());
    await assert.rejects(
      () => service.createExpense(LIBRARY_ID, {
        branchId: BRANCH_ID, categoryId: CATEGORY_ID, expenseDate: '2026-12-13', categoryName: 'Utilities',
        description: 'Bill', amountMinor: 5000, mode: 'UPI',
      }, ACTOR_ID),
      (e: unknown) => e instanceof AdminAccountingExpensesCategoryNotFoundException,
    );
    const catQuery = queries.find((q) => q.includes('FROM public.admin_expense_categories'));
    assert.ok(catQuery);
    assert.equal(catQuery.includes('is_active'), false);

    const noBranchManager = { query: async () => [] } as unknown as EntityManager;
    await assert.rejects(
      () => new AdminAccountingExpensesService({ isInitialized: true, manager: noBranchManager } as unknown as DataSource, new AdminAccountingExpensesRepository()).createExpense(LIBRARY_ID, {
        branchId: BRANCH_ID, expenseDate: '2026-12-13', categoryName: 'Utilities', description: 'Bill', amountMinor: 5000, mode: 'UPI',
      }, ACTOR_ID),
      (e: unknown) => e instanceof AdminAccountingExpensesBranchNotFoundException,
    );
  });

  it('creates expense with qualified RETURNING subquery, >200000 governance, BANK_TRANSFER normalization, audit & outbox', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_expenses')) return [makeExpenseRow({ mode: String(params[10]), status: String(params[16]) })];
        if (sql.includes('SELECT 1 FROM public.branches')) return [{ ok: 1 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
    const service = new AdminAccountingExpensesService(ds, new AdminAccountingExpensesRepository());

    const created = await service.createExpense(LIBRARY_ID, {
      branchId: BRANCH_ID, expenseDate: '2026-12-13', categoryName: 'Electricity',
      description: 'Transformer repair', amountMinor: 250000, mode: 'BANK_TRANSFER',
    }, ACTOR_ID, 'ADMIN');
    assert.equal(created.statusCode, HttpStatus.CREATED);
    assert.equal(created.data.mode, 'BANK');
    assert.equal(created.data.status, 'PENDING_APPROVAL');
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.admin_expenses'));
    assert.ok(ins);
    assert.match(ins.sql, /b\.library_id\s*=\s*public\.admin_expenses\.library_id/);
    assert.match(String(ins.params[12]), /^EXP-20261213-[0-9A-F]{6}$/);
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    assert.equal(calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'))?.params[2], 'ACCOUNTING.EXPENSE.CREATED');
  });

  it('lists with escaped LIKE & deterministic tie-breaker, requires trusted actorId on approval with FOR UPDATE, and soft-deletes with audit/outbox', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        if (sql.includes('FOR UPDATE OF e')) return [makeExpenseRow()];
        if (sql.includes('SET status = $3')) return [[makeExpenseRow({ status: 'REJECTED', approved_by: ACTOR_ID, rejection_reason: 'No bill' })], 1];
        if (sql.includes('SET deleted_at = CURRENT_TIMESTAMP')) return params[1] === EXPENSE_ID ? [[{ id: EXPENSE_ID }], 1] : [[], 0];
        return [makeExpenseRow()];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
    const service = new AdminAccountingExpensesService(ds, new AdminAccountingExpensesRepository());

    const listed = await service.listExpenses(LIBRARY_ID, BRANCH_ID, { categoryName: 'Electricity', search: '50%' });
    assert.equal(listed.meta?.total, 1);
    assert.ok(calls.some((c) => c.sql.includes("ESCAPE '\\'") && c.sql.includes('e.id DESC')));

    await assert.rejects(
      () => service.approveOrReject(LIBRARY_ID, EXPENSE_ID, { status: 'REJECTED', approvedBy: 'SPOOFED' }, BRANCH_ID, undefined),
      (e: unknown) => e instanceof AdminAccountingExpensesActorRequiredException,
    );

    const rejected = await service.approveOrReject(LIBRARY_ID, EXPENSE_ID, { status: 'REJECTED', approvedBy: 'SPOOFED', rejectionReason: 'No bill' }, BRANCH_ID, ACTOR_ID, 'ADMIN');
    assert.equal(rejected.data.approvedBy, ACTOR_ID);
    assert.ok(calls.some((c) => c.sql.includes('FOR UPDATE OF e')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params[2] === 'ACCOUNTING.EXPENSE.REJECTED'));

    const deleted = await service.deleteExpense(LIBRARY_ID, EXPENSE_ID, BRANCH_ID, ACTOR_ID, 'ADMIN');
    assert.equal(deleted.data.id, EXPENSE_ID);
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params[2] === 'ACCOUNTING.EXPENSE.DELETED'));
    await assert.rejects(() => service.deleteExpense(LIBRARY_ID, '55555555-5555-4555-8555-555555555555', BRANCH_ID, ACTOR_ID), (e: unknown) => e instanceof AdminAccountingExpensesNotFoundException);
  });

  it('rejects already-processed approval with 409 and maps PG errors safely without leaking SQL', async () => {
    const approvedMgr = { query: async () => [makeExpenseRow({ status: 'APPROVED' })] } as unknown as EntityManager;
    await assert.rejects(
      () => new AdminAccountingExpensesService({ isInitialized: true, manager: approvedMgr } as unknown as DataSource, new AdminAccountingExpensesRepository()).approveOrReject(LIBRARY_ID, EXPENSE_ID, { status: 'REJECTED' }, BRANCH_ID, ACTOR_ID),
      (e: unknown) => e instanceof AdminAccountingExpensesConflictException,
    );
    const dupMgr = { query: async () => { throw Object.assign(new Error('SQL_SECRET'), { code: '23505' }); } } as unknown as EntityManager;
    const rawMgr = { query: async () => { throw new Error('postgres://secret'); } } as unknown as EntityManager;
    await assert.rejects(() => new AdminAccountingExpensesService({ isInitialized: true, manager: dupMgr } as unknown as DataSource, new AdminAccountingExpensesRepository()).listCategories(LIBRARY_ID), (e: unknown) => e instanceof AdminAccountingExpensesConflictException);
    await assert.rejects(
      () => new AdminAccountingExpensesService({ isInitialized: true, manager: rawMgr } as unknown as DataSource, new AdminAccountingExpensesRepository()).listCategories(LIBRARY_ID),
      (e: unknown) => e instanceof AdminAccountingExpensesTransactionFailedException && !String(e.getResponse()).includes('secret'),
    );
  });
});
