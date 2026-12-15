// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-referrals (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEREFERRALS_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-tests/fixtures/admin-finance-referrals-8states.fixture.js';
import { createAdminFinanceReferralsHarness } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-tests/harness/admin-finance-referrals.harness.js';
import { mapAdminFinanceReferralsListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-mappers/admin-finance-referrals-rag.mapper.js';
import { AdminFinanceReferralsRepository } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals.repository.js';
import { AdminFinanceReferralsService } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-services/admin-finance-referrals.service.js';
import { AdminFinanceReferralsValidationException } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-exceptions/admin-finance-referrals.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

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

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinanceReferralsListToRag(ADMINFINANCEREFERRALS_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-referrals');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '2' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminFinanceReferralsRepository();
    const service = new AdminFinanceReferralsService(mockDs, repo);

    await assert.rejects(() => service.listReferrals(undefined), AdminFinanceReferralsValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listReferrals(libraryId, undefined, 2, 10);
    assert.equal(res.meta?.total, 2);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
    assert.equal(queries[1]?.sql.includes('LEFT JOIN public.admin_members m'), true);
    assert.equal(queries[1]?.sql.includes('admin_referral_payout_vouchers v'), true);
  });

  it('hydrates joined member/branch/latestVoucher and strips referrerPhone PII from RAG projection', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const mockManager = {
      query: async (sql: string) => {
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        return [{
          id: '33333333-3333-4333-8333-333333333333',
          library_id: libraryId,
          branch_id: branchId,
          branch_name: 'Central Hub',
          referrer_member_id: '44444444-4444-4444-8444-444444444444',
          referrer_name: 'Aditya Verma',
          referrer_code: 'SL-081',
          referrer_phone: '9876543210',
          referred_member_names: ['Pooja Sharma'],
          bonus_earned_minor: '150000',
          redeemed_minor: '50000',
          balance_minor: '100000',
          currency: 'INR',
          latest_voucher_id: '55555555-5555-4555-8555-555555555555',
          latest_voucher_amount_minor: '50000',
          latest_voucher_currency: 'INR',
          latest_voucher_mode: 'CASH_UPI',
          latest_voucher_utr: '419900228811',
          latest_voucher_authorized_by: 'Admin',
          latest_voucher_notes: 'UPI Transfer',
          latest_voucher_issued_at: '2026-04-12T00:00:00.000Z',
          created_at: '2026-04-01T00:00:00.000Z',
        }];
      },
    } as unknown as EntityManager;
    const service = new AdminFinanceReferralsService(
      { isInitialized: true, manager: mockManager } as unknown as DataSource,
      new AdminFinanceReferralsRepository(),
    );
    const res = await service.listReferrals(libraryId, branchId, 1, 100, '2026-04-01', '2026-04-30', 'Aditya');
    assert.equal(res.data[0]?.referrerName, 'Aditya Verma');
    assert.equal(res.data[0]?.referrerCode, 'SL-081');
    assert.equal(res.data[0]?.latestVoucher?.utrReference, '419900228811');

    const rag = mapAdminFinanceReferralsListToRag(res.data) as Array<{ metadata: Record<string, unknown> }>;
    assert.equal('referrerPhone' in rag[0].metadata, false);
  });

  it('validates member ownership on createReferral and atomically debits balance during issueVoucher', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const memberId = '44444444-4444-4444-8444-444444444444';
    const referralId = '33333333-3333-4333-8333-333333333333';
    let memberExists = false;
    const txManager = {
      query: async (sql: string) => {
        if (sql.includes('INSERT INTO public.admin_referrals')) {
          return [{
            id: referralId,
            library_id: libraryId,
            branch_id: branchId,
            branch_name: 'Central Hub',
            referrer_member_id: memberId,
            referrer_name: 'Aditya Verma',
            referrer_code: 'SL-081',
            referrer_phone: '9876543210',
            referred_member_names: ['Pooja'],
            bonus_earned_minor: '10000',
            redeemed_minor: '0',
            balance_minor: '10000',
            currency: 'INR',
            created_at: '2026-04-01T00:00:00.000Z',
          }];
        }
        if (sql.includes('FROM public.admin_members')) return memberExists ? [{ id: memberId }] : [];
        if (sql.includes('UPDATE public.admin_referrals')) return [[{ currency: 'INR', branch_id: branchId }], 1];
        if (sql.includes('INSERT INTO public.admin_referral_payout_vouchers')) {
          return [{
            id: '55555555-5555-4555-8555-555555555555',
            branch_id: branchId,
            referral_id: referralId,
            amount_minor: '10000',
            currency: 'INR',
            mode: 'FEE_ADJUSTMENT',
            utr_reference: null,
            authorized_by: 'Admin',
            notes: 'Credit note',
            created_at: '2026-04-10T00:00:00.000Z',
          }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = {
      isInitialized: true,
      manager: txManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager),
    } as unknown as DataSource;
    const service = new AdminFinanceReferralsService(mockDs, new AdminFinanceReferralsRepository());

    await assert.rejects(() =>
      service.createReferral(libraryId, { branchId, referrerMemberId: memberId, bonusEarnedMinor: 10000 }),
    );
    memberExists = true;
    const created = await service.createReferral(libraryId, {
      branchId,
      referrerMemberId: memberId,
      referredMemberNames: ['Pooja'],
      bonusEarnedMinor: 10000,
    });
    assert.equal(created.data.referrerName, 'Aditya Verma');

    const voucher = await service.issueVoucher(libraryId, referralId, { amountMinor: 10000, mode: 'FEE_ADJUSTMENT' }, branchId);
    assert.equal(voucher.data.amountMinor, '10000');
  });
});
