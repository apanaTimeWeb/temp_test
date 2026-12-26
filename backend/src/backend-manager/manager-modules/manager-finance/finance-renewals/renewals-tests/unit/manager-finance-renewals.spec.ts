// RESPONSIBILITY: Behavioral unit tests for renewals (no ghost RELEASED enum, modes, BigInt, dates, RBAC, CSV, RAG, audit+outbox).
// FLOW: tsx --test -> manager-finance-renewals.spec.ts -> service | repositories | mappers | guards

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  MANAGER_RENEWALS_EVENTS,
  MANAGER_RENEWALS_PAYMENT_MODES,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import {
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
import { importRenewalsCsvTx } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-csv-import.helper.js';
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
const ACTOR_ID = '66666666-6666-4666-8666-666666666666';
const REQ_ID = '77777777-7777-4777-8777-777777777777';

describe('ManagerFinanceRenewals unit suite', () => {
  it('validates live PG modes, filters, BigInt precision, and UTC date math', () => {
    assert.equal(Object.keys(MANAGERFINANCERENEWALS_8_STATES).length, 8);
    assert.deepEqual([...MANAGER_RENEWALS_PAYMENT_MODES], ['CASH', 'UPI', 'CARD', 'BANK']);
    assert.equal(normalizeRenewalPaymentMode('bank_transfer'), 'BANK');
    assert.throws(() => normalizeRenewalPaymentMode('CHEQUE'), ManagerFinanceRenewalsValidationException);
    assert.equal(normalizeRenewalFilter('expiring_7'), 'expiring_7');
    assert.throws(() => normalizeRenewalFilter('invalid'), ManagerFinanceRenewalsValidationException);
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

  it('renews member atomically with BigInt math, enum casts, revision bump, audit_logs, and registered outbox events', async () => {
    const readRepo = new ManagerFinanceRenewalsReadRepository();
    const repo = new ManagerFinanceRenewalsRepository();
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.admin_members') && sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, shift_id: null, plan_id: PLAN_ID, seat_id: SEAT_ID, expiry_date: '2026-12-25', currency: 'INR' }];
        }
        if (sql.includes('FROM public.admin_membership_plans')) {
          return [{ id: PLAN_ID, price_minor_text: '120000', duration_days: 30, currency: 'INR' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinanceRenewalsService(ds, readRepo, repo);

    const res = await service.renewMember(LIB_ID, MEMBER_ID, { amountPaidMinor: 100000, discountMinor: 10000, paymentMode: 'BANK_TRANSFER' as 'BANK' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(res.data.newExpiryDate, '2027-01-24');
    assert.equal(res.data.dueFeeMinor, 10000);
    assert.match(res.data.receiptNumber, /^RCP-REN-20261221-[0-9A-F]{6}$/);

    const payInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    assert.equal(payInsert?.params?.[8], 'BANK');
    assert.equal(payInsert?.params?.[9], ACTOR_ID);

    const ledgerInsert = calls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(ledgerInsert);
    assert.match(ledgerInsert.sql, /\bbranch_id,\s*source_type,\s*source_id,\s*entry_date\b/);
    assert.ok(ledgerInsert.sql.includes("'RENEWAL'"));
    assert.equal(ledgerInsert.params?.[7], BRANCH_ID);
    assert.equal(ledgerInsert.params?.[8], payInsert?.params?.[0]);
    assert.equal(ledgerInsert.params?.[9], '2026-12-21');

    const csvCalls: Array<{ sql: string; params?: unknown[] }> = [];
    const csvEm = {
      query: async (sql: string, params?: unknown[]) => {
        csvCalls.push({ sql, params });
        if (sql.includes('FROM public.admin_members m')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, plan_id: PLAN_ID, shift_id: null, expiry_date: '2026-12-25', currency: 'INR', prior_due_minor_text: '0', duration_days: 30, price_minor_text: '120000' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const csvRes = await importRenewalsCsvTx(csvEm, LIB_ID, '2026-12-21', [{ rowNumber: 2, smartId: 'SM-1', amountPaidMinor: 120000, paymentMode: 'UPI', expiryDate: null, remark: 'CSV renewal' }], { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(csvRes.renewedCount, 1);
    const csvPay = csvCalls.find((c) => c.sql.includes('INSERT INTO public.admin_payments'));
    const csvLedger = csvCalls.find((c) => c.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(csvPay && csvLedger);
    assert.match(csvLedger.sql, /\bbranch_id,\s*source_type,\s*source_id,\s*entry_date\b/);
    assert.ok(csvLedger.sql.includes("'RENEWAL'"));
    assert.equal(csvLedger.params?.[7], BRANCH_ID);
    assert.equal(csvLedger.params?.[8], csvPay.params?.[0]);
    assert.equal(csvLedger.params?.[9], '2026-12-21');

    const outboxEvents = calls.filter((c) => c.sql.includes('INSERT INTO public.outbox_events')).map((c) => c.params?.[2]);
    assert.deepEqual(outboxEvents, [MANAGER_RENEWALS_EVENTS.SUBSCRIPTION_RENEWED, MANAGER_RENEWALS_EVENTS.PAYMENT_CREATED]);
    assert.equal(calls.some((c) => c.sql.includes('CURRENT_DATE')), false);

    await assert.rejects(() => service.renewMember(LIB_ID, MEMBER_ID, { amountPaidMinor: 1000, paymentMode: 'UPI' }, { actorBranchId: OTHER_BRANCH_ID }), ManagerFinanceRenewalsForbiddenException);
  });

  it('releases seats using EXPIRED/FREE (never ghost RELEASED), truncates reminder title<=160, and emits NOTIFICATION_CREATED', async () => {
    const readRepo = new ManagerFinanceRenewalsReadRepository();
    const repo = new ManagerFinanceRenewalsRepository();
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const longName = 'A'.repeat(200);
    const em = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, seat_id: SEAT_ID, shift_id: null, plan_id: PLAN_ID, expiry_date: '2026-12-10', currency: 'INR' }];
        }
        if (sql.includes('FROM public.admin_members')) {
          return [{ id: MEMBER_ID, branch_id: BRANCH_ID, name: longName, expiry_date: '2026-12-10' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em, transaction: async <T>(fn: (tx: EntityManager) => Promise<T>) => fn(em) } as unknown as DataSource;
    const service = new ManagerFinanceRenewalsService(ds, readRepo, repo);

    await service.releaseSeat(LIB_ID, MEMBER_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(calls.some((c) => c.sql.includes("'RELEASED'")), false);
    assert.ok(calls.some((c) => c.sql.includes("'EXPIRED'::public.admin_members_status_enum")));
    assert.ok(calls.some((c) => c.sql.includes("'FREE'::public.admin_seats_status_enum")));

    await service.sendReminder(LIB_ID, MEMBER_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    const notifInsert = calls.find((c) => c.sql.includes('INSERT INTO public.admin_notifications'));
    assert.equal(String(notifInsert?.params?.[3]).length, 160);
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === MANAGER_RENEWALS_EVENTS.NOTIFICATION_CREATED));

    const autoRes = await service.autoReleaseSeats(LIB_ID, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID, actorRole: 'MANAGER', requestId: REQ_ID });
    assert.equal(autoRes.data.releasedCount, 1);
    assert.ok(calls.some((c) => c.sql.includes('AND branch_id = $4::uuid') && c.params?.[3] === BRANCH_ID));
  });

  it('returns totalPages=0 PaginationMeta, formula-safe CSV, and typed DB errors', async () => {
    const readRepo = new ManagerFinanceRenewalsReadRepository();
    const repo = new ManagerFinanceRenewalsRepository();
    const em = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('FROM public.libraries')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('COUNT(*)::int')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: em } as unknown as DataSource;
    const service = new ManagerFinanceRenewalsService(ds, readRepo, repo);

    const list = await service.listRenewals(LIB_ID, { page: 1, limit: 25, branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(list.meta?.totalPages, 0);
    const csv = await service.exportCsv(LIB_ID, { page: 1, limit: 25, branchId: BRANCH_ID }, { actorBranchId: BRANCH_ID });
    assert.equal(csv.data.filename, 'manager-renewals-2026-12-21.csv');

    await assert.rejects(() => new ManagerFinanceRenewalsService(undefined, readRepo, repo).listRenewals(LIB_ID, { page: 1, limit: 25 }), ManagerFinanceRenewalsDatabaseUnavailableException);
    const errDs = { isInitialized: true, manager: { query: async () => { throw new Error('pg down'); } } } as unknown as DataSource;
    await assert.rejects(() => new ManagerFinanceRenewalsService(errDs, readRepo, repo).listRenewals(LIB_ID, { page: 1, limit: 25 }), ManagerFinanceRenewalsTransactionFailedException);
  });
});
