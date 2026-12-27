// RESPONSIBILITY: Behavioral unit tests covering validation, PG enum/width alignment, tenant/branch/category guards, BigInt math, voucher collision safety, audit/outbox, CSV safety, and RAG projection (Rules 11, 101).

import 'reflect-metadata';

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_EXPENSES_EVENTS, ManagerExpensePaymentMode } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';
import { ManagerAccountingExpensesCommandController } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-controllers/manager-accounting-expenses-command.controller.js';
import {
  CreateManagerExpenseDto,
  ManagerExpensesQueryDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-dto/manager-accounting-expenses.dto.js';
import {
  ManagerAccountingExpensesConflictException,
  ManagerAccountingExpensesDatabaseUnavailableException,
  ManagerAccountingExpensesForbiddenException,
  ManagerAccountingExpensesNotFoundException,
  ManagerAccountingExpensesTransactionFailedException,
  ManagerAccountingExpensesValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-exceptions/manager-accounting-expenses.exceptions.js';
import {
  escapeCsvCell,
  parseSafeMinorInt,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-mappers/manager-accounting-expenses.mapper.js';
import { mapManagerAccountingExpensesListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-mappers/manager-accounting-expenses-rag.mapper.js';
import { ManagerAccountingExpensesReadRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-repositories/manager-accounting-expenses-read.repository.js';
import { ManagerAccountingExpensesRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-repositories/manager-accounting-expenses.repository.js';
import { ManagerAccountingExpensesService } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-services/manager-accounting-expenses.service.js';
import { MANAGERACCOUNTINGEXPENSES_8_STATES } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-tests/fixtures/manager-accounting-expenses-8states.fixture.js';
import { createManagerAccountingExpensesHarness } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-tests/harness/manager-accounting-expenses.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const CATEGORY_ID = '55555555-5555-4555-8555-555555555555';
const EXPENSE_ID = '66666666-6666-4666-8666-666666666666';

function mockExpenseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: EXPENSE_ID,
    branchId: BRANCH_ID,
    expenseDate: '2026-12-21',
    categoryId: CATEGORY_ID,
    categoryName: 'Electricity',
    description: 'Monthly electricity bill',
    amountMinor: '250000',
    currency: 'INR',
    paidBy: 'Ravi',
    mode: 'CASH',
    vendorName: 'BSES',
    voucherNo: 'EXP-20261221-ABCDEF',
    receiptUrl: null,
    isPettyCashRequest: true,
    requestedBy: ACTOR_ID,
    status: 'PENDING_APPROVAL',
    notes: null,
    ...overrides,
  };
}

function makeService(em: EntityManager, isInitialized = true) {
  const ds = {
    isInitialized,
    manager: em,
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(em),
  } as unknown as DataSource;
  return new ManagerAccountingExpensesService(
    ds,
    new ManagerAccountingExpensesReadRepository(),
    new ManagerAccountingExpensesRepository(),
  );
}

describe('ManagerAccountingExpenses behavioral unit suite', () => {
  it('provides 8 canonical states, harness pagination, and PII-stripped RAG projection', () => {
    assert.equal(Object.keys(MANAGERACCOUNTINGEXPENSES_8_STATES).length, 8);
    const meta = createManagerAccountingExpensesHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);

    const rag = mapManagerAccountingExpensesListToRag([
      { id: EXPENSE_ID, categoryName: 'Rent', email: 'x@y.com', libraryId: LIB_ID },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-accounting-expenses');
    assert.equal(rag[0].title, 'Rent');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('libraryId' in rag[0].metadata, false);
  });

  it('sanitizes CSV formula injection and parses BigInt minor units without float truncation', () => {
    assert.equal(escapeCsvCell('=SUM(A1)'), `"'=SUM(A1)"`);
    assert.equal(escapeCsvCell('@evil'), `"'@evil"`);
    assert.equal(parseSafeMinorInt('3000000000', 'amountMinor'), 3000000000);
    assert.throws(() => parseSafeMinorInt('9999999999999999999', 'amountMinor'), ManagerAccountingExpensesValidationException);
  });

  it('validates DTOs against live PG widths, mode enum normalization, legacy status aliases, and XSS receiptUrl', async () => {
    const okDto = plainToInstance(CreateManagerExpenseDto, {
      categoryName: '<b>Electricity</b>',
      description: 'Power bill',
      amountMinor: 5000,
      mode: 'cash',
      receiptUrl: 'https://example.com/slip.png',
    });
    assert.equal((await validate(okDto)).length, 0);
    assert.equal(okDto.mode, ManagerExpensePaymentMode.CASH);
    assert.equal(okDto.categoryName, 'Electricity');

    const badDto = plainToInstance(CreateManagerExpenseDto, {
      categoryName: 'A'.repeat(81),
      description: 'B'.repeat(256),
      amountMinor: 5000,
      mode: 'cheque',
      receiptUrl: 'javascript:alert(1)',
    });
    const errs = (await validate(badDto)).map((e) => e.property);
    assert.ok(errs.includes('categoryName'));
    assert.ok(errs.includes('description'));
    assert.ok(errs.includes('mode'));
    assert.ok(errs.includes('receiptUrl'));

    const q = plainToInstance(ManagerExpensesQueryDto, { status: 'settled' });
    assert.equal((await validate(q)).length, 0);
    assert.equal(q.status, 'SETTLED');
  });

  it('maps legacy status alias PAID -> APPROVED, returns PaginationMeta with totalPages=0 when empty, and forbids branch spoofing', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);

    const res = await svc.listExpenses(LIB_ID, { status: 'PAID', page: 1, limit: 10 }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(res.meta?.totalPages, 0);
    assert.deepEqual(calls[0].params[2], ['APPROVED']);
    assert.match(calls[1].sql, /amount_minor::text/);
    assert.match(calls[1].sql, /ORDER BY expense_date DESC, created_at DESC, id DESC/);

    await assert.rejects(
      () => svc.listExpenses(LIB_ID, { branchId: OTHER_BRANCH_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAccountingExpensesForbiddenException,
    );
  });

  it('prioritizes JWT branchId in getBranchContext and fails closed on DB outage/error', async () => {
    const svcOff = makeService({} as EntityManager, false);
    await assert.rejects(() => svcOff.listExpenses(LIB_ID, {}), ManagerAccountingExpensesDatabaseUnavailableException);

    const emBoom = { query: async () => { throw new Error('db down'); } } as unknown as EntityManager;
    const svcBoom = makeService(emBoom);
    await assert.rejects(() => svcBoom.listExpenses(LIB_ID, {}), ManagerAccountingExpensesTransactionFailedException);

    const ctx = await svcBoom.getBranchContext(LIB_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(ctx.data.branchId, BRANCH_ID);
  });

  it('rejects cross-tenant categoryId, invalid calendar date, and missing branch on createExpense', async () => {
    const em = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.admin_expense_categories')) return [];
        return [];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);

    await assert.rejects(
      () => svc.createExpense(LIB_ID, { categoryName: 'Tea', description: 'Tea', amountMinor: 100, mode: ManagerExpensePaymentMode.CASH, expenseDate: '2026-02-31' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAccountingExpensesValidationException,
    );
    await assert.rejects(
      () => svc.createExpense(LIB_ID, { categoryName: 'Tea', description: 'Tea', amountMinor: 100, mode: ManagerExpensePaymentMode.CASH, categoryId: CATEGORY_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAccountingExpensesValidationException,
    );
    await assert.rejects(
      () => svc.createExpense(LIB_ID, { categoryName: 'UnknownOrInactive', description: 'Tea', amountMinor: 100, mode: ManagerExpensePaymentMode.CASH }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAccountingExpensesValidationException,
    );

    const emNoBr = { query: async () => [] } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emNoBr).createExpense(LIB_ID, { categoryName: 'Tea', description: 'Tea', amountMinor: 100, mode: ManagerExpensePaymentMode.CASH }, { actorId: ACTOR_ID }),
      ManagerAccountingExpensesNotFoundException,
    );
  });

  it('creates expense with collision-resistant voucher, verified requested_by, enum casts, audit_logs, and outbox_events', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.admin_expense_categories')) return [{ id: CATEGORY_ID, name: 'Electricity' }];
        if (sql.includes('INSERT INTO public.admin_expenses')) return [mockExpenseRow()];
        return [];
      },
    } as unknown as EntityManager;
    const controller = new ManagerAccountingExpensesCommandController(makeService(em));

    const res = await controller.createExpense(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { categoryId: CATEGORY_ID, categoryName: 'Client Override', description: 'Bill', amountMinor: 250000, mode: ManagerExpensePaymentMode.CASH, expenseDate: '2026-12-21' },
    );

    assert.equal(res.data.amountMinor, 250000);
    const catSql = calls.find((c) => c.sql.includes('FROM public.admin_expense_categories'));
    assert.ok(catSql);
    assert.match(catSql.sql, /COALESCE\(is_active, true\) = true/);
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.admin_expenses'));
    assert.ok(ins);
    assert.equal(ins.params[5], 'Electricity');
    assert.match(ins.sql, /::public\.admin_expenses_mode_enum/);
    assert.match(ins.sql, /::public\.admin_expenses_status_enum/);
    assert.match(String(ins.params[12]), /^EXP-20261221-[0-9A-F]{6}$/);
    assert.equal(ins.params[15], ACTOR_ID);

    assert.ok(calls.find((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outbox?.params[2], MANAGER_EXPENSES_EVENTS.CREATED);
  });

  it('soft-deletes PENDING_APPROVAL under FOR UPDATE, blocks APPROVED delete with 409, and exports major-unit filtered CSV', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('FOR UPDATE')) {
          return [{ id: EXPENSE_ID, branchId: BRANCH_ID, status: 'PENDING_APPROVAL', amountMinor: '250000', requestedBy: ACTOR_ID }];
        }
        if (sql.includes('UPDATE public.admin_expenses')) {
          return [[{ id: EXPENSE_ID, branchId: BRANCH_ID, status: 'PENDING_APPROVAL', amountMinor: '250000' }]];
        }
        if (sql.includes('COUNT(*)')) return [{ total: 101 }];
        const offset = Number(params[params.length - 1] ?? 0);
        if (offset === 0) return Array.from({ length: 100 }, (_, i) => mockExpenseRow({ id: `e-${i}`, description: i === 0 ? '=CMD()' : `Desc ${i}` }));
        return [mockExpenseRow({ id: 'e-100', description: 'Last' })];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);

    const del = await svc.deleteExpense(LIB_ID, EXPENSE_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.deepEqual(del.data, { id: EXPENSE_ID, deleted: true });
    assert.match(calls[0].sql, /FOR UPDATE/);
    assert.match(calls[1].sql, /status::text = 'PENDING_APPROVAL'/);
    assert.equal(calls[1].params[2], BRANCH_ID);
    const outbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outbox?.params[2], MANAGER_EXPENSES_EVENTS.DELETED);

    // U31-B01: APPROVED expense MUST be rejected with 409 Conflict
    const approvedEm = {
      query: async (sql: string) => {
        if (sql.includes('FOR UPDATE')) {
          return [{ id: EXPENSE_ID, branchId: BRANCH_ID, status: 'APPROVED', amountMinor: '250000' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(approvedEm).deleteExpense(LIB_ID, EXPENSE_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAccountingExpensesConflictException,
    );

    // MGR-26.3: Admin-owned PENDING_APPROVAL (requestedBy=null) blocked for Manager with 403 Forbidden
    const adminOwnedEm = {
      query: async (sql: string) => {
        if (sql.includes('FOR UPDATE')) {
          return [{ id: EXPENSE_ID, branchId: BRANCH_ID, status: 'PENDING_APPROVAL', amountMinor: '520000', requestedBy: null }];
        }
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(adminOwnedEm).deleteExpense(LIB_ID, EXPENSE_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID, roles: ['MANAGER'] }),
      ManagerAccountingExpensesForbiddenException,
    );

    // Admin role IS permitted to delete Admin-owned PENDING_APPROVAL
    const adminDelEm = {
      query: async (sql: string) => {
        if (sql.includes('FOR UPDATE')) {
          return [{ id: EXPENSE_ID, branchId: BRANCH_ID, status: 'PENDING_APPROVAL', amountMinor: '520000', requestedBy: null }];
        }
        if (sql.includes('UPDATE public.admin_expenses')) {
          return [[{ id: EXPENSE_ID, branchId: BRANCH_ID, status: 'PENDING_APPROVAL', amountMinor: '520000' }]];
        }
        return [];
      },
    } as unknown as EntityManager;
    const adminDel = await makeService(adminDelEm).deleteExpense(LIB_ID, EXPENSE_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID, roles: ['ADMIN'] });
    assert.equal(adminDel.data.deleted, true);

    const csv = await svc.exportCsv(LIB_ID, { category: 'Electricity', search: 'bill' }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(csv.data.count, 101);
    assert.equal(csv.data.truncated, false);
    assert.equal(csv.data.csv.startsWith('\uFEFF'), true);
    assert.equal(csv.data.csv.includes('\r\n'), true);
    assert.equal(csv.data.csv.includes('Currency,Amount,Mode'), true);
    assert.equal(csv.data.csv.includes('"2500.00"'), true);
    assert.equal(csv.data.csv.includes(`"'=CMD()"`), true);

    // U31-B08: org ADMIN explicit query branchId honored
    const ctxEm = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        return [];
      },
    } as unknown as EntityManager;
    const ctx = await makeService(ctxEm).getBranchContext(LIB_ID, { actorId: ACTOR_ID }, OTHER_BRANCH_ID);
    assert.equal(ctx.data.branchId, OTHER_BRANCH_ID);

    const svcDup = makeService({ query: async () => { throw { code: '23505' }; } } as unknown as EntityManager);
    await assert.rejects(() => svcDup.listExpenses(LIB_ID, {}), ManagerAccountingExpensesConflictException);

    const dupVoucherEm = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('LOWER(BTRIM(voucher_no))')) return [{ ok: 1 }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(dupVoucherEm).createExpense(LIB_ID, { categoryName: 'Tea', description: 'Tea', amountMinor: 100, mode: ManagerExpensePaymentMode.CASH, voucherNo: 'EXP-DUP-001' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAccountingExpensesConflictException,
    );

    const blankVoucherCalls: Array<{ sql: string; params: unknown[] }> = [];
    const blankEm = {
      query: async (sql: string, params: unknown[] = []) => {
        blankVoucherCalls.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.admin_expense_categories')) return [{ id: CATEGORY_ID, name: 'Tea' }];
        if (sql.includes('INSERT INTO public.admin_expenses')) return [mockExpenseRow()];
        return [];
      },
    } as unknown as EntityManager;
    await makeService(blankEm).createExpense(LIB_ID, { categoryName: 'Tea', description: 'Tea', amountMinor: 100, mode: ManagerExpensePaymentMode.CASH, voucherNo: '   ', expenseDate: '2026-12-21' }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    const blankIns = blankVoucherCalls.find((c) => c.sql.includes('INSERT INTO public.admin_expenses'));
    assert.match(String(blankIns?.params[12]), /^EXP-20261221-[0-9A-F]{6}$/);
  });

  it('returns budgetMinor and currency from listActiveCategories', async () => {
    const readRepo = new ManagerAccountingExpensesReadRepository();
    const em = {
      query: async () => [{ id: CATEGORY_ID, name: 'Electricity', budgetMinor: '500000', currency: 'INR' }],
    } as unknown as EntityManager;
    const cats = await readRepo.listActiveCategories(em, LIB_ID);
    assert.equal(cats.length, 1);
    assert.equal(cats[0].budgetMinor, '500000');
    assert.equal(cats[0].currency, 'INR');
  });
});
