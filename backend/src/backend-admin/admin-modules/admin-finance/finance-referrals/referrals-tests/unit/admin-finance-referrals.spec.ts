// RESPONSIBILITY: Unit specification covering 8 states, auth, spoofing prevention, tenant-tz dates, 404 vs 409, double-entry ledger, audit/outbox, and errors.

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
    assert.equal(rag[0].title, 'Aditya Verma');
    for (const k of ['email', 'referrerPhone', 'referrerCode', 'referredMemberNames']) {
      assert.equal(k in rag[0].metadata, false);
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
        if (sql.includes('FROM public.admin_members')) return memberExists ? [{ id: MEMBER_ID }] : [];
        if (sql.includes('UPDATE public.admin_referrals')) return debitOk ? [[{ currency: 'INR', branch_id: BRANCH_ID }], 1] : [[], 0];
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
    assert.equal(vInsert?.params[8], ACTOR_ID);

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
  });

  it('maps PG 23505 -> 409, 22P02 -> 400, and unknown errors -> safe 500', async () => {
    const makeErrSvc = (err: Error) => new AdminFinanceReferralsService({ isInitialized: true, manager: { query: async () => { throw err; } } } as unknown as DataSource, new AdminFinanceReferralsRepository());
    await assert.rejects(() => makeErrSvc(Object.assign(new Error('dup'), { code: '23505' })).listReferrals(LIB_ID), AdminFinanceReferralsConflictException);
    await assert.rejects(() => makeErrSvc(Object.assign(new Error('bad'), { code: '22P02' })).listReferrals(LIB_ID), AdminFinanceReferralsValidationException);
    await assert.rejects(() => makeErrSvc(new Error('reset')).listReferrals(LIB_ID), AdminFinanceReferralsTransactionFailedException);
  });
});
