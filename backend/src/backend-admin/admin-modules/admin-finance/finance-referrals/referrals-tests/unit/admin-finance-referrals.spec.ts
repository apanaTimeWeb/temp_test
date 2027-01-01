// RESPONSIBILITY: Unit specification covering 8 states, auth, spoofing prevention, tenant-tz dates, 404 vs 409, double-entry ledger, audit/outbox, and errors.

import { Logger } from '@nestjs/common';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEREFERRALS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-tests/fixtures/admin-finance-referrals-8states.fixture.js';
import { createAdminFinanceReferralsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-tests/harness/admin-finance-referrals.harness.js';
import { mapAdminFinanceReferralsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-mappers/admin-finance-referrals-rag.mapper.js';
import { AdminFinanceReferralsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals.repository.js';
import { AdminFinanceReferralsService } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-services/admin-finance-referrals.service.js';
import {
  AdminFinanceReferralsConflictException,
  AdminFinanceReferralsNotFoundException,
  AdminFinanceReferralsTransactionFailedException,
  AdminFinanceReferralsUnauthorizedException,
  AdminFinanceReferralsValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-exceptions/admin-finance-referrals.exceptions.js';
import { ADMIN_FINANCE_REFERRALS_EVENTS } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const REF_ID = '33333333-3333-4333-8333-333333333333';
const MEMBER_ID = '44444444-4444-4444-8444-444444444444';
const VOUCHER_ID = '55555555-5555-4555-8555-555555555555';
const ACTOR_ID = '66666666-6666-4666-8666-666666666666';
const ACTOR = { actorId: ACTOR_ID, actorRole: 'LIBRARY_OWNER' };

describe('AdminFinanceReferrals unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEREFERRALS_8_STATES).length, 8);
    assert.equal(ADMINFINANCEREFERRALS_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinanceReferralsHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII including referrerPhone, referrerCode, and referredMemberNames in RAG output', () => {
    const rag = mapAdminFinanceReferralsListToRag([
      { ...ADMINFINANCEREFERRALS_8_STATES.populated.items[0], referrerName: 'Aditya Verma', referrerPhone: '9876543210', referrerCode: 'SL-081', referredMemberNames: ['Pooja'] },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-referrals');
    assert.notEqual(rag[0].title, 'Aditya Verma');
    for (const k of ['email', 'referrerName', 'referrerPhone', 'referrerCode', 'referredMemberNames', 'libraryId', 'branchId', 'referrerMemberId', 'latestVoucher']) {
      assert.equal(k in rag[0].metadata, false);
    }

    const voucherRag = mapAdminFinanceReferralsListToRag([
      { id: VOUCHER_ID, referralId: REF_ID, amountMinor: '5000', currency: 'INR', mode: 'CASH_UPI', utrReference: 'UTR-SECRET', studentUpi: 'alice@upi', authorizedBy: ACTOR_ID, invoiceCreditNote: 'CR-1' },
    ]) as Array<{ metadata: Record<string, unknown> }>;
    for (const k of ['referralId', 'utrReference', 'studentUpi', 'authorizedBy', 'invoiceCreditNote']) {
      assert.equal(k in voucherRag[0].metadata, false);
    }
  });

  it('fails closed on missing libraryId, invalid dates, uses tenant-tz CTE and ESCAPE \\\\', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '2' }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminFinanceReferralsService({ isInitialized: true, manager: mockManager } as unknown as DataSource, new AdminFinanceReferralsRepository());

    await assert.rejects(() => service.listReferrals(undefined), AdminFinanceReferralsValidationException);
    await assert.rejects(() => service.listReferrals(LIB_ID, undefined, 1, 10, '2026-02-31'), AdminFinanceReferralsValidationException);
    await assert.rejects(() => service.listReferrals(LIB_ID, undefined, 1, 10, '2026-05-01', '2026-04-01'), AdminFinanceReferralsValidationException);

    const res = await service.listReferrals(LIB_ID, BRANCH_ID, 2, 10, '2026-04-01', '2026-04-30', '50%_off\\');
    assert.equal(res.meta?.total, 2);
    assert.equal(queries[0]?.params[1], 'Asia/Kolkata');
    assert.equal(queries[0]?.params[5], '%50\\%\\_off\\\\%');
    assert.match(queries[0]?.sql ?? '', /AT TIME ZONE tenant_tz\.tz/);
    assert.match(queries[0]?.sql ?? '', /ESCAPE '\\'/);
    assert.match(queries[1]?.sql ?? '', /ORDER BY ar\.created_at DESC, ar\.id DESC/);
    assert.match(queries[1]?.sql ?? '', /ORDER BY v\.created_at DESC, v\.id DESC/);
  });

  it('requires verified actor UUID (401) on createReferral and issueVoucher', async () => {
    const service = new AdminFinanceReferralsService({ isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource, new AdminFinanceReferralsRepository());
    await assert.rejects(() => service.createReferral(LIB_ID, { branchId: BRANCH_ID, referrerMemberId: MEMBER_ID, bonusEarnedMinor: 1000 }, undefined), AdminFinanceReferralsUnauthorizedException);
    await assert.rejects(() => service.issueVoucher(LIB_ID, REF_ID, { amountMinor: 500 }, BRANCH_ID, {}), AdminFinanceReferralsUnauthorizedException);
  });

  it('ignores spoofed authorizedBy, distinguishes 404 vs 409, and writes ledger + audit + Rule 50 outbox', async () => {
    let memberExists = false;
    let debitOk = true;
    let refExists = false;
    const executed: Array<{ sql: string; params: unknown[] }> = [];
    const txManager = {
      query: async (sql: string, params: unknown[] = []) => {
        executed.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_referrals')) {
          return [{ id: REF_ID, library_id: LIB_ID, branch_id: BRANCH_ID, branch_name: 'Central Hub', referrer_member_id: MEMBER_ID, referrer_name: 'Aditya Verma', referrer_code: 'SL-081', referrer_phone: '9876543210', referred_member_names: ['Pooja'], bonus_earned_minor: '10000', redeemed_minor: '0', balance_minor: '10000', currency: 'INR', created_at: '2026-04-01T00:00:00.000Z' }];
        }
        if (sql.includes('FROM public.admin_members')) return memberExists ? [{ id: MEMBER_ID, due_fee_minor: '10000', currency: 'INR' }] : [];
        if (sql.includes('UPDATE public.admin_referrals')) return debitOk ? [[{ currency: 'INR', branch_id: BRANCH_ID, referrer_member_id: MEMBER_ID }], 1] : [[], 0];
        if (sql.includes('SELECT id::text AS id, balance_minor::text')) return refExists ? [{ id: REF_ID, balance_minor: '100' }] : [];
        if (sql.includes('INSERT INTO public.admin_referral_payout_vouchers')) {
          return [{ id: VOUCHER_ID, branch_id: BRANCH_ID, referral_id: REF_ID, amount_minor: '10000', currency: 'INR', mode: 'FEE_ADJUSTMENT', utr_reference: null, authorized_by: ACTOR_ID, notes: 'Credit note', created_at: '2026-04-10T00:00:00.000Z' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager) } as unknown as DataSource;
    const service = new AdminFinanceReferralsService(ds, new AdminFinanceReferralsRepository());

    await assert.rejects(() => service.createReferral(LIB_ID, { branchId: BRANCH_ID, referrerMemberId: MEMBER_ID, bonusEarnedMinor: 10000 }, ACTOR), AdminFinanceReferralsNotFoundException);

    memberExists = true;
    const created = await service.createReferral(LIB_ID, { branchId: BRANCH_ID, referrerMemberId: MEMBER_ID, referredMemberNames: ['Pooja'], bonusEarnedMinor: 10000 }, ACTOR);
    assert.equal(created.data.referrerName, 'Aditya Verma');

    const voucher = await service.issueVoucher(LIB_ID, REF_ID, { amountMinor: 10000, mode: 'FEE_ADJUSTMENT', authorizedBy: 'SPOOFED' }, BRANCH_ID, ACTOR);
    assert.equal(voucher.data.authorizedBy, ACTOR_ID);
    const vInsert = executed.find((q) => q.sql.includes('INSERT INTO public.admin_referral_payout_vouchers'));
    assert.equal(vInsert?.params[8], 'Admin');
    assert.match(vInsert?.sql ?? '', /\$7::public\.admin_referral_payout_vouchers_mode_enum/);

    debitOk = false;
    refExists = false;
    await assert.rejects(() => service.issueVoucher(LIB_ID, REF_ID, { amountMinor: 10000 }, BRANCH_ID, ACTOR), AdminFinanceReferralsNotFoundException);

    refExists = true;
    await assert.rejects(() => service.issueVoucher(LIB_ID, REF_ID, { amountMinor: 10000 }, BRANCH_ID, ACTOR), AdminFinanceReferralsConflictException);

    assert.equal(executed.filter((q) => q.sql.includes('INSERT INTO public.ledger_entries')).length, 2);
    const outboxCalls = executed.filter((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.deepEqual(
      outboxCalls.map((q) => q.params[2]),
      [ADMIN_FINANCE_REFERRALS_EVENTS.CREATED, ADMIN_FINANCE_REFERRALS_EVENTS.VOUCHER_ISSUED],
    );
    assert.deepEqual(outboxCalls.map((q) => q.params[5]), [1, 1]);

    let hasExistingReferral = false;
    const dupDs = {
      isInitialized: true,
      manager: txManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) =>
        cb({
          query: async (sql: string) => {
            if (sql.includes('FROM public.admin_referrals')) return hasExistingReferral ? [{ id: REF_ID }] : [];
            return [];
          },
        } as unknown as EntityManager),
    } as unknown as DataSource;
    hasExistingReferral = true;
    await assert.rejects(
      () => new AdminFinanceReferralsService(dupDs, new AdminFinanceReferralsRepository()).createReferral(LIB_ID, { branchId: BRANCH_ID, referrerMemberId: MEMBER_ID, bonusEarnedMinor: 5000 }, ACTOR),
      AdminFinanceReferralsConflictException,
    );
    const resDefaultLimit = await service.listReferrals(LIB_ID, BRANCH_ID);
    assert.equal(resDefaultLimit.meta?.limit, 25);
  });

  it('lists persisted referral vouchers with metadata, enforces 404 when missing, and validates UUIDs', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    let referralFound = true;
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.admin_referrals')) {
          return referralFound ? [{ id: REF_ID, balance_minor: '5000' }] : [];
        }
        if (sql.includes('FROM public.admin_referral_payout_vouchers')) {
          return [
            {
              id: VOUCHER_ID,
              branch_id: BRANCH_ID,
              referral_id: REF_ID,
              amount_minor: '5000',
              currency: 'INR',
              mode: 'FEE_ADJUSTMENT',
              utr_reference: 'UTR-123',
              authorized_by: ACTOR_ID,
              notes: 'Adjusted in April fee',
              student_upi: 'student@upi',
              sub_channel: 'Fee Credit Note',
              invoice_credit_note: 'CR-REF-2026-000001',
              created_at: '2026-04-12T00:00:00.000Z',
            },
          ];
        }
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminFinanceReferralsService(
      { isInitialized: true, manager: mockManager } as unknown as DataSource,
      new AdminFinanceReferralsRepository(),
    );

    await assert.rejects(() => service.listReferralVouchers(LIB_ID, 'not-a-uuid'), AdminFinanceReferralsValidationException);

    const res = await service.listReferralVouchers(LIB_ID, REF_ID, BRANCH_ID);
    assert.equal(res.statusCode, 200);
    assert.equal(res.data.length, 1);
    assert.equal(res.data[0]?.studentUpi, 'student@upi');
    assert.equal(res.data[0]?.subChannel, 'Fee Credit Note');
    assert.equal(res.data[0]?.invoiceCreditNote, 'CR-REF-2026-000001');
    const voucherQuery = queries.find((q) => q.sql.includes('FROM public.admin_referral_payout_vouchers'));
    assert.match(voucherQuery?.sql ?? '', /v\.library_id = \$1::uuid/);
    assert.match(voucherQuery?.sql ?? '', /v\.referral_id = \$2::uuid/);
    assert.match(voucherQuery?.sql ?? '', /v\.branch_id = \$3::uuid/);
    assert.match(voucherQuery?.sql ?? '', /v\.deleted_at IS NULL/);
    assert.match(voucherQuery?.sql ?? '', /ORDER BY v\.created_at DESC, v\.id DESC/);

    referralFound = false;
    await assert.rejects(() => service.listReferralVouchers(LIB_ID, REF_ID, BRANCH_ID), AdminFinanceReferralsNotFoundException);
  });

  it('soft-deletes unredeemed referrals with positive reversing ledger, GREATEST(0) points, audit/outbox, and blocks redeemed/vouchers (AD-U22-B17)', async () => {
    let lockedRow: Record<string, unknown> | null = null;
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF ar')) return lockedRow ? [lockedRow] : [];
        if (sql.includes('SET deleted_at = clock_timestamp()')) return [[{ id: REF_ID }], 1];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;
    const service = new AdminFinanceReferralsService(ds, new AdminFinanceReferralsRepository());

    await assert.rejects(() => service.deleteReferral(LIB_ID, REF_ID, BRANCH_ID), AdminFinanceReferralsUnauthorizedException);
    await assert.rejects(() => service.deleteReferral(LIB_ID, REF_ID, BRANCH_ID, ACTOR), AdminFinanceReferralsNotFoundException);

    lockedRow = { id: REF_ID, branch_id: BRANCH_ID, referrer_member_id: MEMBER_ID, bonus_earned_minor: '10000', redeemed_minor: '500', balance_minor: '9500', currency: 'INR', has_vouchers: false };
    await assert.rejects(() => service.deleteReferral(LIB_ID, REF_ID, BRANCH_ID, ACTOR), AdminFinanceReferralsConflictException);

    lockedRow = { id: REF_ID, branch_id: BRANCH_ID, referrer_member_id: MEMBER_ID, bonus_earned_minor: '10000', redeemed_minor: '0', balance_minor: '10000', currency: 'INR', has_vouchers: true };
    await assert.rejects(() => service.deleteReferral(LIB_ID, REF_ID, BRANCH_ID, ACTOR), AdminFinanceReferralsConflictException);

    // Zero-bonus referral: soft-deletes WITHOUT inserting 0-amount ledger rows
    queries.length = 0;
    lockedRow = { id: REF_ID, branch_id: BRANCH_ID, referrer_member_id: MEMBER_ID, bonus_earned_minor: '0', redeemed_minor: '0', balance_minor: '0', currency: 'INR', has_vouchers: false };
    const zeroDel = await service.deleteReferral(LIB_ID, REF_ID, BRANCH_ID, ACTOR);
    assert.equal(zeroDel.data.deleted, true);
    assert.equal(queries.some((q) => q.sql.includes('INSERT INTO public.ledger_entries')), false);

    // Positive-bonus referral: reverses ledger with swapped accounts + positive amount + GREATEST(0, ...) points decrement
    queries.length = 0;
    lockedRow = { id: REF_ID, branch_id: BRANCH_ID, referrer_member_id: MEMBER_ID, bonus_earned_minor: '10000', redeemed_minor: '0', balance_minor: '10000', currency: 'INR', has_vouchers: false };
    const res = await service.deleteReferral(LIB_ID, REF_ID, BRANCH_ID, ACTOR);
    assert.equal(res.statusCode, 200);
    assert.equal(res.data.reversedBonusMinor, '10000');
    const ledger = queries.find((q) => q.sql.includes('INSERT INTO public.ledger_entries'));
    assert.ok(ledger);
    assert.match(ledger.sql, /'MEMBER_REFERRAL_LIABILITY', 'DEBIT'/);
    assert.match(ledger.sql, /'REFERRAL_PROMOTION_EXPENSE', 'CREDIT'/);
    assert.equal(ledger.params[3], '10000');
    const memberUpd = queries.find((q) => q.sql.includes('UPDATE public.admin_members'));
    assert.ok(memberUpd);
    assert.match(memberUpd.sql, /GREATEST\(0, COALESCE\(referral_points, 0\) - \$3::bigint\)/);
    assert.equal(memberUpd.params[2], '100');
    const outbox = queries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outbox?.params[2], 'FINANCE.REFERRAL.DELETED');
    assert.ok(queries.some((q) => q.sql.includes('INSERT INTO public.audit_logs') && q.sql.includes("'admin_referrals'") && q.params[4] === 'FINANCE.REFERRAL.DELETED'));
  });

  it('blocks self-referral by name/code/phone (409) and duplicate referredMemberNames (400) (AD-U22-B01)', async () => {
    const referrerRow = { id: MEMBER_ID, name: 'Aditya Verma', member_code: 'SL-081', phone: '9876543210' };
    const ds = {
      isInitialized: true,
      manager: { query: async () => [] },
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) =>
        cb({
          query: async (sql: string) => {
            if (sql.includes('FROM public.admin_referrals')) return [];
            if (sql.includes('FROM public.admin_members')) return [referrerRow];
            return [];
          },
        } as unknown as EntityManager),
    } as unknown as DataSource;
    const service = new AdminFinanceReferralsService(ds, new AdminFinanceReferralsRepository());

    await assert.rejects(
      () => service.createReferral(LIB_ID, { branchId: BRANCH_ID, referrerMemberId: MEMBER_ID, referredMemberNames: ['  aditya verma  '], bonusEarnedMinor: 1000 }, ACTOR),
      AdminFinanceReferralsConflictException,
    );
    await assert.rejects(
      () => service.createReferral(LIB_ID, { branchId: BRANCH_ID, referrerMemberId: MEMBER_ID, referredMemberNames: ['sl-081'], bonusEarnedMinor: 1000 }, ACTOR),
      AdminFinanceReferralsConflictException,
    );
    await assert.rejects(
      () => service.createReferral(LIB_ID, { branchId: BRANCH_ID, referrerMemberId: MEMBER_ID, referredMemberNames: ['98765 43210'], bonusEarnedMinor: 1000 }, ACTOR),
      AdminFinanceReferralsConflictException,
    );
    await assert.rejects(
      () => service.createReferral(LIB_ID, { branchId: BRANCH_ID, referrerMemberId: MEMBER_ID, referredMemberNames: ['Pooja', '  pooja '], bonusEarnedMinor: 1000 }, ACTOR),
      AdminFinanceReferralsValidationException,
    );
  });

  it('maps PG 23505 -> 409, 22P02 -> 400, and unknown errors -> safe 500 with PII-free logger', async () => {
    const makeErrSvc = (err: Error) => new AdminFinanceReferralsService({ isInitialized: true, manager: { query: async () => { throw err; } } } as unknown as DataSource, new AdminFinanceReferralsRepository());
    await assert.rejects(() => makeErrSvc(Object.assign(new Error('dup'), { code: '23505' })).listReferrals(LIB_ID), AdminFinanceReferralsConflictException);
    await assert.rejects(() => makeErrSvc(Object.assign(new Error('bad'), { code: '22P02' })).listReferrals(LIB_ID), AdminFinanceReferralsValidationException);

    const logged: string[] = [];
    const origError = Logger.prototype.error;
    Logger.prototype.error = (msg: unknown) => { logged.push(String(msg)); };
    try {
      await assert.rejects(() => makeErrSvc(Object.assign(new Error('phone 9876543210'), { code: '57P01' })).listReferrals(LIB_ID), AdminFinanceReferralsTransactionFailedException);
    } finally {
      Logger.prototype.error = origError;
    }
    assert.equal(logged.length, 1);
    assert.match(logged[0] ?? '', /^REFERRALS_DB_ERROR name=Error pgCode=57P01$/);
    assert.doesNotMatch(logged[0] ?? '', /9876543210/);
  });
});
