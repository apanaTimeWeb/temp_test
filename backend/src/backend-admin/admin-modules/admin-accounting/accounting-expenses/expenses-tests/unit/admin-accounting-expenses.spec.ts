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
    assert.equal(rag[0].title, 'admin-accounting-expenses-0');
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

  it('enforces branch & active category ownership and returns persisted category color', async () => {
    const queries: string[] = [];
    const manager = {
      query: async (sql: string) => {
        queries.push(sql);
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('ORDER BY name ASC')) return [{ id: CATEGORY_ID, library_id: LIBRARY_ID, name: 'Water', color: '#06b6d4' }];
        if (sql.includes('FROM public.admin_expense_categories')) return [];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminAccountingExpensesService({ isInitialized: true, manager } as unknown as DataSource, new AdminAccountingExpensesRepository());
    const cats = await service.listCategories(LIBRARY_ID);
    assert.equal(cats.data[0]?.color, '#06b6d4');
    const listCatQuery = queries.find((q) => q.includes('ORDER BY name ASC'));
    assert.ok(listCatQuery && listCatQuery.includes('is_active') && !listCatQuery.includes("'#6366f1'::text AS color"));
    await assert.rejects(
      () => service.createExpense(LIBRARY_ID, {
        branchId: BRANCH_ID, categoryId: CATEGORY_ID, expenseDate: '2026-12-13', categoryName: 'Utilities',
        description: 'Bill', amountMinor: 5000, mode: 'UPI',
      }, ACTOR_ID),
      (e: unknown) => e instanceof AdminAccountingExpensesCategoryNotFoundException,
    );
    const catQuery = queries.find((q) => q.includes('FROM public.admin_expense_categories') && q.includes('LIMIT 1'));
    assert.ok(catQuery && catQuery.includes('is_active'));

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
    assert.equal(created.data.status, 'APPROVED');
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.admin_expenses'));
    assert.ok(ins);
    assert.match(ins.sql, /b\.library_id\s*=\s*public\.admin_expenses\.library_id/);
    assert.match(String(ins.params[12]), /^EXP-20261213-[0-9A-F]{6}$/);
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    assert.equal(calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'))?.params[2], 'ACCOUNTING.EXPENSE.CREATED');

    // Admin explicit petty-cash request stays PENDING_APPROVAL even when amount <= threshold
    const pettyCreated = await service.createExpense(LIBRARY_ID, {
      branchId: BRANCH_ID, expenseDate: '2026-12-13', categoryName: 'Stationery',
      description: 'Petty cash refill', amountMinor: 50000, mode: 'CASH', isPettyCashRequest: true,
    }, ACTOR_ID, 'ADMIN');
    assert.equal(pettyCreated.data.status, 'PENDING_APPROVAL');
    // Non-Admin (MANAGER) currency-aware threshold: $1,500 USD & unconfigured CHF fail closed to PENDING_APPROVAL
    const usdCreated = await service.createExpense(LIBRARY_ID, {
      branchId: BRANCH_ID, expenseDate: '2026-12-13', categoryName: 'Software',
      description: 'Cloud license', amountMinor: 150000, currency: 'USD', mode: 'CARD',
    }, ACTOR_ID, 'MANAGER');
    assert.equal(usdCreated.data.status, 'PENDING_APPROVAL');
    const xyzCreated = await service.createExpense(LIBRARY_ID, {
      branchId: BRANCH_ID, expenseDate: '2026-12-13', categoryName: 'Misc',
      description: 'Foreign receipt', amountMinor: 100, currency: 'CHF', mode: 'CASH',
    }, ACTOR_ID, 'MANAGER');
    assert.equal(xyzCreated.data.status, 'PENDING_APPROVAL');
  });

  it('lists with escaped LIKE & deterministic tie-breaker, requires trusted actorId on approval with FOR UPDATE, and soft-deletes with audit/outbox', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        if (sql.includes('FOR UPDATE OF e')) return params[1] === EXPENSE_ID ? [makeExpenseRow()] : [];
        if (sql.includes('SET status = $3')) return [[makeExpenseRow({ status: 'REJECTED', approved_by: ACTOR_ID, rejection_reason: 'No bill' })], 1];
        if (sql.includes('SET deleted_at = CURRENT_TIMESTAMP')) {
          return params[1] === EXPENSE_ID
            ? [[{ id: EXPENSE_ID, branch_id: BRANCH_ID, status: 'PENDING_APPROVAL', amount_minor: '250000', currency: 'INR', voucher_no: 'EXP-20261213-ABCDEF' }], 1]
            : [[], 0];
        }
        if (sql.includes('FROM public.users') && !sql.includes('FROM public.admin_expenses')) return [];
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

    const deleted = await service.deleteExpense(LIBRARY_ID, EXPENSE_ID, undefined, ACTOR_ID, 'ADMIN');
    assert.equal(deleted.data.id, EXPENSE_ID);
    const delOutbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params[2] === 'ACCOUNTING.EXPENSE.DELETED');
    assert.ok(delOutbox);
    const delPayload = JSON.parse(String(delOutbox.params[4])) as Record<string, unknown>;
    assert.equal(delPayload.branchId, BRANCH_ID);
    assert.deepEqual(delPayload.tenantScope, { libraryId: LIBRARY_ID, branchId: BRANCH_ID });
    assert.equal(delPayload.eventName, 'ACCOUNTING.EXPENSE.DELETED');
    const delAudit = calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params[3] === 'EXPENSE_DELETED');
    const delOld = JSON.parse(String(delAudit?.params[7])) as Record<string, unknown>;
    assert.equal(delOld.amountMinor, '250000');
    assert.equal(delOld.branchId, BRANCH_ID);
    assert.equal(delOld.voucherNo, 'EXP-20261213-ABCDEF');
    await assert.rejects(() => service.deleteExpense(LIBRARY_ID, '55555555-5555-4555-8555-555555555555', BRANCH_ID, ACTOR_ID), (e: unknown) => e instanceof AdminAccountingExpensesNotFoundException);

    const ledgerCalls: Array<{ sql: string; params: unknown[] }> = [];
    const approveMgr = {
      query: async (sql: string, params: unknown[]) => {
        if (sql.includes('INSERT INTO public.ledger_entries')) { ledgerCalls.push({ sql, params }); return []; }
        if (sql.includes('FOR UPDATE OF e')) return [makeExpenseRow({ requested_by: 'other-user-id' })];
        if (sql.includes('FROM public.users') && !sql.includes('FROM public.admin_expenses')) return [{ display_name: 'Priya Admin' }];
        if (sql.includes('SET status = $3')) return [[makeExpenseRow({ status: 'APPROVED', mode: 'UPI', approved_by: 'Priya Admin' })], 1];
        return [];
      },
    } as unknown as EntityManager;
    const approveDs = { isInitialized: true, manager: approveMgr, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(approveMgr) } as unknown as DataSource;
    const approved = await new AdminAccountingExpensesService(approveDs, new AdminAccountingExpensesRepository()).approveOrReject(LIBRARY_ID, EXPENSE_ID, { status: 'APPROVED' }, BRANCH_ID, ACTOR_ID, 'ADMIN');
    assert.equal(approved.data.approvedBy, 'Priya Admin');
    assert.equal(ledgerCalls.length, 1);
    assert.equal(ledgerCalls[0]?.params[6], 'UPI_CLEARING');
  });

  it('requires rejectionReason (min 5 chars) when status is REJECTED, rejects already-processed approval with 409, and maps PG errors safely without leaking SQL', async () => {
    const approvedMgr = { query: async () => [makeExpenseRow({ status: 'APPROVED' })] } as unknown as EntityManager;
    const svc = new AdminAccountingExpensesService({ isInitialized: true, manager: approvedMgr } as unknown as DataSource, new AdminAccountingExpensesRepository());
    await assert.rejects(() => svc.approveOrReject(LIBRARY_ID, EXPENSE_ID, { status: 'REJECTED' }, BRANCH_ID, ACTOR_ID), (e: unknown) => e instanceof AdminAccountingExpensesValidationException);
    await assert.rejects(() => svc.approveOrReject(LIBRARY_ID, EXPENSE_ID, { status: 'REJECTED', rejectionReason: '   ' }, BRANCH_ID, ACTOR_ID), (e: unknown) => e instanceof AdminAccountingExpensesValidationException);
    await assert.rejects(() => svc.approveOrReject(LIBRARY_ID, EXPENSE_ID, { status: 'REJECTED', rejectionReason: 'no' }, BRANCH_ID, ACTOR_ID), (e: unknown) => e instanceof AdminAccountingExpensesValidationException);
    await assert.rejects(
      () => svc.approveOrReject(LIBRARY_ID, EXPENSE_ID, { status: 'REJECTED', rejectionReason: 'Duplicate receipt' }, BRANCH_ID, ACTOR_ID),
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

  it('aggregates currency-grouped BigInt expense KPIs in tenant_tz without collapsing status counts', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('GROUP BY currency_ref.currency')) {
          return [{
            total_count: 5, pending_count: 2, approved_count: 2, rejected_count: 1, category_count: 3,
            approved_total_minor: '500000', pending_total_minor: '300000', rejected_total_minor: '100000',
            active_total_minor: '800000', currency: 'INR', business_date: '2026-12-25', timezone: 'Asia/Kolkata',
          }];
        }
        return [
          {
            currency: 'INR', total_count: 4, pending_count: 1, approved_count: 2, rejected_count: 1, category_count: 2,
            approved_total_minor: '500000', pending_total_minor: '200000', rejected_total_minor: '100000', active_total_minor: '700000',
          },
          {
            currency: 'USD', total_count: 1, pending_count: 1, approved_count: 0, rejected_count: 0, category_count: 1,
            approved_total_minor: '0', pending_total_minor: '10000', rejected_total_minor: '0', active_total_minor: '10000',
          },
        ];
      },
    } as unknown as EntityManager;
    const svc = new AdminAccountingExpensesService({ isInitialized: true, manager } as unknown as DataSource, new AdminAccountingExpensesRepository());

    await assert.rejects(() => svc.getExpenseKpis(undefined), (e: unknown) => e instanceof AdminAccountingExpensesValidationException);
    await assert.rejects(
      () => svc.getExpenseKpis(LIBRARY_ID, BRANCH_ID, { startDate: '2026-12-25', endDate: '2026-12-01' }),
      (e: unknown) => e instanceof AdminAccountingExpensesInvalidDateRangeException,
    );

    const kpis = await svc.getExpenseKpis(LIBRARY_ID, BRANCH_ID, { startDate: '2026-12-01', endDate: '2026-12-25' });
    assert.equal(kpis.statusCode, HttpStatus.OK);
    assert.equal(kpis.data.totalCount, 5);
    assert.equal(kpis.data.pendingCount, 2);
    assert.equal(kpis.data.approvedCount, 2);
    assert.equal(kpis.data.rejectedCount, 1);
    assert.equal(kpis.data.activeTotalMinor, '800000');
    assert.equal(kpis.data.byCurrency.length, 2);
    assert.equal(kpis.data.byCurrency[1]?.currency, 'USD');
    assert.equal(kpis.data.timezone, 'Asia/Kolkata');
    assert.deepEqual(kpis.data.dateScope, { mode: 'range', startDate: '2026-12-01', endDate: '2026-12-25' });
    assert.ok(calls.every((c) => c.sql.includes('tenant_tz') && c.sql.includes('e.library_id = $1::uuid') && c.sql.includes('e.deleted_at IS NULL')));
    assert.ok(calls.every((c) => c.sql.includes('filtered_e') && c.sql.includes('st.master_user_id::text')));
    assert.ok(calls.some((c) => c.sql.includes('LEFT JOIN filtered_e e ON TRUE') && c.sql.includes('COUNT(e.id)::int')));
    assert.ok(calls.every((c) => !c.sql.includes('e.status::text = $3')));

    // Regression: 0 matching rows still preserves real tenant timezone, businessDate, and currency.
    const emptyMgr = {
      query: async (sql: string) =>
        sql.includes('GROUP BY currency_ref.currency')
          ? [{ total_count: 0, pending_count: 0, approved_count: 0, rejected_count: 0, category_count: 0, approved_total_minor: '0', pending_total_minor: '0', rejected_total_minor: '0', active_total_minor: '0', currency: 'USD', business_date: '2026-12-26', timezone: 'America/New_York' }]
          : [],
    } as unknown as EntityManager;
    const emptyKpis = await new AdminAccountingExpensesService({ isInitialized: true, manager: emptyMgr } as unknown as DataSource, new AdminAccountingExpensesRepository()).getExpenseKpis(LIBRARY_ID);
    assert.equal(emptyKpis.data.totalCount, 0);
    assert.equal(emptyKpis.data.currency, 'USD');
    assert.equal(emptyKpis.data.timezone, 'America/New_York');
    assert.equal(emptyKpis.data.businessDate, '2026-12-26');
    assert.deepEqual(emptyKpis.data.byCurrency, []);
    assert.deepEqual(emptyKpis.data.dateScope, { mode: 'all', startDate: null, endDate: null });
  });
});
