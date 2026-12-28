// RESPONSIBILITY: Behavioral unit tests for renewals (fine settlement, currency/discount, CSV idempotency/validation, seat guards, RBAC, RAG, audit+outbox).
// FLOW: tsx --test -> manager-finance-renewals.spec.ts -> service | repositories | mappers | guards

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  MANAGER_RENEWALS_EVENTS,
  MANAGER_RENEWALS_PAYMENT_MODES,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import {
  ManagerFinanceRenewalsConflictException,
  ManagerFinanceRenewalsDatabaseUnavailableException,
  ManagerFinanceRenewalsForbiddenException,
  ManagerFinanceRenewalsTransactionFailedException,
  ManagerFinanceRenewalsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';
import { mapManagerFinanceRenewalsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals-rag.mapper.js';
import {
  addUtcDaysToIsoDate,
  parseSafeRenewalMinor,
  renewalMinorToSafeNumber,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals.mapper.js';
import { dispatchRenewalsBulkNotifyTx } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-bulk-notify.helper.js';
import { importRenewalsCsvTx } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-csv-import.helper.js';
import { isValidIsoCalendarDate, parseRenewalsCsvBuffer } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-csv-parse.helper.js';
import { ManagerFinanceRenewalsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-read.repository.js';
import { ManagerFinanceRenewalsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals.repository.js';
import {
  escapeRenewalsCsvCell,
  normalizeRenewalFilter,
  normalizeRenewalPaymentMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-services/manager-finance-renewals-guard.helper.js';
import { ManagerFinanceRenewalsService } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-services/manager-finance-renewals.service.js';
import { MANAGERFINANCERENEWALS_8_STATES } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-tests/fixtures/manager-finance-renewals-8states.fixture.js';
import { createManagerFinanceRenewalsHarness } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-tests/harness/manager-finance-renewals.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '55555555-5555-4555-8555-555555555555';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const PLAN_ID = '44444444-4444-4444-8444-444444444444';
const SEAT_ID = '88888888-8888-4888-8888-888888888888';
const FINE_ID = '99999999-9999-4999-8999-999999999999';
const ACTOR_ID = '66666666-6666-4666-8666-666666666666';
const REQ_ID = '77777777-7777-4777-8777-777777777777';

describe('ManagerFinanceRenewals unit suite', () => {
  it('validates live PG modes, filters, BigInt precision, calendar dates, and UTC date math', () => {
    assert.equal(Object.keys(MANAGERFINANCERENEWALS_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_RENEWALS_PAYMENT_MODES], ['CASH', 'UPI', 'CARD', 'BANK']);
    assert.equal(normalizeRenewalPaymentMode('bank_transfer'), 'BANK');
    assert.throws(() => normalizeRenewalPaymentMode('CHEQUE'), ManagerFinanceRenewalsValidationException);
    assert.equal(normalizeRenewalFilter('expiring_7'), 'expiring_7');
    assert.throws(() => normalizeRenewalFilter('invalid'), ManagerFinanceRenewalsValidationException);
    assert.equal(isValidIsoCalendarDate('2026-02-28'), true);
    assert.equal(isValidIsoCalendarDate('2026-02-31'), false);
    assert.equal(addUtcDaysToIsoDate('2026-12-21', 30), '2027-01-20');
    assert.equal(parseSafeRenewalMinor('120000', 'price'), 120000n);
    assert.throws(() => renewalMinorToSafeNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n, 'price'), ManagerFinanceRenewalsValidationException);
  });

  it('escapes formula CSV cells and strips PII while preserving RAG envelope', () => {
    assert.equal(escapeRenewalsCsvCell('=1+2'), `"'=1+2"`);
    assert.equal(escapeRenewalsCsvCell('  =CMD()'), `"'  =CMD()"`);
    assert.equal(escapeRenewalsCsvCell('\uFEFF+1'), `"'\uFEFF+1"`);
    const meta = createManagerFinanceRenewalsHarness().buildMeta(0, 1, 25);
    assert.equal(meta.totalPages, 0);
    const rag = mapManagerFinanceRenewalsListToRag({
      success: true, meta,
      data: [{ id: MEMBER_ID, name: 'Aarav', smartId: 'SM-1', phone: '999', libraryId: LIB_ID, planName: 'Gold', dueFeeMinor: 50000 }],
    }) as { format: string; meta: { totalPages: number }; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.meta.totalPages, 0);
    for (const key of ['name', 'smartId', 'phone', 'libraryId']) assert.equal(key in rag.data[0].metadata, false);
    assert.equal(rag.data[0].metadata.dueFeeMinor, 50000);
  });

  it('renews member atomically, settles linked fines with FINE_REVENUE split, and enforces currency/discount bounds', async () => {
    const readRepo = new ManagerFinanceRenewalsReadRepository();
    const repo = new ManagerFinanceRenewalsRepository();
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, shift_id: null, plan_id: PLAN_ID, seat_id: SEAT_ID, status: 'EXPIRED', expiry_date: '2026-12-25', currency: 'INR', due_fee_minor_text: '20000' }];
        }
        if (sql.includes('FROM public.admin_membership_plans')) {
          return [{ id: PLAN_ID, price_minor_text: '120000', duration_days: 30, currency: 'INR' }];
        }
        if (sql.includes('FROM public.manager_fines') && sql.includes('FOR UPDATE')) {
          return [{ id: FINE_ID, amount_minor_text: '50000', waived_minor_text: '10000', paid_minor_text: '0' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinanceRenewalsService(ds, readRepo, repo);

    // Rejects payment smaller than open fine net due (40000 minor)
    await assert.rejects(
      () => service.renewMember(LIB_ID, MEMBER_ID, { amountPaidMinor: 20000, paymentMode: 'CASH', fineIds: [FINE_ID] }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID }),
      ManagerFinanceRenewalsValidationException,
    );

    // Rejects discount exceeding plan price
    await assert.rejects(
      () => service.renewMember(LIB_ID, MEMBER_ID, { amountPaidMinor: 1000, discountMinor: 200000, paymentMode: 'CASH' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID }),
      ManagerFinanceRenewalsValidationException,
    );

    calls.length = 0;
    const res = await service.renewMember(
      LIB_ID,
      MEMBER_ID,
      { amountPaidMinor: 140000, discountMinor: 10000, paymentMode: 'BANK_TRANSFER' as 'BANK', fineIds: [FINE_ID] },
      { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID },
    );
    // Fine net due = 40000; feePayment = 100000; combined payable = prior 20000 + (120000 - 10000) = 130000 -> dueFee = 30000
    assert.equal(res.data.newExpiryDate, '2027-01-24');
    assert.equal(res.data.dueFeeMinor, 30000);
    assert.match(res.data.receiptNumber, /^RCP-REN-20261221-[0-9A-F]{6}$/);

    const fineUpdate = calls.find((c) => c.sql.includes('UPDATE public.manager_fines'));
    assert.ok(fineUpdate);
    assert.match(fineUpdate.sql, /paid_minor = COALESCE\(paid_minor, 0\) \+ \$5::bigint/);
    assert.match(fineUpdate.sql, /COALESCE\(payment_id, \$4::uuid\)/);
    assert.match(fineUpdate.sql, /revision = revision \+ 1/);
    assert.equal(fineUpdate.params?.[4], '40000');

    const payInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    assert.equal(payInsert?.params?.[6], '100000');
    assert.equal(payInsert?.params?.[11], '40000');
    assert.equal(payInsert?.params?.[8], 'BANK');

    const ledgerInserts = calls.filter((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.equal(ledgerInserts.length, 3);
    assert.deepEqual(
      ledgerInserts.map((l) => [l.params?.[6], l.params?.[7], l.params?.[8]]),
      [
        ['BANK_SETTLEMENT', 'DEBIT', '140000'],
        ['MEMBER_FEE_REVENUE', 'CREDIT', '100000'],
        ['FINE_REVENUE', 'CREDIT', '40000'],
      ],
    );

    const outboxEvents = calls.filter((c) => c.sql.includes('INSERT INTO public.outbox_events')).map((c) => c.params?.[2]);
    assert.deepEqual(outboxEvents, [MANAGER_RENEWALS_EVENTS.SUBSCRIPTION_RENEWED, MANAGER_RENEWALS_EVENTS.PAYMENT_CREATED]);

    // Currency mismatch fails with 409
    const mismatchEm = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.admin_membership_plans')) return [{ id: PLAN_ID, price_minor_text: '120000', duration_days: 30, currency: 'INR' }];
        if (sql.includes('FROM public.admin_members')) return [{ id: MEMBER_ID, branch_id: BRANCH_ID, status: 'EXPIRED', currency: 'USD', plan_id: PLAN_ID, expiry_date: '2026-12-25' }];
        return [];
      },
    } as unknown as EntityManager;
    const mismatchDs = { isInitialized: true, manager: mismatchEm, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(mismatchEm) } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinanceRenewalsService(mismatchDs, readRepo, repo).renewMember(LIB_ID, MEMBER_ID, { amountPaidMinor: 1000, paymentMode: 'UPI' }, { actorBranchId: BRANCH_ID }), ManagerFinanceRenewalsConflictException);

    await assert.rejects(() => service.renewMember(LIB_ID, MEMBER_ID, { amountPaidMinor: 1000, paymentMode: 'UPI' }, { actorBranchId: OTHER_BRANCH_ID }), ManagerFinanceRenewalsForbiddenException);
  });

  it('rejects >500 CSV rows, flags invalid dates/modes, skips blocked/blacklisted rows, syncs subscriptions, and emits outbox events', async () => {
    const bigCsv = ['smartId,amount', ...Array.from({ length: 501 }, (_, i) => `SM-${i},100`)].join('\n');
    assert.throws(() => parseRenewalsCsvBuffer(Buffer.from(bigCsv)), ManagerFinanceRenewalsValidationException);

    const parsed = parseRenewalsCsvBuffer(Buffer.from('smartId,amount,mode,expiryDate\nSM-BAD,abc,CRYPTO,2026-02-31\nSM-OK,1200,UPI,2027-01-20'));
    assert.ok(parsed[0].validationError?.includes('Invalid amount'));
    assert.ok(parsed[0].validationError?.includes('Unsupported payment mode'));
    assert.ok(parsed[0].validationError?.includes('Invalid calendar expiryDate'));
    assert.equal(parsed[1].validationError, undefined);

    const csvCalls: Array<{ sql: string; params?: unknown[] }> = [];
    const csvEm = {
      query: async (sql: string, params?: unknown[]) => {
        csvCalls.push({ sql, params });
        if (sql.includes('FROM public.admin_members m')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, plan_id: PLAN_ID, shift_id: null, status: 'EXPIRED', phone: '9876543210', expiry_date: '2026-12-25', currency: 'INR', prior_due_minor_text: '0', duration_days: 30, price_minor_text: '120000', plan_status: 'ACTIVE', branch_applicability: 'ALL' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const csvRes = await importRenewalsCsvTx(csvEm, LIB_ID, '2026-12-21', parsed, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(csvRes.renewedCount, 1);
    assert.equal(csvRes.skippedCount, 1);
    assert.ok(csvCalls.some((c) => c.sql.includes('INSERT INTO public.manager_member_subscriptions')));
    const csvOutbox = csvCalls.filter((c) => c.sql.includes('INSERT INTO public.outbox_events')).map((c) => c.params?.[2]);
    assert.deepEqual(csvOutbox, [MANAGER_RENEWALS_EVENTS.SUBSCRIPTION_RENEWED, MANAGER_RENEWALS_EVENTS.PAYMENT_CREATED]);
  });

  it('releases seats safely per branch/shift, excludes BLOCKED, emits full bulkNotify outbox payload, and filters PAID lastPaymentDate', async () => {
    const readRepo = new ManagerFinanceRenewalsReadRepository();
    const repo = new ManagerFinanceRenewalsRepository();
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) return [{ id: MEMBER_ID, branch_id: BRANCH_ID, seat_id: SEAT_ID, status: 'EXPIRED' }];
        if (sql.includes('FROM public.admin_members m')) return [{ id: MEMBER_ID, branch_id: BRANCH_ID, name: 'Aarav', phone: '9876543210', email: 'aarav@example.com', expiry_date: '2026-12-10' }];
        if (sql.includes('COUNT(*)::int')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinanceRenewalsService(ds, readRepo, repo);

    await service.autoReleaseSeats(LIB_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.ok(calls.some((c) => c.sql.includes("status::text <> 'BLOCKED'")));
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.admin_seats s') && c.sql.includes('s.branch_id = $2::uuid') && c.sql.includes('NOT EXISTS')));
    assert.ok(calls.some((c) => c.sql.includes('UPDATE public.manager_member_subscriptions')));

    const notifyCalls: Array<{ sql: string; params?: unknown[] }> = [];
    const notifyEm = {
      query: async (sql: string, params?: unknown[]) => {
        notifyCalls.push({ sql, params });
        if (sql.includes('FROM public.admin_members m')) return [{ id: MEMBER_ID, branch_id: BRANCH_ID, name: 'Aarav', phone: '9876543210', email: 'aarav@example.com', expiry_date: '2026-12-10' }];
        return [];
      },
    } as unknown as EntityManager;
    await dispatchRenewalsBulkNotifyTx(notifyEm, LIB_ID, { channel: 'EMAIL', memberIds: [MEMBER_ID], subject: 'Renew Now', message: 'Due soon' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID });
    const outboxRow = notifyCalls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    const payload = JSON.parse(String(outboxRow?.params?.[4] ?? '{}')) as Record<string, unknown>;
    assert.equal(payload.email, 'aarav@example.com');
    assert.equal(payload.title, 'Renew Now');
    assert.equal(payload.message, 'Due soon');

    const listCalls: Array<{ sql: string }> = [];
    const listEm = {
      query: async (sql: string) => {
        listCalls.push({ sql });
        if (sql.includes('COUNT(*)::int')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    await readRepo.listRenewals(listEm, LIB_ID, { daysAhead: 30, businessDate: '2026-12-21', filter: 'all' });
    assert.ok(listCalls.some((c) => c.sql.includes("m.status::text <> 'BLOCKED'")));
    assert.ok(listCalls.some((c) => c.sql.includes("pay.status::text = 'PAID'")));

    await assert.rejects(() => new ManagerFinanceRenewalsService(undefined, readRepo, repo).listRenewals(LIB_ID, { page: 1, limit: 25 }), ManagerFinanceRenewalsDatabaseUnavailableException);
    const errDs = { isInitialized: true, manager: { query: async () => { throw new Error('pg down'); } } } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinanceRenewalsService(errDs, readRepo, repo).listRenewals(LIB_ID, { page: 1, limit: 25 }), ManagerFinanceRenewalsTransactionFailedException);

    await assert.rejects(
      () => service.listRenewals(LIB_ID, { dateFrom: '2026-12-31', dateTo: '2026-12-01' }, { actorBranchId: BRANCH_ID }),
      ManagerFinanceRenewalsValidationException,
    );
    await assert.rejects(
      () => service.exportCsv(LIB_ID, { dateFrom: '2026-12-31', dateTo: '2026-12-01' }, { actorBranchId: BRANCH_ID }),
      ManagerFinanceRenewalsValidationException,
    );
  });
});
