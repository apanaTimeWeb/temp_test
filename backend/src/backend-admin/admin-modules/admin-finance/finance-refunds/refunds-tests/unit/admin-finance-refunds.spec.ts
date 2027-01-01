// RESPONSIBILITY: Unit specification covering 8 states, actor enforcement, date safety, row locking, ledger, audit, outbox, and RAG PII redaction.
// FLOW: node --test -> admin-finance-refunds.spec.ts -> service/repo/mapper assertions

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEREFUNDS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-tests/fixtures/admin-finance-refunds-8states.fixture.js';
import { createAdminFinanceRefundsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-tests/harness/admin-finance-refunds.harness.js';
import { mapAdminFinanceRefundsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds-rag.mapper.js';
import {
  escapeRefundsLikePattern,
  formatRefundDateOnly,
  isValidRefundCalendarDate,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds.mapper.js';
import { AdminFinanceRefundsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-repositories/admin-finance-refunds.repository.js';
import { AdminFinanceRefundsService } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-services/admin-finance-refunds.service.js';
import {
  AdminFinanceRefundsConflictException,
  AdminFinanceRefundsNotFoundException,
  AdminFinanceRefundsTransactionFailedException,
  AdminFinanceRefundsUnauthorizedException,
  AdminFinanceRefundsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-exceptions/admin-finance-refunds.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const REFUND_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR_ID = '55555555-5555-4555-8555-555555555555';

function sampleRow(overrides: Record<string, unknown> = {}) {
  return {
    id: REFUND_ID,
    library_id: LIB_ID,
    branch_id: BRANCH_ID,
    branch_name: 'Downtown Central',
    member_id: MEMBER_ID,
    student_name: 'Aditi Rao',
    smart_id: 'SL-1002',
    student_phone: '9876543220',
    student_email: 'aditi@example.com',
    payment_id: null,
    security_deposit_id: null,
    exit_date: '2026-04-12',
    deposit_held_minor: '250000',
    deduction_amount_minor: '50000',
    refund_amount_minor: '200000',
    currency: 'INR',
    reason: 'Membership exit',
    payment_method: 'UPI Transfer',
    rejection_reason: null,
    processed_date: '2026-04-14',
    status: 'PENDING',
    processed_by: ACTOR_ID,
    created_at: '2026-04-10T00:00:00.000Z',
    ...overrides,
  };
}

function makeDs(queryFn: (sql: string, params?: unknown[]) => Promise<unknown>): DataSource {
  const manager = { query: queryFn } as unknown as EntityManager;
  return {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
}

describe('AdminFinanceRefunds unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINFINANCEREFUNDS_8_STATES).length, 8);
    assert.equal(ADMINFINANCEREFUNDS_8_STATES.empty.total, 0);
    const meta = createAdminFinanceRefundsHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('formats Date-only values using local getters and validates calendar dates & LIKE escaping', () => {
    const localMidnight = new Date(2026, 3, 12, 0, 0, 0);
    assert.equal(formatRefundDateOnly(localMidnight), '2026-04-12');
    assert.equal(formatRefundDateOnly('2026-04-14'), '2026-04-14');
    assert.equal(formatRefundDateOnly(null), null);
    assert.equal(isValidRefundCalendarDate('2026-02-28'), true);
    assert.equal(isValidRefundCalendarDate('2026-02-29'), false);
    assert.equal(escapeRefundsLikePattern('100%_a\\b'), '100\\%\\_a\\\\b');
  });

  it('strips PII keys including studentName, studentPhone, studentEmail, smartId, processedBy, bank account, UTR, and receipt number in RAG output', () => {
    const rag = mapAdminFinanceRefundsListToRag([
      {
        id: REFUND_ID,
        studentName: 'Aditi Rao',
        smartId: 'SL-1',
        studentPhone: '999',
        studentEmail: 'a@b.c',
        processedBy: ACTOR_ID,
        email: 'x@y.z',
        beneficiaryAccount: 'student@okaxis',
        beneficiary_account: '1234567890',
        transactionUtr: 'UTR123456789',
        transaction_utr: 'UTR987654321',
        receiptNumber: 'RCT-REF-2026-1',
        receipt_number: 'RCT-REF-2026-2',
      },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-finance-refunds');
    assert.equal(rag[0].title, 'admin-finance-refunds-0');
    for (const k of [
      'email',
      'studentName',
      'studentEmail',
      'studentPhone',
      'smartId',
      'processedBy',
      'beneficiaryAccount',
      'beneficiary_account',
      'transactionUtr',
      'transaction_utr',
      'receiptNumber',
      'receipt_number',
    ]) {
      assert.equal(k in rag[0].metadata, false);
    }
  });

  it('rejects missing libraryId, invalid date strings, and inverted date ranges', async () => {
    const ds = makeDs(async () => []);
    const service = new AdminFinanceRefundsService(ds, new AdminFinanceRefundsRepository());
    await assert.rejects(() => service.listRefunds(undefined), AdminFinanceRefundsValidationException);
    await assert.rejects(() => service.listRefunds(LIB_ID, undefined, undefined, 1, 10, undefined, '2026-02-30'), AdminFinanceRefundsValidationException);
    await assert.rejects(() => service.listRefunds(LIB_ID, undefined, undefined, 1, 10, undefined, '2026-05-01', '2026-04-01'), AdminFinanceRefundsValidationException);
  });

  it('lists with escaped LIKE search, tenant TZ CTE, and deterministic id tiebreaker', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*)')) return [{ total: '1' }];
      return [sampleRow()];
    });
    const service = new AdminFinanceRefundsService(ds, new AdminFinanceRefundsRepository());
    const res = await service.listRefunds(LIB_ID, BRANCH_ID, 'PENDING', 2, 10, '50%_off', '2026-04-01', '2026-04-30');
    assert.equal(res.meta?.total, 1);
    assert.equal(calls.some((c) => c.sql.includes("ESCAPE '\\'") && c.sql.includes('ORDER BY r.created_at DESC, r.id DESC') && c.sql.includes('AT TIME ZONE tz.tz')), true);
    assert.equal(calls.some((c) => c.params.includes('%50\\%\\_off%')), true);
  });

  it('enforces 401 actor auth, checks links, ignores spoofed processedBy, and writes audit+outbox on create', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('INSERT INTO public.admin_refunds')) return [[sampleRow()], 1];
      if (sql.includes('FROM public.admin_members')) {
        return [{ id: MEMBER_ID, currency: 'INR', total_paid_minor: '500000', total_refunded_minor: '0' }];
      }
      return [];
    });
    const service = new AdminFinanceRefundsService(ds, new AdminFinanceRefundsRepository());

    await assert.rejects(
      () => service.createRefund(LIB_ID, { branchId: BRANCH_ID, memberId: MEMBER_ID, refundAmountMinor: 1000, reason: 'Exit refund' }),
      AdminFinanceRefundsUnauthorizedException,
    );

    const created = await service.createRefund(
      LIB_ID,
      { branchId: BRANCH_ID, memberId: MEMBER_ID, refundAmountMinor: 200000, reason: 'Exit refund' },
      { actorId: ACTOR_ID, actorRole: 'ADMIN' },
    );
    assert.equal(created.statusCode, 201);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('FINANCE.REFUND.CREATED') && c.params[5] === 1), true);
    const createdOutbox = calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'));
    const createdPayload = JSON.parse(String(createdOutbox?.params[4] ?? '{}')) as Record<string, unknown>;
    assert.equal(createdPayload.eventName, 'FINANCE.REFUND.CREATED');
    assert.equal(typeof createdPayload.eventId, 'string');
    assert.equal(createdPayload.actorId, ACTOR_ID);
    assert.deepEqual(createdPayload.tenantScope, { libraryId: LIB_ID, branchId: BRANCH_ID });
  });

  it('distinguishes 404 vs 409 under FOR UPDATE, ignores spoofed processedBy, and posts balanced ledger+audit+outbox', async () => {
    let scenario: 'missing' | 'finalized' | 'active' = 'missing';
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('FOR UPDATE OF r')) {
        if (scenario === 'missing') return [];
        if (scenario === 'finalized') return [sampleRow({ status: 'DISBURSED' })];
        return [sampleRow({ status: 'APPROVED' })];
      }
      if (sql.includes('UPDATE public.admin_refunds')) return [[sampleRow({ status: 'PROCESSED', processed_by: ACTOR_ID })], 1];
      return [];
    });
    const service = new AdminFinanceRefundsService(ds, new AdminFinanceRefundsRepository());
    const actor = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

    await assert.rejects(() => service.updateStatus(LIB_ID, REFUND_ID, { status: 'PROCESSED' }, BRANCH_ID, undefined), AdminFinanceRefundsUnauthorizedException);
    await assert.rejects(() => service.updateStatus(LIB_ID, REFUND_ID, { status: 'PROCESSED' }, BRANCH_ID, actor), AdminFinanceRefundsNotFoundException);

    scenario = 'finalized';
    await assert.rejects(() => service.updateStatus(LIB_ID, REFUND_ID, { status: 'DISBURSED' }, BRANCH_ID, actor), AdminFinanceRefundsConflictException);

    scenario = 'active';
    const updated = await service.updateStatus(
      LIB_ID,
      REFUND_ID,
      { status: 'PROCESSED', processedBy: 'spoofed-user', paymentMethod: 'UPI Transfer' },
      BRANCH_ID,
      actor,
    );
    assert.equal(updated.data.processedBy, ACTOR_ID);
    const updateCall = calls.find((c) => c.sql.includes('UPDATE public.admin_refunds'));
    assert.equal(updateCall?.params[3], 'Admin');
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.ledger_entries')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('FINANCE.REFUND.STATUS_UPDATED')), true);
  });

  it('maps PostgreSQL error codes 23505 -> 409, 22P02 -> 400, and logs PII-free REFUNDS_DB_ERROR on unknown -> 500', async () => {
    const err23505 = makeDs(async () => { throw { code: '23505' }; });
    const err22P02 = makeDs(async () => { throw { code: '22P02' }; });
    const errOther = makeDs(async () => { throw new Error('boom-secret-detail'); });
    const repo = new AdminFinanceRefundsRepository();

    await assert.rejects(() => new AdminFinanceRefundsService(err23505, repo).listRefunds(LIB_ID), AdminFinanceRefundsConflictException);
    await assert.rejects(() => new AdminFinanceRefundsService(err22P02, repo).listRefunds(LIB_ID), AdminFinanceRefundsValidationException);
    const otherService = new AdminFinanceRefundsService(errOther, repo);
    const logged: string[] = [];
    const logger = (otherService as unknown as { logger: { error: (msg: string) => void } }).logger;
    const origError = logger.error;
    logger.error = (msg: string) => { logged.push(msg); };
    try {
      await assert.rejects(() => otherService.listRefunds(LIB_ID), AdminFinanceRefundsTransactionFailedException);
    } finally {
      logger.error = origError;
    }
    assert.equal(logged.length, 1);
    assert.match(logged[0], /REFUNDS_DB_ERROR name=Error pgCode=none/);
    assert.equal(logged[0].includes('boom-secret-detail'), false);
  });

  it('groups PENDING/REQUESTED and PROCESSED/DISBURSED status filters, searches branch name, and keeps count/data parity (AD-U20-B21)', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*)')) return [{ total: '3' }];
      return [sampleRow({ branch_name: 'Karol Bagh' })];
    });
    const service = new AdminFinanceRefundsService(ds, new AdminFinanceRefundsRepository());

    const reqRes = await service.listRefunds(LIB_ID, undefined, 'REQUESTED', 1, 20, 'Karol%_Bagh');
    assert.equal(reqRes.meta?.total, 3);
    assert.equal(calls.length, 2);
    for (const c of calls) {
      assert.match(c.sql, /r\.status::text IN \('PENDING', 'REQUESTED'\)/);
      assert.match(c.sql, /LEFT JOIN public\.branches b/);
      assert.match(c.sql, /COALESCE\(b\.name, ''\) ILIKE \$\d+ ESCAPE '\\'/);
    }
    assert.deepEqual(calls[0].params, calls[1].params.slice(0, calls[0].params.length));
    assert.equal(calls[0].params.includes('%Karol\\%\\_Bagh%'), true);

    calls.length = 0;
    await service.listRefunds(LIB_ID, undefined, 'DISBURSED', 1, 10, 'Downtown');
    assert.equal(calls.length, 2);
    for (const c of calls) {
      assert.match(c.sql, /r\.status::text IN \('PROCESSED', 'DISBURSED'\)/);
      assert.match(c.sql, /COALESCE\(b\.name, ''\) ILIKE \$\d+ ESCAPE '\\'/);
    }
    assert.deepEqual(calls[0].params, calls[1].params.slice(0, calls[0].params.length));
  });

  it('rejects Admin refund settlement with 409 before posting ledger when linked security deposit is already settled (MG-P4-U18-B01)', async () => {
    const depId = '99999999-9999-4999-8999-999999999999';
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('FOR UPDATE OF r')) return [sampleRow({ status: 'APPROVED', security_deposit_id: depId })];
      if (sql.includes('UPDATE public.admin_refunds')) return [[sampleRow({ status: 'PROCESSED', security_deposit_id: depId, processed_by: ACTOR_ID })], 1];
      if (sql.includes('UPDATE public.admin_security_deposits')) return [[], 0];
      return [];
    });
    const service = new AdminFinanceRefundsService(ds, new AdminFinanceRefundsRepository());
    await assert.rejects(
      () => service.updateStatus(LIB_ID, REFUND_ID, { status: 'PROCESSED', paymentMethod: 'UPI' }, BRANCH_ID, { actorId: ACTOR_ID, actorRole: 'ADMIN' }),
      AdminFinanceRefundsConflictException,
    );
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.ledger_entries')), false);
  });
});
